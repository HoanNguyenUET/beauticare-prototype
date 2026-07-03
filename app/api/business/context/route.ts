import { jsonError, jsonOk } from "@/src/server/auth/http";
import { getBusinessShellContextFromCookies } from "@/src/server/business/context";

export async function GET() {
  const context = await getBusinessShellContextFromCookies();

  if (!context) {
    return jsonError(401, "UNAUTHENTICATED", "Vui lòng đăng nhập lại.");
  }

  return jsonOk({
    context: {
      salon: context.salon,
      location: context.location,
      account: context.account,
      permissions: context.permissions,
      menu: context.menu,
      bottomNav: context.bottomNav
    }
  });
}
