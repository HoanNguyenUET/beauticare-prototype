import { AuthPortal, type PrismaClient } from "@prisma/client";
import {
  LOGIN_LOCKOUT_THRESHOLD,
  LOGIN_LOCKOUT_WINDOW_MS
} from "./constants";
import { sha256 } from "./crypto";

type LoginAttemptClient = Pick<PrismaClient, "loginAttempt">;

type LockoutResult =
  | {
      locked: false;
    }
  | {
      locked: true;
      retryAfterSeconds: number;
    };

function identifierHash(portal: AuthPortal, identifier: string) {
  return sha256(`${portal}:${identifier.trim().toLowerCase()}`);
}

function retryAfterSeconds(lockedUntil: Date, now: Date) {
  return Math.max(1, Math.ceil((lockedUntil.getTime() - now.getTime()) / 1000));
}

export async function checkLoginLockout(
  client: LoginAttemptClient,
  portal: AuthPortal,
  identifier: string,
  now = new Date()
): Promise<LockoutResult> {
  const attempt = await client.loginAttempt.findUnique({
    where: {
      portal_identifierHash: {
        portal,
        identifierHash: identifierHash(portal, identifier)
      }
    }
  });

  if (!attempt?.lockedUntil || attempt.lockedUntil <= now) {
    return { locked: false };
  }

  return {
    locked: true,
    retryAfterSeconds: retryAfterSeconds(attempt.lockedUntil, now)
  };
}

export async function recordLoginFailure(
  client: LoginAttemptClient,
  portal: AuthPortal,
  identifier: string,
  now = new Date()
): Promise<LockoutResult> {
  const hash = identifierHash(portal, identifier);
  const existing = await client.loginAttempt.findUnique({
    where: {
      portal_identifierHash: {
        portal,
        identifierHash: hash
      }
    }
  });

  const isFreshWindow =
    existing && now.getTime() - existing.firstFailedAt.getTime() <= LOGIN_LOCKOUT_WINDOW_MS;
  const nextAttempts = isFreshWindow ? existing.attempts + 1 : 1;
  const lockedUntil =
    nextAttempts >= LOGIN_LOCKOUT_THRESHOLD
      ? new Date(now.getTime() + LOGIN_LOCKOUT_WINDOW_MS)
      : null;

  await client.loginAttempt.upsert({
    where: {
      portal_identifierHash: {
        portal,
        identifierHash: hash
      }
    },
    update: {
      attempts: nextAttempts,
      firstFailedAt: isFreshWindow && existing ? existing.firstFailedAt : now,
      lastFailedAt: now,
      lockedUntil
    },
    create: {
      portal,
      identifierHash: hash,
      attempts: nextAttempts,
      firstFailedAt: now,
      lastFailedAt: now,
      lockedUntil
    }
  });

  if (!lockedUntil) {
    return { locked: false };
  }

  return {
    locked: true,
    retryAfterSeconds: retryAfterSeconds(lockedUntil, now)
  };
}

export async function clearLoginFailures(
  client: LoginAttemptClient,
  portal: AuthPortal,
  identifier: string
) {
  await client.loginAttempt
    .delete({
      where: {
        portal_identifierHash: {
          portal,
          identifierHash: identifierHash(portal, identifier)
        }
      }
    })
    .catch(() => undefined);
}

