import {
  AuthPortal,
  BusinessAccountStatus,
  BusinessAuthMethod,
  BusinessRole,
  CustomerAccountType,
  type Prisma
} from "@prisma/client";
import type { NextRequest } from "next/server";
import { generateSalonCode } from "@/src/domain/identity/salonCode";
import { hashPassword, verifyPassword } from "@/src/domain/identity/password";
import {
  BUSINESS_TEMP_COOKIE,
  BUSINESS_TEMP_MAX_AGE_SECONDS
} from "./constants";
import { clearAuthCookies, setBusinessTempCookie, setSessionCookie } from "./cookies";
import { getAuthContextFromRequest } from "./context";
import { jsonError, jsonOk } from "./http";
import { signAuthJwt, verifyAuthJwt } from "./jwt";
import {
  checkLoginLockout,
  clearLoginFailures,
  recordLoginFailure
} from "./loginAttempts";
import {
  isEmail,
  normalizeEmail,
  normalizePhone,
  optionalStringField,
  readJsonObject,
  stringField
} from "./request";
import { getRequestIp } from "./request";
import { createBusinessSession, createClientSession, revokeSession } from "./sessions";
import { createAuditLog } from "@/src/server/audit/createAuditLog";
import { ensureSalonConfigDefaults } from "@/src/server/business/salonConfigDefaults";
import { prisma } from "@/src/server/db";

function lockoutMessage(retryAfterSeconds: number) {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Vui lòng thử lại sau ${minutes} phút.`;
}

function normalizeStaffUsername(username: string) {
  const [code, ...rest] = username.trim().split("_");
  const namePart = rest.join("_").toLowerCase();
  return `${code?.toUpperCase() ?? ""}_${namePart}`;
}

function extractSalonCodeFromUsername(username: string) {
  return username.split("_")[0]?.toUpperCase() ?? "";
}

function safeBusinessAccount(account: {
  id: string;
  name: string;
  email: string | null;
  username: string | null;
  role: BusinessRole;
  status: BusinessAccountStatus;
  passwordChanged: boolean;
}) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    username: account.username,
    role: account.role,
    status: account.status,
    passwordChanged: account.passwordChanged
  };
}

function safeCustomerAccount(account: {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  type: CustomerAccountType;
}) {
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    phone: account.phone,
    type: account.type
  };
}

async function auditLoginFailed(input: {
  portal: "business" | "client";
  identifier: string;
  reason: string;
  request: NextRequest;
  target?: {
    type: string;
    id: string;
  };
}) {
  await createAuditLog(prisma, {
    actor: { type: "System" },
    action: "LOGIN_FAILED",
    target: input.target,
    ipAddress: getRequestIp(input.request),
    metadata: {
      portal: input.portal,
      identifier: input.identifier,
      reason: input.reason
    }
  });
}

async function auditCustomerAction(input: {
  action: string;
  customerId: string;
  request: NextRequest;
  metadata?: Prisma.InputJsonValue;
}) {
  await createAuditLog(prisma, {
    actor: {
      type: "CustomerAccount",
      id: input.customerId
    },
    action: input.action,
    target: {
      type: "CustomerAccount",
      id: input.customerId
    },
    ipAddress: getRequestIp(input.request),
    metadata: input.metadata
  });
}

export async function registerOwner(request: NextRequest) {
  const body = await readJsonObject(request);
  const ownerName = stringField(body, "ownerName");
  const salonName = stringField(body, "salonName");
  const ownerEmail = normalizeEmail(stringField(body, "ownerEmail"));
  const address = stringField(body, "address");
  const phone = normalizePhone(stringField(body, "phone"));
  const password = stringField(body, "password");

  if (!ownerName || !salonName || !ownerEmail || !address || !phone || !password) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng điền đầy đủ thông tin.");
  }

  if (!isEmail(ownerEmail)) {
    return jsonError(422, "INVALID_INPUT", "Email không đúng định dạng.");
  }

  if (salonName.length < 2 || address.length < 5) {
    return jsonError(422, "INVALID_INPUT", "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.");
  }

  if (phone.length !== 10) {
    return jsonError(422, "INVALID_PHONE", "Số điện thoại không đúng định dạng.");
  }

  if (password.length < 8) {
    return jsonError(422, "PASSWORD_TOO_SHORT", "Mật khẩu phải có ít nhất 8 ký tự.");
  }

  const existingOwner = await prisma.businessAccount.findFirst({
    where: {
      role: BusinessRole.OWNER,
      status: { not: BusinessAccountStatus.LOCKED },
      email: { equals: ownerEmail, mode: "insensitive" }
    },
    select: { id: true }
  });

  if (existingOwner) {
    return jsonError(409, "EMAIL_EXISTS", "Email này đã được sử dụng để đăng ký salon khác.");
  }

  const passwordHash = await hashPassword(password);

  const result = await prisma.$transaction(async (tx) => {
    const existingCodes = await tx.salon.findMany({
      select: { code: true }
    });
    const salonCode = generateSalonCode(
      salonName,
      existingCodes.map((item) => item.code)
    );

    const salon = await tx.salon.create({
      data: {
        code: salonCode,
        name: salonName,
        phone,
        address,
        metadata: {
          registeredFrom: "business_owner"
        }
      }
    });

    const location = await tx.location.create({
      data: {
        salonId: salon.id,
        name: `${salonName} - Chi nhánh chính`,
        phone,
        address,
        isPrimary: true,
        isActive: true,
        taxRateBps: 0,
        taxName: "Sales Tax"
      }
    });

    await ensureSalonConfigDefaults(tx, {
      salonId: salon.id,
      locationIds: [location.id]
    });

    const owner = await tx.businessAccount.create({
      data: {
        salonId: salon.id,
        email: ownerEmail,
        phone,
        name: ownerName,
        role: BusinessRole.OWNER,
        status: BusinessAccountStatus.ACTIVE,
        passwordHash,
        passwordChanged: true,
        authMethod: BusinessAuthMethod.EMAIL,
        emailVerified: false
      }
    });

    await createAuditLog(tx, {
      actorId: owner.id,
      action: "SALON_CREATED",
      target: {
        type: "Salon",
        id: salon.id
      },
      after: {
        salonCode: salon.code,
        locationId: location.id
      },
      ipAddress: getRequestIp(request)
    });

    await createAuditLog(tx, {
      actorId: owner.id,
      action: "OWNER_REGISTERED",
      target: {
        type: "BusinessAccount",
        id: owner.id
      },
      after: {
        email: owner.email,
        role: owner.role,
        salonCode: salon.code
      },
      ipAddress: getRequestIp(request)
    });

    return {
      owner,
      salon,
      location
    };
  });

  const token = await createBusinessSession(result.owner, request);
  const response = jsonOk(
    {
      actor: "OWNER",
      nextPath: "/business",
      salon: {
        id: result.salon.id,
        name: result.salon.name,
        code: result.salon.code
      },
      location: {
        id: result.location.id,
        name: result.location.name
      },
      account: safeBusinessAccount(result.owner)
    },
    { status: 201 }
  );
  setSessionCookie(response, token);
  return response;
}

export async function loginBusiness(request: NextRequest) {
  const body = await readJsonObject(request);
  const accountType = stringField(body, "accountType");

  if (accountType === "OWNER") {
    return loginBusinessOwner(request, body);
  }

  if (accountType === "STAFF") {
    return loginBusinessStaff(request, body);
  }

  return jsonError(422, "INVALID_INPUT", "Vui lòng chọn loại tài khoản.");
}

async function loginBusinessOwner(request: NextRequest, body: Record<string, unknown>) {
  const email = normalizeEmail(stringField(body, "email"));
  const password = stringField(body, "password");
  const identifier = `owner:${email}`;

  if (!email || !password || !isEmail(email)) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng nhập email và mật khẩu.");
  }

  const lockout = await checkLoginLockout(prisma, AuthPortal.BUSINESS, identifier);

  if (lockout.locked) {
    return jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(lockout.retryAfterSeconds));
  }

  const account = await prisma.businessAccount.findFirst({
    where: {
      role: BusinessRole.OWNER,
      email: { equals: email, mode: "insensitive" }
    },
    include: {
      salon: true
    }
  });

  if (!account) {
    const failure = await recordLoginFailure(prisma, AuthPortal.BUSINESS, identifier);
    await auditLoginFailed({
      portal: "business",
      identifier: email,
      reason: failure.locked ? "LOCKOUT_ACTIVE" : "INVALID_CREDENTIALS",
      request
    });

    return failure.locked
      ? jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(failure.retryAfterSeconds))
      : jsonError(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
  }

  if (account.status === BusinessAccountStatus.LOCKED) {
    await auditLoginFailed({
      portal: "business",
      identifier: email,
      reason: "ACCOUNT_LOCKED",
      request,
      target: {
        type: "BusinessAccount",
        id: account.id
      }
    });
    return jsonError(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa. Vui lòng liên hệ hỗ trợ.");
  }

  const validPassword = await verifyPassword(password, account.passwordHash);

  if (!validPassword) {
    const failure = await recordLoginFailure(prisma, AuthPortal.BUSINESS, identifier);
    await auditLoginFailed({
      portal: "business",
      identifier: email,
      reason: failure.locked ? "LOCKOUT_ACTIVE" : "INVALID_CREDENTIALS",
      request,
      target: {
        type: "BusinessAccount",
        id: account.id
      }
    });

    return failure.locked
      ? jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(failure.retryAfterSeconds))
      : jsonError(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
  }

  await clearLoginFailures(prisma, AuthPortal.BUSINESS, identifier);
  await prisma.businessAccount.update({
    where: { id: account.id },
    data: { lastLoginAt: new Date() }
  });

  const token = await createBusinessSession(account, request);
  await createAuditLog(prisma, {
    actorId: account.id,
    action: "LOGIN_SUCCESS",
    target: {
      type: "BusinessAccount",
      id: account.id
    },
    ipAddress: getRequestIp(request),
    metadata: {
      portal: "business",
      accountType: "OWNER"
    }
  });

  const response = jsonOk({
    actor: "OWNER",
    nextPath: "/business",
    account: safeBusinessAccount(account),
    salons: [
      {
        id: account.salon.id,
        name: account.salon.name,
        code: account.salon.code
      }
    ]
  });
  setSessionCookie(response, token);
  return response;
}

async function loginBusinessStaff(request: NextRequest, body: Record<string, unknown>) {
  const username = normalizeStaffUsername(stringField(body, "username"));
  const password = stringField(body, "password");
  const identifier = `staff:${username}`;

  if (!username || username === "_" || !password) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng nhập tên đăng nhập và mật khẩu.");
  }

  const lockout = await checkLoginLockout(prisma, AuthPortal.BUSINESS, identifier);

  if (lockout.locked) {
    return jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(lockout.retryAfterSeconds));
  }

  const salonCode = extractSalonCodeFromUsername(username);
  const salon = await prisma.salon.findUnique({
    where: { code: salonCode },
    select: { id: true }
  });
  const account = salon
    ? await prisma.businessAccount.findUnique({
        where: {
          salonId_username: {
            salonId: salon.id,
            username
          }
        },
        include: {
          salon: true
        }
      })
    : null;

  if (!account || account.role === BusinessRole.OWNER) {
    const failure = await recordLoginFailure(prisma, AuthPortal.BUSINESS, identifier);
    await auditLoginFailed({
      portal: "business",
      identifier: username,
      reason: failure.locked ? "LOCKOUT_ACTIVE" : "INVALID_CREDENTIALS",
      request
    });

    return failure.locked
      ? jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(failure.retryAfterSeconds))
      : jsonError(401, "INVALID_CREDENTIALS", "Tên đăng nhập hoặc mật khẩu không đúng.");
  }

  if (account.status === BusinessAccountStatus.LOCKED) {
    await auditLoginFailed({
      portal: "business",
      identifier: username,
      reason: "ACCOUNT_LOCKED",
      request,
      target: {
        type: "BusinessAccount",
        id: account.id
      }
    });
    return jsonError(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa. Liên hệ chủ salon.");
  }

  const validPassword = await verifyPassword(password, account.passwordHash);

  if (!validPassword) {
    const failure = await recordLoginFailure(prisma, AuthPortal.BUSINESS, identifier);
    await auditLoginFailed({
      portal: "business",
      identifier: username,
      reason: failure.locked ? "LOCKOUT_ACTIVE" : "INVALID_CREDENTIALS",
      request,
      target: {
        type: "BusinessAccount",
        id: account.id
      }
    });

    return failure.locked
      ? jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(failure.retryAfterSeconds))
      : jsonError(401, "INVALID_CREDENTIALS", "Tên đăng nhập hoặc mật khẩu không đúng.");
  }

  await clearLoginFailures(prisma, AuthPortal.BUSINESS, identifier);
  await prisma.businessAccount.update({
    where: { id: account.id },
    data: { lastLoginAt: new Date() }
  });

  if (!account.passwordChanged || account.status === BusinessAccountStatus.CREATED) {
    const tempToken = await signAuthJwt(
      {
        purpose: "business_password_change",
        portal: "business",
        accountId: account.id,
        salonId: account.salonId,
        role: account.role
      },
      BUSINESS_TEMP_MAX_AGE_SECONDS
    );

    await createAuditLog(prisma, {
      actorId: account.id,
      action: "LOGIN_SUCCESS",
      target: {
        type: "BusinessAccount",
        id: account.id
      },
      ipAddress: getRequestIp(request),
      metadata: {
        portal: "business",
        accountType: "STAFF",
        requirePasswordChange: true
      }
    });

    const response = jsonOk({
      actor: account.role,
      requirePasswordChange: true,
      nextPath: "/business/change-password",
      account: safeBusinessAccount(account)
    });
    setBusinessTempCookie(response, tempToken);
    return response;
  }

  const token = await createBusinessSession(account, request);
  await createAuditLog(prisma, {
    actorId: account.id,
    action: "LOGIN_SUCCESS",
    target: {
      type: "BusinessAccount",
      id: account.id
    },
    ipAddress: getRequestIp(request),
    metadata: {
      portal: "business",
      accountType: "STAFF"
    }
  });

  const response = jsonOk({
    actor: account.role,
    nextPath: "/business",
    account: safeBusinessAccount(account),
    salon: {
      id: account.salon.id,
      name: account.salon.name,
      code: account.salon.code
    }
  });
  setSessionCookie(response, token);
  return response;
}

export async function changeBusinessPassword(request: NextRequest) {
  const tempToken = request.cookies.get(BUSINESS_TEMP_COOKIE)?.value;
  const claims = tempToken ? await verifyAuthJwt(tempToken) : null;

  if (!claims || claims.purpose !== "business_password_change" || claims.portal !== "business") {
    return jsonError(401, "INVALID_TOKEN", "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  const body = await readJsonObject(request);
  const currentPassword = stringField(body, "currentPassword");
  const newPassword = stringField(body, "newPassword");
  const confirmPassword = stringField(body, "confirmPassword");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng điền đầy đủ thông tin.");
  }

  if (newPassword.length < 6) {
    return jsonError(422, "PASSWORD_TOO_SHORT", "Mật khẩu phải có ít nhất 6 ký tự.");
  }

  if (newPassword !== confirmPassword) {
    return jsonError(422, "PASSWORD_MISMATCH", "Xác nhận mật khẩu không khớp.");
  }

  if (newPassword === currentPassword) {
    return jsonError(422, "PASSWORD_SAME", "Mật khẩu mới không được trùng mật khẩu cũ.");
  }

  const account = await prisma.businessAccount.findUnique({
    where: { id: claims.accountId },
    include: { salon: true }
  });

  if (!account || account.status === BusinessAccountStatus.LOCKED) {
    return jsonError(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa. Liên hệ chủ salon.");
  }

  const validPassword = await verifyPassword(currentPassword, account.passwordHash);

  if (!validPassword) {
    return jsonError(401, "INVALID_CREDENTIALS", "Mật khẩu hiện tại không đúng.");
  }

  const passwordHash = await hashPassword(newPassword);
  const updated = await prisma.businessAccount.update({
    where: { id: account.id },
    data: {
      passwordHash,
      passwordChanged: true,
      status: BusinessAccountStatus.ACTIVE
    }
  });

  await createAuditLog(prisma, {
    actorId: updated.id,
    action: "PASSWORD_CHANGED",
    target: {
      type: "BusinessAccount",
      id: updated.id
    },
    ipAddress: getRequestIp(request),
    metadata: {
      firstLogin: account.status === BusinessAccountStatus.CREATED || !account.passwordChanged
    }
  });

  const token = await createBusinessSession(updated, request);
  const response = jsonOk({
    actor: updated.role,
    nextPath: "/business",
    account: safeBusinessAccount(updated),
    salon: {
      id: account.salon.id,
      name: account.salon.name,
      code: account.salon.code
    }
  });
  clearAuthCookies(response);
  setSessionCookie(response, token);
  return response;
}

export async function registerClient(request: NextRequest) {
  const body = await readJsonObject(request);
  const email = normalizeEmail(stringField(body, "email"));
  const password = stringField(body, "password");
  const nameInput = optionalStringField(body, "name");
  const phoneInput = optionalStringField(body, "phone");
  const phone = phoneInput ? normalizePhone(phoneInput) : undefined;

  if (!email || !password) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng nhập email và mật khẩu.");
  }

  if (!isEmail(email)) {
    return jsonError(422, "INVALID_INPUT", "Email không đúng định dạng.");
  }

  if (password.length < 8) {
    return jsonError(422, "PASSWORD_TOO_SHORT", "Mật khẩu phải có ít nhất 8 ký tự.");
  }

  if (phoneInput && phone?.length !== 10) {
    return jsonError(422, "INVALID_PHONE", "Số điện thoại không đúng định dạng.");
  }

  const existingCustomer = await prisma.customerAccount.findFirst({
    where: {
      email: { equals: email, mode: "insensitive" },
      type: CustomerAccountType.FULL
    },
    select: { id: true }
  });

  if (existingCustomer) {
    return jsonError(409, "EMAIL_EXISTS", "Email này đã có tài khoản khách.");
  }

  const count = await prisma.customerAccount.count();
  const name = nameInput ?? `Khách ${String(count + 1).padStart(4, "0").slice(-4)}`;
  const passwordHash = await hashPassword(password);
  const account = await prisma.customerAccount.create({
    data: {
      email,
      name,
      phone,
      type: CustomerAccountType.FULL,
      passwordHash,
      emailVerified: false
    }
  });

  await auditCustomerAction({
    action: "CUSTOMER_REGISTERED",
    customerId: account.id,
    request,
    metadata: {
      email: account.email
    }
  });

  const token = await createClientSession(account, request);
  const response = jsonOk(
    {
      nextPath: "/client/account",
      account: safeCustomerAccount(account)
    },
    { status: 201 }
  );
  setSessionCookie(response, token);
  return response;
}

export async function loginClient(request: NextRequest) {
  const body = await readJsonObject(request);
  const email = normalizeEmail(stringField(body, "email"));
  const password = stringField(body, "password");
  const identifier = `customer:${email}`;

  if (!email || !password || !isEmail(email)) {
    return jsonError(422, "INVALID_INPUT", "Vui lòng nhập email và mật khẩu.");
  }

  const lockout = await checkLoginLockout(prisma, AuthPortal.CLIENT, identifier);

  if (lockout.locked) {
    return jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(lockout.retryAfterSeconds));
  }

  const account = await prisma.customerAccount.findFirst({
    where: {
      email: { equals: email, mode: "insensitive" },
      type: CustomerAccountType.FULL
    }
  });

  if (!account?.passwordHash) {
    const failure = await recordLoginFailure(prisma, AuthPortal.CLIENT, identifier);
    await auditLoginFailed({
      portal: "client",
      identifier: email,
      reason: failure.locked ? "LOCKOUT_ACTIVE" : "INVALID_CREDENTIALS",
      request
    });
    return failure.locked
      ? jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(failure.retryAfterSeconds))
      : jsonError(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
  }

  const validPassword = await verifyPassword(password, account.passwordHash);

  if (!validPassword) {
    const failure = await recordLoginFailure(prisma, AuthPortal.CLIENT, identifier);
    await auditLoginFailed({
      portal: "client",
      identifier: email,
      reason: failure.locked ? "LOCKOUT_ACTIVE" : "INVALID_CREDENTIALS",
      request,
      target: {
        type: "CustomerAccount",
        id: account.id
      }
    });
    return failure.locked
      ? jsonError(429, "LOCKOUT_ACTIVE", lockoutMessage(failure.retryAfterSeconds))
      : jsonError(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
  }

  await clearLoginFailures(prisma, AuthPortal.CLIENT, identifier);
  const token = await createClientSession(account, request);
  await auditCustomerAction({
    action: "LOGIN_SUCCESS",
    customerId: account.id,
    request,
    metadata: {
      portal: "client"
    }
  });

  const response = jsonOk({
    nextPath: "/client/account",
    account: safeCustomerAccount(account)
  });
  setSessionCookie(response, token);
  return response;
}

export async function logout(request: NextRequest) {
  const context = await getAuthContextFromRequest(request);

  if (context) {
    const revoked = await revokeSession(context.session.id);
    const actor =
      context.portal === "business"
        ? { actorId: context.account.id }
        : { actor: { type: "CustomerAccount" as const, id: context.account.id } };

    await createAuditLog(prisma, {
      ...actor,
      action: "LOGOUT",
      target: {
        type: context.portal === "business" ? "BusinessAccount" : "CustomerAccount",
        id: context.account.id
      },
      ipAddress: getRequestIp(request),
      metadata: {
        portal: context.portal
      }
    });

    if (revoked) {
      await createAuditLog(prisma, {
        ...actor,
        action: "SESSION_REVOKED",
        target: {
          type: "AuthSession",
          id: context.session.id
        },
        ipAddress: getRequestIp(request),
        metadata: {
          portal: context.portal
        }
      });
    }
  }

  const response = jsonOk({ nextPath: context?.portal === "client" ? "/client/login" : "/business/login" });
  clearAuthCookies(response);
  return response;
}

export async function me(request: NextRequest) {
  const context = await getAuthContextFromRequest(request);

  if (!context) {
    return jsonError(401, "INVALID_TOKEN", "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  return jsonOk({
    authenticated: true,
    context
  });
}
