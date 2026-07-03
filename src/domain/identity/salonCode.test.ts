import { describe, expect, it } from "vitest";
import { buildSalonCodePrefix, generateSalonCode } from "./salonCode";

describe("salon code generator", () => {
  it("builds LN001 for Luxury Nails when the prefix is available", () => {
    expect(generateSalonCode("Luxury Nails", [])).toBe("LN001");
  });

  it("removes Vietnamese diacritics before building the prefix", () => {
    expect(buildSalonCodePrefix("Lụa Nails")).toBe("LN");
  });

  it("increments the numeric sequence when a salon code already exists", () => {
    expect(generateSalonCode("Luxury Nails", ["LN001", "LN002"])).toBe("LN003");
  });
});

