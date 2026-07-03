import { randomUUID } from "node:crypto";
import type { BusinessAccount, BusinessRole, CustomerAccount } from "@prisma/client";
import type { NextRequest as RequestWithHeaders } from "next/server";
import { SESSION_MAX_AGE_SECONDS } from "./constants";
import { sha256 } from "./crypto";
import { signAuthJwt } from "./jwt";
import { getRequestIp } from "./request";
import { prisma } from "@/src/server/db";

type BusinessSessionAccount = Pick<BusinessAccount, "id" | "salonId"> & {
  role: BusinessRole;
};

type ClientSessionAccount = Pick<CustomerAccount, "id">;

function sessionExpiresAt() {
  return new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
}

export async function createBusinessSession(
  account: BusinessSessionAccount,
  request: RequestWithHeaders
) {
  const sessionId = randomUUID();
  const token = await signAuthJwt(
    {
      purpose: "session",
      portal: "business",
      accountId: account.id,
      sessionId,
      salonId: account.salonId,
      role: account.role
    },
    SESSION_MAX_AGE_SECONDS
  );

  await prisma.authSession.create({
    data: {
      id: sessionId,
      businessAccountId: account.id,
      sessionTokenHash: sha256(token),
      expiresAt: sessionExpiresAt(),
      userAgent: request.headers.get("user-agent") ?? undefined,
      ipAddress: getRequestIp(request)
    }
  });

  return token;
}

export async function createClientSession(
  account: ClientSessionAccount,
  request: RequestWithHeaders
) {
  const sessionId = randomUUID();
  const token = await signAuthJwt(
    {
      purpose: "session",
      portal: "client",
      accountId: account.id,
      sessionId
    },
    SESSION_MAX_AGE_SECONDS
  );

  await prisma.authSession.create({
    data: {
      id: sessionId,
      customerAccountId: account.id,
      sessionTokenHash: sha256(token),
      expiresAt: sessionExpiresAt(),
      userAgent: request.headers.get("user-agent") ?? undefined,
      ipAddress: getRequestIp(request)
    }
  });

  return token;
}

export async function revokeSession(sessionId: string) {
  return prisma.authSession
    .update({
      where: { id: sessionId },
      data: { revokedAt: new Date() }
    })
    .catch(() => null);
}
