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
});

