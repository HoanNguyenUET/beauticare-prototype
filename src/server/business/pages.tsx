import { redirect } from "next/navigation";
import {
  canAccessBusinessRoute,
  type BusinessRouteId
} from "@/src/domain/business/navigation";
import {
  AccessDeniedPage,
  BusinessDashboardPage,
  BusinessFeaturePage
} from "@/src/ui/business/BusinessFeaturePage";
import { getBusinessShellContextFromCookies } from "./context";

export async function renderBusinessRoutePage(routeId: BusinessRouteId) {
  const context = await getBusinessShellContextFromCookies();

  if (!context) {
    redirect("/business/login");
  }

  if (
    !canAccessBusinessRoute(
      {
        role: context.account.role,
        permissions: context.permissions
      },
      routeId
    )
  ) {
    return <AccessDeniedPage routeId={routeId} />;
  }

  if (routeId === "dashboard") {
    return <BusinessDashboardPage context={context} />;
  }

  return <BusinessFeaturePage context={context} routeId={routeId} />;
}
