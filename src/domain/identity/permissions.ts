import { BusinessRole, RoleTemplate } from "@prisma/client";

export const permissionKeys = [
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
] as const;

export type PermissionKey = (typeof permissionKeys)[number];
export type ConfigurableManagerPermission = (typeof configurableManagerPermissions)[number];

export const configurableManagerPermissions = [
  "staff.create",
  "staff.delete",
  "staff.reset_password",
  "salon.config"
] as const satisfies readonly PermissionKey[];

type PermissionGrant = "always" | "configurable" | "never";

type PermissionMatrix = Record<BusinessRole, Record<PermissionKey, PermissionGrant>>;

export type PermissionOverride = {
  permission: string;
  granted: boolean;
};

const neverForAll = Object.fromEntries(
  permissionKeys.map((permission) => [permission, "never"])
) as Record<PermissionKey, PermissionGrant>;

export const businessPermissionMatrix: PermissionMatrix = {
  [BusinessRole.OWNER]: Object.fromEntries(
    permissionKeys.map((permission) => [permission, "always"])
  ) as Record<PermissionKey, PermissionGrant>,
  [BusinessRole.MANAGER]: {
    ...neverForAll,
    "staff.create": "configurable",
    "staff.delete": "configurable",
    "staff.reset_password": "configurable",
    "salon.config": "configurable",
    "service.crud": "always",
    "schedule.view_all": "always",
    "schedule.create": "always",
    "appointment.checkin": "always",
    "payment.checkout": "always",
    "report.revenue": "always",
    "report.earnings": "always",
    "product.crud": "always",
    "social.post": "always",
    "intercom.use": "always"
  },
  [BusinessRole.RECEPTIONIST]: {
    ...neverForAll,
    "schedule.view_all": "always",
    "schedule.create": "always",
    "appointment.checkin": "always",
    "payment.checkout": "always",
    "intercom.use": "always"
  },
  [BusinessRole.TECHNICIAN]: {
    ...neverForAll,
    "appointment.checkin": "always",
    "report.earnings": "always",
    "intercom.use": "always"
  },
  [BusinessRole.ACCOUNTANT]: {
    ...neverForAll,
    "report.revenue": "always",
    "report.earnings": "always",
    "intercom.use": "always"
  }
};

export function isPermissionKey(value: string): value is PermissionKey {
  return permissionKeys.includes(value as PermissionKey);
}

export function isConfigurableManagerPermission(
  value: string
): value is ConfigurableManagerPermission {
  return configurableManagerPermissions.includes(value as ConfigurableManagerPermission);
}

export function managerTemplatePermissionDefaults(template: RoleTemplate | null | undefined) {
  return Object.fromEntries(
    configurableManagerPermissions.map((permission) => {
      if (template === RoleTemplate.FULL_MANAGER) {
        return [permission, true];
      }

      if (template === RoleTemplate.OPERATIONS_MANAGER) {
        return [permission, permission !== "salon.config"];
      }

      return [permission, false];
    })
  ) as Record<ConfigurableManagerPermission, boolean>;
}

export function hasBusinessPermission(
  role: BusinessRole,
  permission: PermissionKey,
  overrides: readonly PermissionOverride[] = []
) {
  const grant = businessPermissionMatrix[role][permission];

  if (grant === "always") {
    return true;
  }

  if (grant === "never") {
    return false;
  }

  if (role !== BusinessRole.MANAGER) {
    return false;
  }

  return overrides.some((override) => override.permission === permission && override.granted);
}

export function listBusinessPermissions(
  role: BusinessRole,
  overrides: readonly PermissionOverride[] = []
) {
  return permissionKeys.filter((permission) => hasBusinessPermission(role, permission, overrides));
}

export function listBusinessPermissionStates(
  role: BusinessRole,
  overrides: readonly PermissionOverride[] = []
) {
  return Object.fromEntries(
    permissionKeys.map((permission) => [permission, hasBusinessPermission(role, permission, overrides)])
  ) as Record<PermissionKey, boolean>;
}
