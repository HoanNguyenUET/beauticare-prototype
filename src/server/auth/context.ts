import { BusinessAccountStatus, type BusinessRole, type CustomerAccountType } from "@prisma/client";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { AUTH_SESSION_COOKIE } from "./constants";
import { sha256 } from "./crypto";
import { verifyAuthJwt } from "./jwt";
import { listBusinessPermissions, type PermissionKey } from "@/src/domain/identity/permissions";
import { prisma } from "@/src/server/db";

export type BusinessAuthContext = {
  portal: "business";
  session: {
    id: string;
    expiresAt: Date;
  };
  account: {
    id: string;
    name: string;
    email: string | null;
    username: string | null;
    role: BusinessRole;
    status: BusinessAccountStatus;
    passwordChanged: boolean;
  };
  salon: {
    id: string;
    name: string;
    code: string;
  };
  permissions: PermissionKey[];
};

export type ClientAuthContext = {
  portal: "client";
  session: {
    id: string;
    expiresAt: Date;
  };
  account: {
    id: string;
    email: string | null;
    name: string;
    phone: string | null;
    type: CustomerAccountType;
  };
};

export type AuthContext = BusinessAuthContext | ClientAuthContext;

export async function getAuthContextForToken(token: string | undefined | null) {
  if (!token) {
    return null;
  }

  const claims = await verifyAuthJwt(token);

  if (!claims || claims.purpose !== "session" || !claims.sessionId) {
    return null;
  }

  const session = await prisma.authSession.findUnique({
    where: { id: claims.sessionId },
    include: {
      businessAccount: {
        include: {
          salon: true,
          staffPermissions: true
        }
      },
      customerAccount: true
    }
  });

  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date() ||
    session.sessionTokenHash !== sha256(token)
  ) {
    return null;
  }

  if (claims.portal === "business") {
    const account = session.businessAccount;

    if (!account || account.status !== BusinessAccountStatus.ACTIVE || !account.passwordChanged) {
      return null;
    }

    return {
      portal: "business",
      session: {
        id: session.id,
        expiresAt: session.expiresAt
      },
      account: {
        id: account.id,
        name: account.name,
        email: account.email,
        username: account.username,
        role: account.role,
        status: account.status,
        passwordChanged: account.passwordChanged
      },
      salon: {
        id: account.salon.id,
        name: account.salon.name,
        code: account.salon.code
      },
      permissions: listBusinessPermissions(account.role, account.staffPermissions)
    } satisfies BusinessAuthContext;
  }

  const account = session.customerAccount;

  if (!account) {
    return null;
  }

  return {
    portal: "client",
    session: {
      id: session.id,
      expiresAt: session.expiresAt
    },
    account: {
      id: account.id,
      email: account.email,
      name: account.name,
      phone: account.phone,
      type: account.type
    }
  } satisfies ClientAuthContext;
}

export async function getAuthContextFromRequest(request: NextRequest) {
  return getAuthContextForToken(request.cookies.get(AUTH_SESSION_COOKIE)?.value);
}

export async function getAuthContextFromCookies() {
  const cookieStore = await cookies();
  return getAuthContextForToken(cookieStore.get(AUTH_SESSION_COOKIE)?.value);
}

export async function getBusinessAuthContextFromCookies() {
  const context = await getAuthContextFromCookies();
  return context?.portal === "business" ? context : null;
}

export async function getClientAuthContextFromCookies() {
  const context = await getAuthContextFromCookies();
  return context?.portal === "client" ? context : null;
}

