export const clientRouteIds = [
  "discover",
  "appointments",
  "shop",
  "journal",
  "account"
] as const;

export type ClientRouteId = (typeof clientRouteIds)[number];

export type ClientMenuIcon = "search" | "calendar" | "shop" | "journal" | "account";

export type ClientMenuItem = {
  id: ClientRouteId;
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: ClientMenuIcon;
  authRequired: boolean;
};

const clientRoutes: Record<ClientRouteId, ClientMenuItem> = {
  discover: {
    id: "discover",
    href: "/client",
    label: "Khám phá",
    shortLabel: "Tìm",
    description: "Tìm salon và dịch vụ công khai",
    icon: "search",
    authRequired: false
  },
  appointments: {
    id: "appointments",
    href: "/client/appointments",
    label: "Lịch hẹn",
    shortLabel: "Lịch",
    description: "Lịch hẹn của khách hàng",
    icon: "calendar",
    authRequired: true
  },
  shop: {
    id: "shop",
    href: "/client/shop",
    label: "Cửa hàng",
    shortLabel: "Shop",
    description: "Sản phẩm chăm sóc sau dịch vụ",
    icon: "shop",
    authRequired: false
  },
  journal: {
    id: "journal",
    href: "/client/journal",
    label: "Nhật ký",
    shortLabel: "Journal",
    description: "Lịch sử làm đẹp của khách hàng",
    icon: "journal",
    authRequired: true
  },
  account: {
    id: "account",
    href: "/client/account",
    label: "Tài khoản",
    shortLabel: "Tài khoản",
    description: "Hồ sơ khách hàng",
    icon: "account",
    authRequired: true
  }
};

export const clientMenuItems = [
  clientRoutes.discover,
  clientRoutes.appointments,
  clientRoutes.shop,
  clientRoutes.journal,
  clientRoutes.account
] as const;

export function getClientRoute(routeId: ClientRouteId) {
  return clientRoutes[routeId];
}

export function isClientRouteActive(item: ClientMenuItem, pathname: string) {
  if (item.id === "discover") {
    return pathname === "/client" || pathname.startsWith("/client/salons");
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
