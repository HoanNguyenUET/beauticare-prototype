import type { NextRequest } from "next/server";
import { updateLocation } from "@/src/server/business/salonConfigService";

export const dynamic = "force-dynamic";

type LocationRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: NextRequest, context: LocationRouteContext): Promise<Response> {
  const { id } = await context.params;
  return updateLocation(request, id);
}
