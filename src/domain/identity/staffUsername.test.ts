import { describe, expect, it } from "vitest";
import { generateStaffUsername, normalizeStaffUsernamePart } from "./staffUsername";

describe("staff username generator", () => {
  it("uses the fixed salon code as username prefix", () => {
    expect(generateStaffUsername("LN001", "Tuan", [])).toBe("LN001_tuan");
  });

  it("normalizes Vietnamese names and spaces", () => {
    expect(normalizeStaffUsernamePart("Tuấn Nguyễn")).toBe("tuan_nguyen");
  });

  it("adds a sequence when a username is already taken", () => {
    expect(generateStaffUsername("LN001", "Tuan", ["LN001_tuan"])).toBe("LN001_tuan1");
  });

  it("keeps sequencing across locked or old usernames passed by the caller", () => {
    expect(generateStaffUsername("LN001", "Tuan", ["LN001_tuan", "LN001_tuan1"])).toBe(
      "LN001_tuan2"
    );
  });

  it("falls back to staff when the name has no username characters", () => {
    expect(generateStaffUsername("LN001", "   !!!   ", [])).toBe("LN001_staff");
  });

  it("limits the normalized name part to 20 characters before suffixing", () => {
    expect(normalizeStaffUsernamePart("Nguyen Thi Minh Chau Long Name")).toBe("nguyen_thi_minh_chau");
  });
});
