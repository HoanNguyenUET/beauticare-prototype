import { randomBytes, randomInt } from "node:crypto";
import {
  AuthTokenType,
  BusinessAccountStatus,
  BusinessRole,
  RoleTemplate,
  type Prisma
} from "@prisma/client";
import QRCode from "qrcode";
import type { NextRequest } from "next/server";
import {
  configurableManagerPermissions,
  hasBusinessPermission,
  isConfigurableManagerPermission,
  isPermissionKey,
  listBusinessPermissionStates,
  managerTemplatePermissionDefaults,
  type ConfigurableManagerPermission,
  type PermissionKey
} from "@/src/domain/identity/permissions";
import {
  formatFallbackCode,
  getPasswordResetTokenExpiry,
  isPasswordResetTokenExpired
} from "@/src/domain/identity/resetToken";
import { generateStaffUsername } from "@/src/domain/identity/staffUsername";
import { hashPassword } from "@/src/domain/identity/password";
import { createAuditLog } from "@/src/server/audit/createAuditLog";
import { getAuthContextFromRequest, type BusinessAuthContext } from "@/src/server/auth/context";
import { sha256 } from "@/src/server/auth/crypto";
import { jsonError, jsonOk } from "@/src/server/auth/http";
import {
  getRequestIp,
  isEmail,
  normalizeEmail,
  normalizePhone,
  readJsonObject,
  stringField
} from "@/src/server/auth/request";
import { createBusinessSession } from "@/src/server/auth/sessions";
import { setSessionCookie } from "@/src/server/auth/cookies";
import { prisma } from "@/src/server/db";

const staffRoles = [
  BusinessRole.MANAGER,
  BusinessRole.RECEPTIONIST,
  BusinessRole.TECHNICIAN,
  BusinessRole.ACCOUNTANT
] as const;

type StaffRole = (typeof staffRoles)[number];
type ResetIntent = "PASSWORD_RESET" | "REACTIVATION";

type BusinessStaffAccount = Prisma.BusinessAccountGetPayload<{
  include: {
    staffPermissions: true;
  };
}>;

type StaffAuditLog = Prisma.AuditLogGetPayload<Record<string, never>>;
type StaffBaseInput = {
  name: string;
  role: StaffRole;
  phone: string;
  email: string | null;
};
type StaffBaseInputResult =
  | {
      ok: true;
      data: StaffBaseInput;
    }
  | {
      ok: false;
      error: ReturnType<typeof jsonError>;
    };

function canViewStaff(context: BusinessAuthContext) {
  return context.account.role === BusinessRole.OWNER || context.account.role === BusinessRole.MANAGER;
}

function hasStaffPermission(context: BusinessAuthContext, permission: PermissionKey) {
  return hasBusinessPermission(
    context.account.role,
    permission,
    context.permissions.map((grantedPermission) => ({
      permission: grantedPermission,
      granted: true
    }))
  );
}

function isStaffRole(value: string): value is StaffRole {
  return staffRoles.includes(value as StaffRole);
}

function isRoleTemplate(value: string): value is RoleTemplate {
  return (
    value === RoleTemplate.FULL_MANAGER ||
    value === RoleTemplate.OPERATIONS_MANAGER ||
    value === RoleTemplate.CUSTOM
  );
}

function generateTempPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let password = "";

  for (let index = 0; index < 8; index += 1) {
    password += alphabet[randomInt(alphabet.length)];
  }

  return password;
}

function generateResetToken() {
  return randomBytes(32).toString("base64url");
}

function generateFallbackCode() {
  return formatFallbackCode(randomBytes(4).toString("hex"));
}

function resetUrlForRequest(request: NextRequest, token: string) {
  return new URL(`/business/reset-password/${encodeURIComponent(token)}`, request.url).toString();
}

function tokenIntent(metadata: Prisma.JsonValue | null | undefined): ResetIntent {
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    const intent = (metadata as Record<string, unknown>).intent;

    if (intent === "REACTIVATION") {
      return "REACTIVATION";
    }
  }

  return "PASSWORD_RESET";
}

function safeStaff(account: BusinessStaffAccount) {
  return {
    id: account.id,
    name: account.name,
    username: account.username,
    email: account.email,
    phone: account.phone,
    role: account.role,
    status: account.status,
    passwordChanged: account.passwordChanged,
    managerTemplate: account.managerTemplate,
    lockedAt: account.lockedAt?.toISOString() ?? null,
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
    permissions: listBusinessPermissionStates(account.role, account.staffPermissions)
  };
}

function safeAuditLog(log: StaffAuditLog) {
  return {
    id: log.id,
    action: log.action,
    before: log.before,
    after: log.after,
    metadata: log.metadata,
    createdAt: log.createdAt.toISOString()
  };
}

type RequireBusinessContextResult =
  | {
      context: BusinessAuthContext;
      response: null;
    }
  | {
      context: null;
      response: ReturnType<typeof jsonError>;
    };

async function requireBusinessContext(request: NextRequest): Promise<RequireBusinessContextResult> {
  const context = await getAuthContextFromRequest(request);

  if (context?.portal !== "business") {
    return {
      context: null,
      response: jsonError(401, "INVALID_TOKEN", "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.")
    };
  }

  return { context, response: null };
}

function staffPermissionDenied() {
  return jsonError(403, "PERMISSION_DENIED", "Bạn không có quyền thực hiện thao tác này.");
}

function invalidTarget() {
  return jsonError(400, "INVALID_TARGET", "Không thể thực hiện thao tác này với đối tượng này.");
}

function validateStaffBaseInput(body: Record<string, unknown>): StaffBaseInputResult {
  const name = stringField(body, "name");
  const roleInput = stringField(body, "role");
  const phoneInput = stringField(body, "phone");
  const emailInput = stringField(body, "email");
  const phone = normalizePhone(phoneInput);
  const email = emailInput ? normalizeEmail(emailInput) : null;

  if (!name || name.length > 100) {
    return { ok: false, error: jsonError(422, "INVALID_INPUT", "Tên nhân viên là bắt buộc.") };
  }

  if (!isStaffRole(roleInput)) {
    return { ok: false, error: jsonError(422, "INVALID_INPUT", "Vai trò nhân viên không hợp lệ.") };
  }

  if (!phoneInput) {
    return { ok: false, error: jsonError(422, "PHONE_REQUIRED", "Số điện thoại là bắt buộc.") };
  }

  if (phone.length !== 10) {
    return { ok: false, error: jsonError(422, "INVALID_PHONE", "Số điện thoại không đúng định dạng.") };
  }

  if (email && !isEmail(email)) {
    return { ok: false, error: jsonError(422, "INVALID_INPUT", "Email không đúng định dạng.") };
  }

  return {
    ok: true,
    data: {
      name,
      role: roleInput,
      phone,
      email
    }
  };
}

async function findStaffInSalon(staffId: string, salonId: string) {
  const staff = await prisma.businessAccount.findFirst({
    where: {
      id: staffId,
      salonId,
      role: { not: BusinessRole.OWNER }
    },
    include: {
      staffPermissions: true
    }
  });

  return staff;
}

async function createPasswordResetToken(input: {
  request: NextRequest;
  actorId: string;
  staffId: string;
  username: string | null;
  intent: ResetIntent;
}) {
  const rawToken = generateResetToken();
  const fallbackCode = generateFallbackCode();
  const expiresAt = getPasswordResetTokenExpiry();
  const resetUrl = resetUrlForRequest(input.request, rawToken);
  const qrSvg = await QRCode.toString(resetUrl, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 220
  });

  await prisma.authToken.create({
    data: {
      type: AuthTokenType.PASSWORD_RESET,
      tokenHash: sha256(rawToken),
      fallbackCodeHash: sha256(fallbackCode),
      businessAccountId: input.staffId,
      createdByBusinessAccountId: input.actorId,
      expiresAt,
      metadata: {
        intent: input.intent,
        resetUrl
      }
    }
  });

  await createAuditLog(prisma, {
    actorId: input.actorId,
    action: "PASSWORD_RESET",
    target: {
      type: "BusinessAccount",
      id: input.staffId
    },
    after: {
      username: input.username,
      expiresAt: expiresAt.toISOString(),
      intent: input.intent
    },
    ipAddress: getRequestIp(input.request)
  });

  return {
    qrToken: rawToken,
    resetUrl,
    qrSvg,
    qrExpiresAt: expiresAt.toISOString(),
    fallbackCode
  };
}

export async function getStaffListForContext(context: BusinessAuthContext) {
  if (!canViewStaff(context)) {
    return null;
  }

  const staff = await prisma.businessAccount.findMany({
    where: {
      salonId: context.salon.id,
      role: { not: BusinessRole.OWNER }
    },
    include: {
      staffPermissions: true
    },
    orderBy: [{ status: "asc" }, { role: "asc" }, { name: "asc" }]
  });

  return {
    staff: staff.map(safeStaff),
    capabilities: {
      canCreate: hasStaffPermission(context, "staff.create"),
      canLock: hasStaffPermission(context, "staff.delete"),
      canResetPassword: hasStaffPermission(context, "staff.reset_password"),
      canEditPermissions: context.account.role === BusinessRole.OWNER
    }
  };
}

export async function getStaffDetailForContext(context: BusinessAuthContext, staffId: string) {
  if (!canViewStaff(context)) {
    return null;
  }

  const staff = await findStaffInSalon(staffId, context.salon.id);

  if (!staff) {
    return null;
  }

  const auditLogs = await prisma.auditLog.findMany({
    where: {
      targetType: "BusinessAccount",
      targetId: staff.id
    },
    orderBy: { createdAt: "desc" },
    take: 20
  });

  return {
    staff: safeStaff(staff),
    auditLogs: auditLogs.map(safeAuditLog),
    capabilities: {
      canEdit: hasStaffPermission(context, "staff.create"),
      canLock: hasStaffPermission(context, "staff.delete") && staff.status !== BusinessAccountStatus.LOCKED,
      canReactivate:
        hasStaffPermission(context, "staff.create") && staff.status === BusinessAccountStatus.LOCKED,
      canResetPassword:
        hasStaffPermission(context, "staff.reset_password") &&
        staff.status !== BusinessAccountStatus.LOCKED,
      canEditPermissions: context.account.role === BusinessRole.OWNER && staff.role === BusinessRole.MANAGER
    }
  };
}

export async function listStaff(request: NextRequest) {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  const data = await getStaffListForContext(context);

  if (!data) {
    return staffPermissionDenied();
  }

  return jsonOk(data);
}

export async function createStaff(request: NextRequest): Promise<Response> {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  if (!hasStaffPermission(context, "staff.create")) {
    return staffPermissionDenied();
  }

  const body = await readJsonObject(request);
  const parsed = validateStaffBaseInput(body);

  if (!parsed.ok) {
    return parsed.error;
  }

  if (parsed.data.role === BusinessRole.MANAGER && context.account.role !== BusinessRole.OWNER) {
    return staffPermissionDenied();
  }

  const templateInput = stringField(body, "managerTemplate");
  const managerTemplate =
    parsed.data.role === BusinessRole.MANAGER && isRoleTemplate(templateInput)
      ? templateInput
      : RoleTemplate.CUSTOM;
  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  const created = await prisma.$transaction(async (tx) => {
    const existing = await tx.businessAccount.findMany({
      where: {
        salonId: context.salon.id,
        username: { not: null }
      },
      select: { username: true }
    });
    const username = generateStaffUsername(
      context.salon.code,
      parsed.data.name,
      existing.flatMap((item) => (item.username ? [item.username] : []))
    );

    const staff = await tx.businessAccount.create({
      data: {
        salonId: context.salon.id,
        username,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        role: parsed.data.role,
        status: BusinessAccountStatus.CREATED,
        passwordHash,
        passwordChanged: false,
        authMethod: null,
        managerTemplate: parsed.data.role === BusinessRole.MANAGER ? managerTemplate : null
      },
      include: { staffPermissions: true }
    });

    if (staff.role === BusinessRole.MANAGER) {
      const defaults = managerTemplatePermissionDefaults(managerTemplate);
      await tx.staffPermission.createMany({
        data: configurableManagerPermissions.map((permission) => ({
          staffId: staff.id,
          permission,
          granted: defaults[permission],
          updatedById: context.account.id
        }))
      });
    }

    await createAuditLog(tx, {
      actorId: context.account.id,
      action: "STAFF_CREATED",
      target: {
        type: "BusinessAccount",
        id: staff.id
      },
      after: {
        username: staff.username,
        role: staff.role,
        status: staff.status,
        managerTemplate: staff.managerTemplate
      },
      ipAddress: getRequestIp(request)
    });

    return staff;
  });

  const staff = await prisma.businessAccount.findUniqueOrThrow({
    where: { id: created.id },
    include: { staffPermissions: true }
  });

  return jsonOk(
    {
      staff: safeStaff(staff),
      tempPassword
    },
    { status: 201 }
  );
}

export async function getStaff(request: NextRequest, staffId: string) {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  const data = await getStaffDetailForContext(context, staffId);

  if (!data) {
    return jsonError(404, "STAFF_NOT_FOUND", "Không tìm thấy nhân viên.");
  }

  return jsonOk(data);
}

export async function updateStaff(request: NextRequest, staffId: string) {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  if (!hasStaffPermission(context, "staff.create")) {
    return staffPermissionDenied();
  }

  const body = await readJsonObject(request);
  const current = await findStaffInSalon(staffId, context.salon.id);

  if (!current) {
    return jsonError(404, "STAFF_NOT_FOUND", "Không tìm thấy nhân viên.");
  }

  const name = stringField(body, "name") || current.name;
  const phoneInput = stringField(body, "phone") || current.phone || "";
  const phone = normalizePhone(phoneInput);
  const emailWasProvided = Object.prototype.hasOwnProperty.call(body, "email");
  const emailInput = stringField(body, "email");
  const email = emailWasProvided ? (emailInput ? normalizeEmail(emailInput) : null) : current.email;
  const roleInput = stringField(body, "role");
  const role = roleInput ? roleInput : current.role;

  if (!name || name.length > 100) {
    return jsonError(422, "INVALID_INPUT", "Tên nhân viên là bắt buộc.");
  }

  if (phone.length !== 10) {
    return jsonError(422, "INVALID_PHONE", "Số điện thoại không đúng định dạng.");
  }

  if (email && !isEmail(email)) {
    return jsonError(422, "INVALID_INPUT", "Email không đúng định dạng.");
  }

  if (!isStaffRole(role)) {
    return jsonError(422, "INVALID_INPUT", "Vai trò nhân viên không hợp lệ.");
  }

  if (role !== current.role && context.account.role !== BusinessRole.OWNER) {
    return staffPermissionDenied();
  }

  const updated = await prisma.$transaction(async (tx) => {
    const staff = await tx.businessAccount.update({
      where: { id: current.id },
      data: {
        name,
        phone,
        email,
        role,
        managerTemplate: role === BusinessRole.MANAGER ? (current.managerTemplate ?? RoleTemplate.CUSTOM) : null
      },
      include: { staffPermissions: true }
    });

    if (staff.role !== BusinessRole.MANAGER) {
      await tx.staffPermission.deleteMany({
        where: { staffId: staff.id }
      });
    } else if (current.role !== BusinessRole.MANAGER) {
      await tx.staffPermission.createMany({
        data: configurableManagerPermissions.map((permission) => ({
          staffId: staff.id,
          permission,
          granted: false,
          updatedById: context.account.id
        })),
        skipDuplicates: true
      });
    }

    await createAuditLog(tx, {
      actorId: context.account.id,
      action: "STAFF_UPDATED",
      target: {
        type: "BusinessAccount",
        id: staff.id
      },
      before: {
        name: current.name,
        phone: current.phone,
        email: current.email,
        role: current.role
      },
      after: {
        name: staff.name,
        phone: staff.phone,
        email: staff.email,
        role: staff.role
      },
      ipAddress: getRequestIp(request)
    });

    return staff;
  });

  const staff = await prisma.businessAccount.findUniqueOrThrow({
    where: { id: updated.id },
    include: { staffPermissions: true }
  });

  return jsonOk({ staff: safeStaff(staff) });
}

export async function lockStaff(request: NextRequest, staffId: string) {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  if (!hasStaffPermission(context, "staff.delete")) {
    return staffPermissionDenied();
  }

  if (staffId === context.account.id) {
    return invalidTarget();
  }

  const body = await readJsonObject(request);
  const reason = stringField(body, "reason") || null;
  const current = await findStaffInSalon(staffId, context.salon.id);

  if (!current) {
    return jsonError(404, "STAFF_NOT_FOUND", "Không tìm thấy nhân viên.");
  }

  if (current.status === BusinessAccountStatus.LOCKED) {
    return jsonError(400, "ALREADY_LOCKED", "Tài khoản này đã bị khóa.");
  }

  const locked = await prisma.$transaction(async (tx) => {
    const now = new Date();
    const staff = await tx.businessAccount.update({
      where: { id: current.id },
      data: {
        status: BusinessAccountStatus.LOCKED,
        lockedAt: now,
        lockedById: context.account.id
      },
      include: { staffPermissions: true }
    });

    await tx.authSession.updateMany({
      where: {
        businessAccountId: staff.id,
        revokedAt: null
      },
      data: { revokedAt: now }
    });

    await createAuditLog(tx, {
      actorId: context.account.id,
      action: "ACCOUNT_LOCKED",
      target: {
        type: "BusinessAccount",
        id: staff.id
      },
      before: {
        status: current.status
      },
      after: {
        status: staff.status,
        lockedAt: staff.lockedAt?.toISOString(),
        reason
      },
      ipAddress: getRequestIp(request)
    });

    return staff;
  });

  return jsonOk({ staff: safeStaff(locked) });
}

export async function reactivateStaff(request: NextRequest, staffId: string) {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  if (!hasStaffPermission(context, "staff.create")) {
    return staffPermissionDenied();
  }

  const staff = await findStaffInSalon(staffId, context.salon.id);

  if (!staff) {
    return jsonError(404, "STAFF_NOT_FOUND", "Không tìm thấy nhân viên.");
  }

  if (staff.status !== BusinessAccountStatus.LOCKED) {
    return jsonError(400, "INVALID_STATUS", "Tài khoản không trong trạng thái phù hợp.");
  }

  const token = await createPasswordResetToken({
    request,
    actorId: context.account.id,
    staffId: staff.id,
    username: staff.username,
    intent: "REACTIVATION"
  });

  await createAuditLog(prisma, {
    actorId: context.account.id,
    action: "ACCOUNT_REACTIVATED",
    target: {
      type: "BusinessAccount",
      id: staff.id
    },
    before: {
      status: staff.status
    },
    after: {
      status: "PENDING_PASSWORD_RESET",
      qrExpiresAt: token.qrExpiresAt
    },
    ipAddress: getRequestIp(request)
  });

  return jsonOk({
    staff: safeStaff(staff),
    reset: token
  });
}

export async function resetStaffPassword(request: NextRequest, staffId: string) {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  if (!hasStaffPermission(context, "staff.reset_password")) {
    return staffPermissionDenied();
  }

  const staff = await findStaffInSalon(staffId, context.salon.id);

  if (!staff) {
    return jsonError(404, "STAFF_NOT_FOUND", "Không tìm thấy nhân viên.");
  }

  if (staff.status === BusinessAccountStatus.LOCKED) {
    return jsonError(400, "INVALID_STATUS", "Tài khoản không trong trạng thái phù hợp.");
  }

  const token = await createPasswordResetToken({
    request,
    actorId: context.account.id,
    staffId: staff.id,
    username: staff.username,
    intent: "PASSWORD_RESET"
  });

  return jsonOk({
    staff: safeStaff(staff),
    reset: token
  });
}

export async function updateStaffPermissions(request: NextRequest, staffId: string) {
  const { context, response } = await requireBusinessContext(request);

  if (!context) {
    return response;
  }

  if (context.account.role !== BusinessRole.OWNER) {
    return staffPermissionDenied();
  }

  const body = await readJsonObject(request);
  const permissionsInput = body.permissions;

  if (!permissionsInput || typeof permissionsInput !== "object" || Array.isArray(permissionsInput)) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng chọn quyền Manager cần cập nhật.");
  }

  const requested = Object.entries(permissionsInput as Record<string, unknown>);

  for (const [permission, granted] of requested) {
    if (!isPermissionKey(permission) || !isConfigurableManagerPermission(permission)) {
      return jsonError(422, "PERMISSION_NOT_CONFIGURABLE", `Permission '${permission}' không thể thay đổi.`);
    }

    if (typeof granted !== "boolean") {
      return jsonError(422, "INVALID_INPUT", "Giá trị quyền phải là bật hoặc tắt.");
    }
  }

  const staff = await findStaffInSalon(staffId, context.salon.id);

  if (!staff) {
    return jsonError(404, "STAFF_NOT_FOUND", "Không tìm thấy nhân viên.");
  }

  if (staff.role !== BusinessRole.MANAGER) {
    return invalidTarget();
  }

  const currentStates = listBusinessPermissionStates(staff.role, staff.staffPermissions);
  const nextConfigurable = Object.fromEntries(
    configurableManagerPermissions.map((permission) => [
      permission,
      currentStates[permission as PermissionKey]
    ])
  ) as Record<ConfigurableManagerPermission, boolean>;

  for (const [permission, granted] of requested as Array<[ConfigurableManagerPermission, boolean]>) {
    nextConfigurable[permission] = granted;
  }

  const updated = await prisma.$transaction(async (tx) => {
    for (const permission of configurableManagerPermissions) {
      await tx.staffPermission.upsert({
        where: {
          staffId_permission: {
            staffId: staff.id,
            permission
          }
        },
        update: {
          granted: nextConfigurable[permission],
          updatedById: context.account.id
        },
        create: {
          staffId: staff.id,
          permission,
          granted: nextConfigurable[permission],
          updatedById: context.account.id
        }
      });
    }

    await createAuditLog(tx, {
      actorId: context.account.id,
      action: "PERMISSION_CHANGE",
      target: {
        type: "BusinessAccount",
        id: staff.id
      },
      before: currentStates as unknown as Prisma.InputJsonValue,
      after: nextConfigurable,
      ipAddress: getRequestIp(request)
    });

    return tx.businessAccount.findUniqueOrThrow({
      where: { id: staff.id },
      include: { staffPermissions: true }
    });
  });

  return jsonOk({ staff: safeStaff(updated) });
}

export async function redeemBusinessResetPassword(request: NextRequest) {
  const body = await readJsonObject(request);
  const rawToken = stringField(body, "token");
  const fallbackCode = formatFallbackCode(stringField(body, "fallbackCode"));
  const newPassword = stringField(body, "newPassword");
  const confirmPassword = stringField(body, "confirmPassword");

  if ((!rawToken && !fallbackCode) || !newPassword || !confirmPassword) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng điền đầy đủ thông tin.");
  }

  if (newPassword.length < 6) {
    return jsonError(422, "PASSWORD_TOO_SHORT", "Mật khẩu phải có ít nhất 6 ký tự.");
  }

  if (newPassword !== confirmPassword) {
    return jsonError(422, "PASSWORD_MISMATCH", "Xác nhận mật khẩu không khớp.");
  }

  const passwordHash = await hashPassword(newPassword);
  const lookup = rawToken
    ? { tokenHash: sha256(rawToken) }
    : { fallbackCodeHash: sha256(fallbackCode) };
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const token = await tx.authToken.findFirst({
      where: {
        type: AuthTokenType.PASSWORD_RESET,
        ...lookup
      },
      include: {
        businessAccount: {
          include: {
            salon: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!token || !token.businessAccount || token.businessAccount.role === BusinessRole.OWNER) {
      return {
        ok: false as const,
        status: 401,
        code: "INVALID_TOKEN",
        message: "Phiên đặt lại mật khẩu không hợp lệ."
      };
    }

    if (token.revokedAt) {
      return {
        ok: false as const,
        status: 401,
        code: "INVALID_TOKEN",
        message: "Phiên đặt lại mật khẩu không hợp lệ."
      };
    }

    if (token.usedAt) {
      return {
        ok: false as const,
        status: 401,
        code: "QR_USED",
        message: "Mã QR này đã được sử dụng."
      };
    }

    if (isPasswordResetTokenExpired(token.expiresAt, now)) {
      return {
        ok: false as const,
        status: 401,
        code: "QR_EXPIRED",
        message: "Mã QR đã hết hạn. Yêu cầu chủ salon tạo mã mới."
      };
    }

    const intent = tokenIntent(token.metadata);

    if (
      token.businessAccount.status === BusinessAccountStatus.LOCKED &&
      intent !== "REACTIVATION"
    ) {
      return {
        ok: false as const,
        status: 403,
        code: "ACCOUNT_LOCKED",
        message: "Tài khoản đã bị khóa. Liên hệ chủ salon."
      };
    }

    const marked = await tx.authToken.updateMany({
      where: {
        id: token.id,
        usedAt: null,
        revokedAt: null,
        expiresAt: { gt: now }
      },
      data: {
        usedAt: now
      }
    });

    if (marked.count !== 1) {
      return {
        ok: false as const,
        status: 401,
        code: "QR_USED",
        message: "Mã QR này đã được sử dụng."
      };
    }

    await tx.authSession.updateMany({
      where: {
        businessAccountId: token.businessAccount.id,
        revokedAt: null
      },
      data: { revokedAt: now }
    });

    const account = await tx.businessAccount.update({
      where: { id: token.businessAccount.id },
      data: {
        passwordHash,
        passwordChanged: true,
        status: BusinessAccountStatus.ACTIVE,
        lockedAt: null,
        lockedById: null
      },
      include: {
        salon: true
      }
    });

    await createAuditLog(tx, {
      actorId: account.id,
      action: "PASSWORD_CHANGED",
      target: {
        type: "BusinessAccount",
        id: account.id
      },
      before: {
        status: token.businessAccount.status,
        passwordChanged: token.businessAccount.passwordChanged
      },
      after: {
        status: account.status,
        passwordChanged: account.passwordChanged,
        resetByToken: true,
        intent
      },
      ipAddress: getRequestIp(request)
    });

    return {
      ok: true as const,
      account
    };
  });

  if (!result.ok) {
    return jsonError(result.status, result.code, result.message);
  }

  const sessionToken = await createBusinessSession(result.account, request);
  const response = jsonOk({
    actor: result.account.role,
    nextPath: "/business",
    account: {
      id: result.account.id,
      name: result.account.name,
      email: result.account.email,
      username: result.account.username,
      role: result.account.role,
      status: result.account.status,
      passwordChanged: result.account.passwordChanged
    },
    salon: {
      id: result.account.salon.id,
      name: result.account.salon.name,
      code: result.account.salon.code
    }
  });
  setSessionCookie(response, sessionToken);
  return response;
}
