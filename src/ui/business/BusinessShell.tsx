import {
  BarChart3,
  CalendarDays,
  CreditCard,
  Home,
  MapPin,
  Package,
  Radio,
  Scissors,
  Settings,
  Share2,
  UserCog,
  Users,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  businessRoleLabels,
  type BusinessMenuIcon,
  type BusinessMenuItem
} from "@/src/domain/business/navigation";
import { LogoutButton } from "@/src/ui/auth/AuthForms";
import { Badge } from "@/src/ui/components/Badge";
import type { BusinessShellContext } from "@/src/server/business/context";

const iconMap: Record<BusinessMenuIcon, LucideIcon> = {
  home: Home,
  calendar: CalendarDays,
  customers: Users,
  intercom: Radio,
  staff: UserCog,
  services: Scissors,
  payments: CreditCard,
  reports: BarChart3,
  products: Package,
  social: Share2,
  settings: Settings
};

function NavLink({ item, variant }: { item: BusinessMenuItem; variant: "sidebar" | "bottom" }) {
  const Icon = iconMap[item.icon];

  return (
    <Link className={`business-nav-link business-nav-link--${variant}`} href={item.href}>
      <Icon aria-hidden="true" className="business-nav-link__icon" size={20} strokeWidth={2.2} />
      <span>{variant === "bottom" ? item.shortLabel : item.label}</span>
    </Link>
  );
}

export function BusinessShell({
  children,
  context
}: {
  children: ReactNode;
  context: BusinessShellContext;
}) {
  const locationLabel = context.location?.name ?? "Chưa có chi nhánh";

  return (
    <div className="business-shell">
      <aside aria-label="Điều hướng Business App" className="business-sidebar">
        <div className="business-sidebar__brand">
          <p>Beauty Care</p>
          <strong>{context.salon.name}</strong>
          <span>Mã salon {context.salon.code}</span>
        </div>
        <nav className="business-sidebar__nav">
          {context.menu.map((item) => (
            <NavLink item={item} key={item.id} variant="sidebar" />
          ))}
        </nav>
      </aside>

      <div className="business-main">
        <header className="business-topbar">
          <div className="business-topbar__salon">
            <p>{context.salon.name}</p>
            <span>
              <MapPin aria-hidden="true" size={16} />
              {locationLabel}
            </span>
          </div>
          <div className="business-topbar__user">
            <div>
              <strong>{context.account.name}</strong>
              <Badge tone="info">{businessRoleLabels[context.account.role]}</Badge>
            </div>
            <LogoutButton />
          </div>
        </header>

        <main className="business-content">{children}</main>
      </div>

      <nav aria-label="Điều hướng nhanh" className="business-bottom-nav">
        {context.bottomNav.map((item) => (
          <NavLink item={item} key={item.id} variant="bottom" />
        ))}
      </nav>
    </div>
  );
}
