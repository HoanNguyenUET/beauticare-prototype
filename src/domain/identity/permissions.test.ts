import { BusinessRole } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { hasBusinessPermission, listBusinessPermissions } from "./permissions";

describe("business permission matrix", () => {
  it("grants Owner every permission", () => {
    expect(hasBusinessPermission(BusinessRole.OWNER, "staff.delete")).toBe(true);
    expect(hasBusinessPermission(BusinessRole.OWNER, "salon.config")).toBe(true);
  });

  it("requires configurable Manager permission overrides for staff administration", () => {
    expect(hasBusinessPermission(BusinessRole.MANAGER, "staff.create")).toBe(false);
    expect(
      hasBusinessPermission(BusinessRole.MANAGER, "staff.create", [
        { permission: "staff.create", granted: true }
      ])
    ).toBe(true);
    expect(hasBusinessPermission(BusinessRole.MANAGER, "service.crud")).toBe(true);
  });

  it("keeps Accountant read-only for management permissions", () => {
    expect(hasBusinessPermission(BusinessRole.ACCOUNTANT, "report.revenue")).toBe(true);
    expect(hasBusinessPermission(BusinessRole.ACCOUNTANT, "staff.create")).toBe(false);
    expect(hasBusinessPermission(BusinessRole.ACCOUNTANT, "service.crud")).toBe(false);
    expect(listBusinessPermissions(BusinessRole.ACCOUNTANT)).toEqual([
      "report.revenue",
      "report.earnings",
      "intercom.use"
    ]);
  });

  it("keeps Receptionist and Technician out of salon administration", () => {
    expect(hasBusinessPermission(BusinessRole.RECEPTIONIST, "payment.checkout")).toBe(true);
    expect(hasBusinessPermission(BusinessRole.RECEPTIONIST, "salon.config")).toBe(false);
    expect(hasBusinessPermission(BusinessRole.TECHNICIAN, "appointment.checkin")).toBe(true);
    expect(hasBusinessPermission(BusinessRole.TECHNICIAN, "payment.checkout")).toBe(false);
  });
});

