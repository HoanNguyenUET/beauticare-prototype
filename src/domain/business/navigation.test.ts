import { BusinessRole } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  canAccessBusinessRoute,
  filterBusinessMenu,
  type BusinessAccessContext
} from "./navigation";
import type { PermissionKey } from "@/src/domain/identity/permissions";

function context(role: BusinessRole, permissions: PermissionKey[]): BusinessAccessContext {
  return {
    role,
    permissions
  };
}

describe("business navigation authorization", () => {
  it("shows the Owner every Business route", () => {
    const menu = filterBusinessMenu(
      context(BusinessRole.OWNER, [
        "staff.create",
        "staff.delete",
        "staff.reset_password",
        "salon.config",
        "service.crud",
        "schedule.view_all",
        "schedule.create",
        "appointment.checkin",
        "payment.checkout",
        "report.revenue",
        "report.earnings",
        "product.crud",
        "social.post",
        "intercom.use"
      ])
    );

    expect(menu.map((item) => item.id)).toEqual([
      "dashboard",
      "bookings",
      "customers",
      "intercom",
      "staff",
      "services",
      "payments",
      "reports",
      "products",
      "social",
      "settings"
    ]);
  });

  it("keeps Receptionist focused on booking, customer, checkout, and intercom work", () => {
    const receptionist = context(BusinessRole.RECEPTIONIST, [
      "schedule.view_all",
      "schedule.create",
      "appointment.checkin",
      "payment.checkout",
      "intercom.use"
    ]);

    expect(filterBusinessMenu(receptionist).map((item) => item.id)).toEqual([
      "dashboard",
      "bookings",
      "customers",
      "intercom",
      "payments"
    ]);
    expect(canAccessBusinessRoute(receptionist, "staff")).toBe(false);
    expect(canAccessBusinessRoute(receptionist, "settings")).toBe(false);
  });

  it("shows Technician personal operation routes without admin routes", () => {
    const technician = context(BusinessRole.TECHNICIAN, [
      "appointment.checkin",
      "report.earnings",
      "intercom.use"
    ]);

    expect(filterBusinessMenu(technician).map((item) => item.id)).toEqual([
      "dashboard",
      "bookings",
      "customers",
      "intercom",
      "reports"
    ]);
    expect(canAccessBusinessRoute(technician, "staff")).toBe(false);
    expect(canAccessBusinessRoute(technician, "services")).toBe(false);
    expect(canAccessBusinessRoute(technician, "settings")).toBe(false);
  });

  it("keeps Accountant read-only and out of CRM/admin routes", () => {
    const accountant = context(BusinessRole.ACCOUNTANT, [
      "report.revenue",
      "report.earnings",
      "intercom.use"
    ]);

    expect(filterBusinessMenu(accountant).map((item) => item.id)).toEqual([
      "dashboard",
      "intercom",
      "reports"
    ]);
    expect(canAccessBusinessRoute(accountant, "customers")).toBe(false);
    expect(canAccessBusinessRoute(accountant, "staff")).toBe(false);
    expect(canAccessBusinessRoute(accountant, "settings")).toBe(false);
  });

  it("lets Managers view staff read-only while keeping settings permission gated", () => {
    const managerWithoutOverrides = context(BusinessRole.MANAGER, [
      "service.crud",
      "schedule.view_all",
      "schedule.create",
      "appointment.checkin",
      "payment.checkout",
      "report.revenue",
      "report.earnings",
      "product.crud",
      "social.post",
      "intercom.use"
    ]);
    const managerWithStaff = context(BusinessRole.MANAGER, [
      ...managerWithoutOverrides.permissions,
      "staff.create"
    ]);

    expect(canAccessBusinessRoute(managerWithoutOverrides, "staff")).toBe(true);
    expect(canAccessBusinessRoute(managerWithoutOverrides, "settings")).toBe(false);
    expect(canAccessBusinessRoute(managerWithStaff, "staff")).toBe(true);
  });
});
