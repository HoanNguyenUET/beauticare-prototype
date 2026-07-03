import { DayOfWeek } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { defaultBusinessHours, validateBusinessHours } from "./validation";

describe("salon config validation", () => {
  it("accepts non-overlapping business hour ranges", () => {
    const hours = defaultBusinessHours().map((day) =>
      day.dayOfWeek === DayOfWeek.MON
        ? {
            dayOfWeek: DayOfWeek.MON,
            isClosed: false,
            ranges: [
              { startMinutes: 9 * 60, endMinutes: 12 * 60 },
              { startMinutes: 13 * 60, endMinutes: 18 * 60 }
            ]
          }
        : day
    );

    expect(validateBusinessHours(hours)).toEqual({ ok: true });
  });

  it("rejects a range where end is not after start", () => {
    const hours = defaultBusinessHours().map((day) =>
      day.dayOfWeek === DayOfWeek.MON
        ? {
            dayOfWeek: DayOfWeek.MON,
            isClosed: false,
            ranges: [{ startMinutes: 10 * 60, endMinutes: 10 * 60 }]
          }
        : day
    );

    expect(validateBusinessHours(hours)).toMatchObject({
      ok: false,
      message: "Giờ mở cửa phải trước giờ đóng cửa."
    });
  });

  it("rejects overlapping ranges on the same day", () => {
    const hours = defaultBusinessHours().map((day) =>
      day.dayOfWeek === DayOfWeek.MON
        ? {
            dayOfWeek: DayOfWeek.MON,
            isClosed: false,
            ranges: [
              { startMinutes: 9 * 60, endMinutes: 13 * 60 },
              { startMinutes: 12 * 60, endMinutes: 17 * 60 }
            ]
          }
        : day
    );

    expect(validateBusinessHours(hours)).toMatchObject({
      ok: false,
      message: "Các ca làm việc không được trùng giờ."
    });
  });
});
