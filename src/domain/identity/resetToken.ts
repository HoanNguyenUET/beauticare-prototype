export const PASSWORD_RESET_TOKEN_TTL_MS = 5 * 60 * 1000;

export function getPasswordResetTokenExpiry(now = new Date()) {
  return new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);
}

export function isPasswordResetTokenExpired(expiresAt: Date, now = new Date()) {
  return expiresAt.getTime() <= now.getTime();
}

export function formatFallbackCode(value: string) {
  const normalized = value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 8);
  return normalized.length > 4 ? `${normalized.slice(0, 4)}-${normalized.slice(4)}` : normalized;
}
