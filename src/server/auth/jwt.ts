import type { BusinessRole } from "@prisma/client";
import { jwtVerify, SignJWT } from "jose";

export type AuthJwtPurpose = "session" | "business_password_change";
export type AuthJwtPortal = "business" | "client";

export type AuthJwtClaims = {
  purpose: AuthJwtPurpose;
  portal: AuthJwtPortal;
  accountId: string;
  sessionId?: string;
  salonId?: string;
  role?: BusinessRole;
};

const LOCAL_AUTH_SECRET =
  "beauty-care-local-development-secret-minimum-32-characters";

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;

  if (secret && secret.length >= 32) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be at least 32 characters in production.");
  }

  return LOCAL_AUTH_SECRET;
}

function getJwtKey() {
  return new TextEncoder().encode(getAuthSecret());
}

export async function signAuthJwt(claims: AuthJwtClaims, maxAgeSeconds: number) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .setSubject(claims.accountId)
    .sign(getJwtKey());
}

export async function verifyAuthJwt(token: string): Promise<AuthJwtClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtKey());
    const purpose = payload.purpose;
    const portal = payload.portal;
    const accountId = payload.accountId ?? payload.sub;

    if (
      (purpose !== "session" && purpose !== "business_password_change") ||
      (portal !== "business" && portal !== "client") ||
      typeof accountId !== "string"
    ) {
      return null;
    }

    return {
      purpose,
      portal,
      accountId,
      sessionId: typeof payload.sessionId === "string" ? payload.sessionId : undefined,
      salonId: typeof payload.salonId === "string" ? payload.salonId : undefined,
      role: typeof payload.role === "string" ? (payload.role as BusinessRole) : undefined
    };
  } catch {
    return null;
  }
}

