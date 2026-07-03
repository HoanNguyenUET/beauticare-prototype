import { describe, expect, it } from "vitest";
import {
  formatFallbackCode,
  getPasswordResetTokenExpiry,
  isPasswordResetTokenExpired,
  PASSWORD_RESET_TOKEN_TTL_MS
} from "./resetToken";

describe("password reset token rules", () => {
  it("expires reset tokens after five minutes", () => {
    const now = new Date("2026-07-03T08:00:00.000Z");
    const expiresAt = getPasswordResetTokenExpiry(now);

    expect(expiresAt.getTime() - now.getTime()).toBe(PASSWORD_RESET_TOKEN_TTL_MS);
    expect(isPasswordResetTokenExpired(expiresAt, new Date("2026-07-03T08:04:59.000Z"))).toBe(false);
    expect(isPasswordResetTokenExpired(expiresAt, new Date("2026-07-03T08:05:00.000Z"))).toBe(true);
  });

  it("formats fallback codes for text entry", () => {
    expect(formatFallbackCode("a1b2c3d4")).toBe("A1B2-C3D4");
    expect(formatFallbackCode(" A1 B2 ")).toBe("A1B2");
  });
});
