import { BusinessRole } from "@prisma/client";
import type { PermissionKey } from "@/src/domain/identity/permissions";

export const businessRouteIds = [
  "dashboard",
  "staff",
  "services",
  "bookings",
  "customers",
  "payments",
  "reports",
  "products",
  "social",
  "intercom",
  "settings"
] as const;

export type BusinessRouteId = (typeof businessRouteIds)[number];

export type BusinessAccessContext = {
  role: BusinessRole;
  permissions: readonly PermissionKey[];
};

export type BusinessMenuItem = {
  id: BusinessRouteId;
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: BusinessMenuIcon;
  bottomNav: boolean;
  requiredAnyPermissions?: readonly PermissionKey[];
  allowedRoles?: readonly BusinessRole[];
};

export type BusinessMenuIcon =
  | "home"
  | "calendar"
  | "customers"
  | "intercom"
  | "staff"
  | "services"
  | "payments"
  | "reports"
  | "products"
  | "social"
  | "settings";

const businessRoutes: Record<BusinessRouteId, BusinessMenuItem> = {
  dashboard: {
    id: "dashboard",
    href: "/business",
    label: "Trang chủ",
    shortLabel: "Trang chủ",
    description: "Việc cần xử lý hôm nay",
    icon: "home",
    bottomNav: true
  },
  bookings: {
    id: "bookings",
    href: "/business/bookings",
    label: "Lịch hẹn",
    shortLabel: "Lịch",
    description: "Xem lịch, check-in và tạo lịch hẹn",
    icon: "calendar",
    bottomNav: true,
    requiredAnyPermissions: ["schedule.view_all", "schedule.create", "appointment.checkin"]
  },
  customers: {
    id: "customers",
    href: "/business/customers",
    label: "Khách hàng",
    shortLabel: "Khách",
    description: "Tìm khách và xem hồ sơ trong phạm vi salon",
    icon: "customers",
    bottomNav: true,
    allowedRoles: [
      BusinessRole.OWNER,
      BusinessRole.MANAGER,
      BusinessRole.RECEPTIONIST,
      BusinessRole.TECHNICIAN
    ]
  },
  intercom: {
    id: "intercom",
    href: "/business/intercom",
    label: "Bộ đàm",
    shortLabel: "Bộ đàm",
    description: "Liên lạc nhanh giữa nhân viên trong ca",
    icon: "intercom",
    bottomNav: true,
    requiredAnyPermissions: ["intercom.use"]
  },
  staff: {
    id: "staff",
    href: "/business/staff",
    label: "Nhân viên",
    shortLabel: "Nhân viên",
    description: "Quản lý tài khoản, quyền và trạng thái nhân viên",
    icon: "staff",
    bottomNav: false,
    requiredAnyPermissions: ["staff.create", "staff.delete", "staff.reset_password"]
  },
  services: {
    id: "services",
    href: "/business/services",
    label: "Dịch vụ",
    shortLabel: "Dịch vụ",
    description: "Danh mục dịch vụ và giá",
    icon: "services",
    bottomNav: false,
    requiredAnyPermissions: ["service.crud"]
  },
  payments: {
    id: "payments",
    href: "/business/payments",
    label: "Thanh toán",
    shortLabel: "Thu tiền",
    description: "Checkout tiền mặt hoặc chuyển khoản",
    icon: "payments",
    bottomNav: false,
    requiredAnyPermissions: ["payment.checkout"]
  },
  reports: {
    id: "reports",
    href: "/business/reports",
    label: "Báo cáo",
    shortLabel: "Báo cáo",
    description: "Doanh thu và thu nhập",
    icon: "reports",
    bottomNav: false,
    requiredAnyPermissions: ["report.revenue", "report.earnings"]
  },
  products: {
    id: "products",
    href: "/business/products",
    label: "Sản phẩm",
    shortLabel: "Sản phẩm",
    description: "Catalog và tồn kho sản phẩm",
    icon: "products",
    bottomNav: false,
    requiredAnyPermissions: ["product.crud"]
  },
  social: {
    id: "social",
    href: "/business/social",
    label: "Mạng xã hội",
    shortLabel: "MXH",
    description: "Bài đăng và ảnh khách cho phép đăng lại",
    icon: "social",
    bottomNav: false,
    requiredAnyPermissions: ["social.post"]
  },
  settings: {
    id: "settings",
    href: "/business/settings",
    label: "Cài đặt",
    shortLabel: "Cài đặt",
    description: "Thông tin salon và cấu hình vận hành",
    icon: "settings",
    bottomNav: true,
    requiredAnyPermissions: ["salon.config"]
  }
};

export const businessMenuItems = [
  businessRoutes.dashboard,
  businessRoutes.bookings,
  businessRoutes.customers,
  businessRoutes.intercom,
  businessRoutes.staff,
  businessRoutes.services,
  businessRoutes.payments,
  businessRoutes.reports,
  businessRoutes.products,
  businessRoutes.social,
  businessRoutes.settings
] as const;

export const businessRoleLabels: Record<BusinessRole, string> = {
  [BusinessRole.OWNER]: "Chủ salon",
  [BusinessRole.MANAGER]: "Quản lý",
  [BusinessRole.RECEPTIONIST]: "Lễ tân",
  [BusinessRole.TECHNICIAN]: "Thợ",
  [BusinessRole.ACCOUNTANT]: "Kế toán"
};

export function getBusinessRoute(routeId: BusinessRouteId) {
  return businessRoutes[routeId];
}

export function hasAnyPermission(
  context: BusinessAccessContext,
  permissions: readonly PermissionKey[]
) {
  return permissions.some((permission) => context.permissions.includes(permission));
}

export function canAccessBusinessRoute(context: BusinessAccessContext, routeId: BusinessRouteId) {
  const route = businessRoutes[routeId];
  const allowedByRole = !route.allowedRoles || route.allowedRoles.includes(context.role);
  const allowedByPermission =
    !route.requiredAnyPermissions || hasAnyPermission(context, route.requiredAnyPermissions);

  return allowedByRole && allowedByPermission;
}

export function filterBusinessMenu(context: BusinessAccessContext) {
  return businessMenuItems.filter((item) => canAccessBusinessRoute(context, item.id));
}

export function filterBusinessBottomNav(context: BusinessAccessContext) {
  return filterBusinessMenu(context).filter((item) => item.bottomNav);
}
