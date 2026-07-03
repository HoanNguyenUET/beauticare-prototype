import type { NextRequest } from "next/server";
import { getTaxSettings, updateTaxSettings } from "@/src/server/business/salonConfigService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  return getTaxSettings(request);
}

export async function PATCH(request: NextRequest): Promise<Response> {
  return updateTaxSettings(request);
}
