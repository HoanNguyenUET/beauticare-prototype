"use client";

import {
  BookOpen,
  CalendarDays,
  Search,
  ShoppingBag,
  UserRound,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  isClientRouteActive,
  type ClientMenuIcon,
  type ClientMenuItem
} from "@/src/domain/client/navigation";
import type { ClientShellContext } from "@/src/server/client/context";
import { LogoutButton } from "@/src/ui/auth/AuthForms";

const iconMap: Record<ClientMenuIcon, LucideIcon> = {
  search: Search,
  calendar: CalendarDays,
  shop: ShoppingBag,
  journal: BookOpen,
  account: UserRound
};

function ClientNavLink({
  item,
  pathname,
  variant
}: {
  item: ClientMenuItem;
  pathname: string;
  variant: "top" | "bottom";
}) {
  const Icon = iconMap[item.icon];
  const active = isClientRouteActive(item, pathname);

  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`client-nav-link client-nav-link--${variant} ${
        active ? "client-nav-link--active" : ""
      }`}
      href={item.href}
    >
      <Icon aria-hidden="true" className="client-nav-link__icon" size={20} strokeWidth={2.2} />
      <span>{variant === "bottom" ? item.shortLabel : item.label}</span>
    </Link>
  );
}

export function ClientShell({
  children,
  context
}: {
  children: ReactNode;
  context: ClientShellContext;
}) {
  const pathname = usePathname() ?? "/client";
  const account = context.account;

  return (
    <div className="client-shell">
      <header className="client-topbar">
        <Link className="client-brand" href="/client">
          <span>Beauty Care</span>
          <strong>Khách hàng</strong>
        </Link>

        <nav aria-label="Điều hướng Client App" className="client-top-nav">
          {context.menu.map((item) => (
            <ClientNavLink item={item} key={item.id} pathname={pathname} variant="top" />
          ))}
        </nav>

        <div className="client-user-actions">
          {account ? (
            <>
              <span className="client-user-name">{account.name}</span>
              <LogoutButton fallbackPath="/client/login" />
            </>
          ) : (
            <>
              <Link className="client-auth-link" href="/client/login">
                Đăng nhập
              </Link>
              <Link className="client-auth-link client-auth-link--primary" href="/client/register">
                Tạo tài khoản
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="client-content">{children}</main>

      <nav aria-label="Điều hướng nhanh Client App" className="client-bottom-nav">
        {context.menu.map((item) => (
          <ClientNavLink item={item} key={item.id} pathname={pathname} variant="bottom" />
        ))}
      </nav>
    </div>
  );
}
