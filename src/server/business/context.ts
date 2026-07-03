import {
  filterBusinessBottomNav,
  filterBusinessMenu,
  type BusinessMenuItem
} from "@/src/domain/business/navigation";
import { getBusinessAuthContextFromCookies, type BusinessAuthContext } from "@/src/server/auth/context";
import { prisma } from "@/src/server/db";

export type BusinessShellContext = BusinessAuthContext & {
  location: {
    id: string;
    name: string;
    address: string;
    phone: string | null;
    isPrimary: boolean;
  } | null;
  menu: BusinessMenuItem[];
  bottomNav: BusinessMenuItem[];
};

export async function getBusinessShellContextFromCookies(): Promise<BusinessShellContext | null> {
  const context = await getBusinessAuthContextFromCookies();

  if (!context) {
    return null;
  }

  const location = await prisma.location.findFirst({
    where: { salonId: context.salon.id, isActive: true },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      address: true,
      phone: true,
      isPrimary: true
    }
  });

  const accessContext = {
    role: context.account.role,
    permissions: context.permissions
  };

  return {
    ...context,
    location,
    menu: filterBusinessMenu(accessContext),
    bottomNav: filterBusinessBottomNav(accessContext)
  };
}
