import type { NextRequest } from "next/server";
import { getTipSettings, updateTipSettings } from "@/src/server/business/salonConfigService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  return getTipSettings(request);
}

export async function PATCH(request: NextRequest): Promise<Response> {
  return updateTipSettings(request);
}
