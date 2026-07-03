import { describe, expect, it } from "vitest";
import { createHealthPayload } from "./health";

describe("createHealthPayload", () => {
  it("returns a stable health response shape", () => {
    const payload = createHealthPayload(new Date("2026-07-03T00:00:00.000Z"));

    expect(payload).toEqual({
      status: "ok",
      service: "beauty-care-prototype",
      timestamp: "2026-07-03T00:00:00.000Z"
    });
  });
});
