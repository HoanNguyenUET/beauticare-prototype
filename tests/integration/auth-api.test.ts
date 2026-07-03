import { randomUUID } from "node:crypto";
import {
  BusinessAccountStatus,
  BusinessAuthMethod,
  BusinessRole,
  CustomerAccountType,
  PrismaClient,
  RoleTemplate
} from "@prisma/client";
import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import { POST as changePasswordPost } from "../../app/api/auth/business/change-password/route";
import { POST as businessLoginPost } from "../../app/api/auth/business/login/route";
import { POST as resetBusinessPasswordPost } from "../../app/api/auth/business/reset-password/route";
import { POST as registerOwnerPost } from "../../app/api/auth/business/register-owner/route";
import { POST as clientLoginPost } from "../../app/api/auth/client/login/route";
import { POST as clientRegisterPost } from "../../app/api/auth/client/register/route";
import { POST as staffCollectionPost } from "../../app/api/business/staff/route";
import { PUT as staffPermissionsPut } from "../../app/api/business/staff/[id]/permissions/route";
import { POST as staffResetPasswordPost } from "../../app/api/business/staff/[id]/reset-password/route";
import { PATCH as bookingSettingsPatch } from "../../app/api/business/settings/booking/route";
import { GET as clientContextGet } from "../../app/api/client/context/route";
import { GET as meGet } from "../../app/api/auth/me/route";
import { POST as logoutPost } from "../../app/api/auth/logout/route";
import { hashPassword } from "../../src/domain/identity/password";
import { AUTH_SESSION_COOKIE, BUSINESS_TEMP_COOKIE } from "../../src/server/auth/constants";
import { sha256 } from "../../src/server/auth/crypto";

const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});

function uniqueSuffix() {
  return randomUUID().replace(/-/g, "").slice(0, 10);
}

function uniqueSalonCode() {
  return `T${randomUUID().replace(/-/g, "").slice(0, 5).toUpperCase()}`;
}

function jsonRequest(
  path: string,
  body: Record<string, unknown>,
  cookie?: string,
  method = "POST"
) {
  return new NextRequest(new URL(path, "http://localhost"), {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {})
    },
    body: JSON.stringify(body)
  });
}

function getRequest(path: string, cookie?: string) {
  return new NextRequest(new URL(path, "http://localhost"), {
    method: "GET",
    headers: cookie ? { cookie } : undefined
  });
}

function cookieHeader(response: Response, name: string) {
  const setCookie = response.headers.get("set-cookie") ?? "";
  const match = setCookie.match(new RegExp(`${name}=([^;]+)`));

  expect(match).not.toBeNull();
  return `${name}=${match?.[1] ?? ""}`;
}

async function createSalonFixture() {
  const code = uniqueSalonCode();
  const salon = await prisma.salon.create({
    data: {
      code,
      name: `Test Salon ${code}`,
      phone: "7145551111",
      address: "100 Test Ave, Westminster, CA 92683"
    }
  });

  await prisma.location.create({
    data: {
      salonId: salon.id,
      name: `${salon.name} - Main`,
      phone: "7145551111",
      address: "100 Test Ave, Westminster, CA 92683",
      isPrimary: true
    }
  });

  return salon;
}

async function createOwnerFixture(email: string, password = "BeautyCare123!") {
  const salon = await createSalonFixture();
  const owner = await prisma.businessAccount.create({
    data: {
      salonId: salon.id,
      email,
      phone: "7145551111",
      name: "Test Owner",
      role: BusinessRole.OWNER,
      status: BusinessAccountStatus.ACTIVE,
      passwordHash: await hashPassword(password),
      passwordChanged: true,
      authMethod: BusinessAuthMethod.EMAIL
    }
  });

  return { salon, owner, password };
}

async function createStaffFixture(input?: {
  status?: BusinessAccountStatus;
  passwordChanged?: boolean;
  password?: string;
  role?: BusinessRole;
  salonId?: string;
  salonCode?: string;
  usernameSuffix?: string;
}) {
  const salon = input?.salonId
    ? { id: input.salonId, code: input.salonCode ?? uniqueSalonCode() }
    : await createSalonFixture();
  const password = input?.password ?? "BeautyCare123!";
  const username = `${salon.code}_${input?.usernameSuffix ?? "staff"}`;
  const staff = await prisma.businessAccount.create({
    data: {
      salonId: salon.id,
      username,
      email: `staff-${uniqueSuffix()}@example.com`,
      phone: "7145552222",
      name: "Test Staff",
      role: input?.role ?? BusinessRole.TECHNICIAN,
      status: input?.status ?? BusinessAccountStatus.CREATED,
      passwordHash: await hashPassword(password),
      passwordChanged: input?.passwordChanged ?? false,
      authMethod: null,
      managerTemplate: input?.role === BusinessRole.MANAGER ? RoleTemplate.CUSTOM : null
    }
  });

  return { salon, staff, username, password };
}

async function loginBusinessCookie(input:
  | { accountType: "OWNER"; email: string; password: string }
  | { accountType: "STAFF"; username: string; password: string }) {
  const response = await businessLoginPost(
    jsonRequest("/api/auth/business/login", input)
  );

  expect(response.status).toBe(200);
  return cookieHeader(response, AUTH_SESSION_COOKIE);
}

function routeParams(id: string) {
  return {
    params: Promise.resolve({ id })
  };
}

describe("auth API routes", () => {
  it("registers an Owner, creates a unique salon code, default location, session cookie, and audit log", async () => {
    const suffix = uniqueSuffix();
    const response = await registerOwnerPost(
      jsonRequest("/api/auth/business/register-owner", {
        salonName: `Luxury Nails ${suffix}`,
        ownerName: "Nguyen Owner",
        ownerEmail: `owner-${suffix}@example.com`,
        phone: "7145551234",
        address: "123 Bolsa Ave, Westminster, CA 92683",
        password: "BeautyCare123!"
      })
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.ok).toBe(true);
    expect(body.salon.code).toMatch(/^[A-Z0-9]{2}\d{3}$/);
    expect(response.headers.get("set-cookie")).toContain(AUTH_SESSION_COOKIE);

    const locationCount = await prisma.location.count({
      where: { salonId: body.salon.id }
    });
    const auditCount = await prisma.auditLog.count({
      where: {
        action: "OWNER_REGISTERED",
        targetId: body.account.id
      }
    });

    expect(locationCount).toBe(1);
    expect(auditCount).toBe(1);
    expect(JSON.stringify(body)).not.toContain("passwordHash");
  });

  it("logs an Owner in with email and rejects a wrong password with audit", async () => {
    const email = `owner-login-${uniqueSuffix()}@example.com`;
    const fixture = await createOwnerFixture(email);

    const success = await businessLoginPost(
      jsonRequest("/api/auth/business/login", {
        accountType: "OWNER",
        email,
        password: fixture.password
      })
    );
    const successBody = await success.json();

    expect(success.status).toBe(200);
    expect(successBody.nextPath).toBe("/business");
    expect(success.headers.get("set-cookie")).toContain(AUTH_SESSION_COOKIE);
    expect(JSON.stringify(successBody)).not.toContain("passwordHash");

    const fail = await businessLoginPost(
      jsonRequest("/api/auth/business/login", {
        accountType: "OWNER",
        email,
        password: "WrongPassword123!"
      })
    );
    const failBody = await fail.json();

    expect(fail.status).toBe(401);
    expect(failBody.error.message).toBe("Email hoặc mật khẩu không đúng.");

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "LOGIN_FAILED",
        targetId: fixture.owner.id
      }
    });
    expect(audit).toBeTruthy();
  });

  it("forces CREATED staff to change password before creating a business session", async () => {
    const fixture = await createStaffFixture();
    const login = await businessLoginPost(
      jsonRequest("/api/auth/business/login", {
        accountType: "STAFF",
        username: fixture.username,
        password: fixture.password
      })
    );
    const loginBody = await login.json();

    expect(login.status).toBe(200);
    expect(loginBody.requirePasswordChange).toBe(true);
    expect(loginBody.nextPath).toBe("/business/change-password");
    expect(login.headers.get("set-cookie")).toContain(BUSINESS_TEMP_COOKIE);

    const tempCookie = cookieHeader(login, BUSINESS_TEMP_COOKIE);
    const change = await changePasswordPost(
      jsonRequest(
        "/api/auth/business/change-password",
        {
          currentPassword: fixture.password,
          newPassword: "MyOwn456",
          confirmPassword: "MyOwn456"
        },
        tempCookie
      )
    );
    const changeBody = await change.json();

    expect(change.status).toBe(200);
    expect(changeBody.nextPath).toBe("/business");
    expect(change.headers.get("set-cookie")).toContain(AUTH_SESSION_COOKIE);

    const updated = await prisma.businessAccount.findUniqueOrThrow({
      where: { id: fixture.staff.id }
    });
    expect(updated.status).toBe(BusinessAccountStatus.ACTIVE);
    expect(updated.passwordChanged).toBe(true);
  });

  it("blocks LOCKED staff and locks out repeated failed staff login", async () => {
    const locked = await createStaffFixture({
      status: BusinessAccountStatus.LOCKED,
      passwordChanged: true
    });
    const lockedResponse = await businessLoginPost(
      jsonRequest("/api/auth/business/login", {
        accountType: "STAFF",
        username: locked.username,
        password: locked.password
      })
    );
    const lockedBody = await lockedResponse.json();

    expect(lockedResponse.status).toBe(403);
    expect(lockedBody.error.code).toBe("ACCOUNT_LOCKED");

    const active = await createStaffFixture({
      status: BusinessAccountStatus.ACTIVE,
      passwordChanged: true
    });

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const response = await businessLoginPost(
        jsonRequest("/api/auth/business/login", {
          accountType: "STAFF",
          username: active.username,
          password: "WrongPassword123!"
        })
      );
      expect(response.status).toBe(401);
    }

    const lockout = await businessLoginPost(
      jsonRequest("/api/auth/business/login", {
        accountType: "STAFF",
        username: active.username,
        password: "WrongPassword123!"
      })
    );
    const lockoutBody = await lockout.json();

    expect(lockout.status).toBe(429);
    expect(lockoutBody.error.code).toBe("LOCKOUT_ACTIVE");
  });

  it("registers and logs in a Customer even when the email exists in BusinessAccount", async () => {
    const email = `overlap-${uniqueSuffix()}@example.com`;
    await createOwnerFixture(email);

    const register = await clientRegisterPost(
      jsonRequest("/api/auth/client/register", {
        email,
        password: "BeautyCare123!",
        name: "Khach Test"
      })
    );
    const registerBody = await register.json();

    expect(register.status).toBe(201);
    expect(registerBody.nextPath).toBe("/client/account");
    expect(register.headers.get("set-cookie")).toContain(AUTH_SESSION_COOKIE);

    const customer = await prisma.customerAccount.findFirstOrThrow({
      where: {
        email,
        type: CustomerAccountType.FULL
      }
    });
    expect(customer.email).toBe(email);

    const login = await clientLoginPost(
      jsonRequest("/api/auth/client/login", {
        email,
        password: "BeautyCare123!"
      })
    );
    const loginBody = await login.json();

    expect(login.status).toBe(200);
    expect(loginBody.nextPath).toBe("/client/account");
    expect(JSON.stringify(loginBody)).not.toContain("passwordHash");
  });

  it("returns me context and revokes the session on logout", async () => {
    const email = `client-logout-${uniqueSuffix()}@example.com`;
    const register = await clientRegisterPost(
      jsonRequest("/api/auth/client/register", {
        email,
        password: "BeautyCare123!",
        name: "Logout Test"
      })
    );
    const sessionCookie = cookieHeader(register, AUTH_SESSION_COOKIE);

    const me = await meGet(getRequest("/api/auth/me", sessionCookie));
    const meBody = await me.json();
    expect(me.status).toBe(200);
    expect(meBody.context.portal).toBe("client");
    expect(meBody.context.account.email).toBe(email);

    const logout = await logoutPost(jsonRequest("/api/auth/logout", {}, sessionCookie));
    const logoutBody = await logout.json();
    expect(logout.status).toBe(200);
    expect(logoutBody.nextPath).toBe("/client/login");

    const revokedMe = await meGet(getRequest("/api/auth/me", sessionCookie));
    expect(revokedMe.status).toBe(401);

    const logoutAudit = await prisma.auditLog.findFirst({
      where: {
        action: "LOGOUT",
        targetType: "CustomerAccount",
        targetId: meBody.context.account.id
      }
    });
    const revokeAudit = await prisma.auditLog.findFirst({
      where: {
        action: "SESSION_REVOKED",
        targetType: "AuthSession",
        targetId: meBody.context.session.id
      }
    });
    expect(logoutAudit).toBeTruthy();
    expect(revokeAudit).toBeTruthy();
  });

  it("returns public client context without leaking business authorization data", async () => {
    const response = await clientContextGet(getRequest("/api/client/context"));
    const body = await response.json();
    const serialized = JSON.stringify(body);

    expect(response.status).toBe(200);
    expect(body.context.account).toBeNull();
    expect(body.context.publicSalons.length).toBeGreaterThan(0);
    expect(serialized).not.toContain("permissions");
    expect(serialized).not.toContain("BusinessAccount");
    expect(serialized).not.toContain("OWNER");
  });

  it("returns the current customer account in client context", async () => {
    const email = `client-context-${uniqueSuffix()}@example.com`;
    const register = await clientRegisterPost(
      jsonRequest("/api/auth/client/register", {
        email,
        password: "BeautyCare123!",
        name: "Context Test"
      })
    );
    const sessionCookie = cookieHeader(register, AUTH_SESSION_COOKIE);

    const response = await clientContextGet(getRequest("/api/client/context", sessionCookie));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.context.account.email).toBe(email);
    expect(body.context.account.name).toBe("Context Test");
    expect(JSON.stringify(body.context.account)).not.toContain("passwordHash");
  });

  it("enforces staff.create permission for staff creation by role", async () => {
    const ownerFixture = await createOwnerFixture(`staff-owner-${uniqueSuffix()}@example.com`);
    const ownerCookie = await loginBusinessCookie({
      accountType: "OWNER",
      email: ownerFixture.owner.email ?? "",
      password: ownerFixture.password
    });
    const managerFixture = await createStaffFixture({
      salonId: ownerFixture.salon.id,
      salonCode: ownerFixture.salon.code,
      role: BusinessRole.MANAGER,
      status: BusinessAccountStatus.ACTIVE,
      passwordChanged: true,
      usernameSuffix: `manager_${uniqueSuffix()}`
    });
    const managerCookie = await loginBusinessCookie({
      accountType: "STAFF",
      username: managerFixture.username,
      password: managerFixture.password
    });

    const denied = await staffCollectionPost(
      jsonRequest(
        "/api/business/staff",
        {
          name: "Denied Staff",
          role: "RECEPTIONIST",
          phone: "7145554455"
        },
        managerCookie
      )
    );
    expect(denied.status).toBe(403);

    await prisma.staffPermission.create({
      data: {
        staffId: managerFixture.staff.id,
        permission: "staff.create",
        granted: true,
        updatedById: ownerFixture.owner.id
      }
    });

    const granted = await staffCollectionPost(
      jsonRequest(
        "/api/business/staff",
        {
          name: "Allowed Staff",
          role: "RECEPTIONIST",
          phone: "7145554456"
        },
        managerCookie
      )
    );
    const grantedBody = await granted.json();
    expect(granted.status).toBe(201);
    expect(grantedBody.staff.username).toMatch(new RegExp(`^${ownerFixture.salon.code}_allowed_staff`));
    expect(grantedBody.tempPassword).toHaveLength(8);

    for (const role of [BusinessRole.RECEPTIONIST, BusinessRole.TECHNICIAN, BusinessRole.ACCOUNTANT]) {
      const fixture = await createStaffFixture({
        salonId: ownerFixture.salon.id,
        salonCode: ownerFixture.salon.code,
        role,
        status: BusinessAccountStatus.ACTIVE,
        passwordChanged: true,
        usernameSuffix: `${role.toLowerCase()}_${uniqueSuffix()}`
      });
      const cookie = await loginBusinessCookie({
        accountType: "STAFF",
        username: fixture.username,
        password: fixture.password
      });
      const response = await staffCollectionPost(
        jsonRequest(
          "/api/business/staff",
          {
            name: `Denied ${role}`,
            role: "TECHNICIAN",
            phone: "7145554457"
          },
          cookie
        )
      );

      expect(response.status).toBe(403);
    }

    const ownerCreate = await staffCollectionPost(
      jsonRequest(
        "/api/business/staff",
        {
          name: "Owner Created Manager",
          role: "MANAGER",
          phone: "7145554458",
          managerTemplate: "OPERATIONS_MANAGER"
        },
        ownerCookie
      )
    );
    const ownerCreateBody = await ownerCreate.json();
    expect(ownerCreate.status).toBe(201);
    expect(ownerCreateBody.staff.role).toBe("MANAGER");
    expect(ownerCreateBody.staff.permissions["staff.create"]).toBe(true);
    expect(ownerCreateBody.staff.permissions["salon.config"]).toBe(false);
  });

  it("denies salon config API writes for Receptionist, Technician, and Accountant", async () => {
    const ownerFixture = await createOwnerFixture(`config-owner-${uniqueSuffix()}@example.com`);

    for (const role of [BusinessRole.RECEPTIONIST, BusinessRole.TECHNICIAN, BusinessRole.ACCOUNTANT]) {
      const fixture = await createStaffFixture({
        salonId: ownerFixture.salon.id,
        salonCode: ownerFixture.salon.code,
        role,
        status: BusinessAccountStatus.ACTIVE,
        passwordChanged: true,
        usernameSuffix: `config_${role.toLowerCase()}_${uniqueSuffix()}`
      });
      const cookie = await loginBusinessCookie({
        accountType: "STAFF",
        username: fixture.username,
        password: fixture.password
      });

      const response = await bookingSettingsPatch(
        jsonRequest(
          "/api/business/settings/booking",
          {
            bufferMinutes: 5,
            maxAdvanceDays: 30,
            cancellationWindowMinutes: 1440,
            noShowThresholdCount: 3,
            noShowFeeCents: 0,
            slotIntervalMinutes: 15
          },
          cookie,
          "PATCH"
        )
      );
      const body = await response.json();

      expect(response.status).toBe(403);
      expect(body.error.code).toBe("PERMISSION_DENIED");
    }
  });

  it("allows only Owner to update configurable Manager permissions", async () => {
    const ownerFixture = await createOwnerFixture(`perm-owner-${uniqueSuffix()}@example.com`);
    const ownerCookie = await loginBusinessCookie({
      accountType: "OWNER",
      email: ownerFixture.owner.email ?? "",
      password: ownerFixture.password
    });
    const target = await createStaffFixture({
      salonId: ownerFixture.salon.id,
      salonCode: ownerFixture.salon.code,
      role: BusinessRole.MANAGER,
      status: BusinessAccountStatus.ACTIVE,
      passwordChanged: true,
      usernameSuffix: `target_${uniqueSuffix()}`
    });
    const actorManager = await createStaffFixture({
      salonId: ownerFixture.salon.id,
      salonCode: ownerFixture.salon.code,
      role: BusinessRole.MANAGER,
      status: BusinessAccountStatus.ACTIVE,
      passwordChanged: true,
      usernameSuffix: `actor_${uniqueSuffix()}`
    });
    await prisma.staffPermission.create({
      data: {
        staffId: actorManager.staff.id,
        permission: "staff.create",
        granted: true,
        updatedById: ownerFixture.owner.id
      }
    });
    const managerCookie = await loginBusinessCookie({
      accountType: "STAFF",
      username: actorManager.username,
      password: actorManager.password
    });

    const denied = await staffPermissionsPut(
      jsonRequest(
        `/api/business/staff/${target.staff.id}/permissions`,
        {
          permissions: {
            "staff.create": true
          }
        },
        managerCookie,
        "PUT"
      ),
      routeParams(target.staff.id)
    );
    expect(denied.status).toBe(403);

    const invalidPermission = await staffPermissionsPut(
      jsonRequest(
        `/api/business/staff/${target.staff.id}/permissions`,
        {
          permissions: {
            "service.crud": false
          }
        },
        ownerCookie,
        "PUT"
      ),
      routeParams(target.staff.id)
    );
    const invalidBody = await invalidPermission.json();
    expect(invalidPermission.status).toBe(422);
    expect(invalidBody.error.code).toBe("PERMISSION_NOT_CONFIGURABLE");

    const success = await staffPermissionsPut(
      jsonRequest(
        `/api/business/staff/${target.staff.id}/permissions`,
        {
          permissions: {
            "staff.create": true,
            "staff.delete": false,
            "staff.reset_password": true
          }
        },
        ownerCookie,
        "PUT"
      ),
      routeParams(target.staff.id)
    );
    const successBody = await success.json();
    expect(success.status).toBe(200);
    expect(successBody.staff.permissions["staff.create"]).toBe(true);
    expect(successBody.staff.permissions["staff.delete"]).toBe(false);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "PERMISSION_CHANGE",
        targetId: target.staff.id
      }
    });
    expect(audit).toBeTruthy();
  });

  it("redeems staff QR reset once and rejects expired reset tokens", async () => {
    const ownerFixture = await createOwnerFixture(`reset-owner-${uniqueSuffix()}@example.com`);
    const ownerCookie = await loginBusinessCookie({
      accountType: "OWNER",
      email: ownerFixture.owner.email ?? "",
      password: ownerFixture.password
    });
    const staffFixture = await createStaffFixture({
      salonId: ownerFixture.salon.id,
      salonCode: ownerFixture.salon.code,
      status: BusinessAccountStatus.ACTIVE,
      passwordChanged: true,
      usernameSuffix: `reset_${uniqueSuffix()}`
    });

    const reset = await staffResetPasswordPost(
      jsonRequest(`/api/business/staff/${staffFixture.staff.id}/reset-password`, {}, ownerCookie),
      routeParams(staffFixture.staff.id)
    );
    const resetBody = await reset.json();
    expect(reset.status).toBe(200);
    expect(resetBody.reset.qrSvg).toContain("<svg");
    expect(resetBody.reset.fallbackCode).toMatch(/^[A-F0-9]{4}-[A-F0-9]{4}$/);

    const redeemed = await resetBusinessPasswordPost(
      jsonRequest("/api/auth/business/reset-password", {
        token: resetBody.reset.qrToken,
        newPassword: "NewStaff456",
        confirmPassword: "NewStaff456"
      })
    );
    expect(redeemed.status).toBe(200);
    expect(redeemed.headers.get("set-cookie")).toContain(AUTH_SESSION_COOKIE);

    const reused = await resetBusinessPasswordPost(
      jsonRequest("/api/auth/business/reset-password", {
        token: resetBody.reset.qrToken,
        newPassword: "Another456",
        confirmPassword: "Another456"
      })
    );
    const reusedBody = await reused.json();
    expect(reused.status).toBe(401);
    expect(reusedBody.error.code).toBe("QR_USED");

    const expiredReset = await staffResetPasswordPost(
      jsonRequest(`/api/business/staff/${staffFixture.staff.id}/reset-password`, {}, ownerCookie),
      routeParams(staffFixture.staff.id)
    );
    const expiredBody = await expiredReset.json();
    await prisma.authToken.update({
      where: {
        tokenHash: sha256(expiredBody.reset.qrToken)
      },
      data: {
        expiresAt: new Date(Date.now() - 1000)
      }
    });

    const expired = await resetBusinessPasswordPost(
      jsonRequest("/api/auth/business/reset-password", {
        token: expiredBody.reset.qrToken,
        newPassword: "Expired456",
        confirmPassword: "Expired456"
      })
    );
    const expiredError = await expired.json();
    expect(expired.status).toBe(401);
    expect(expiredError.error.code).toBe("QR_EXPIRED");
  });
});
