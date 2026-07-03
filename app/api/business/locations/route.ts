import type { NextRequest } from "next/server";
import { createLocation, listLocations } from "@/src/server/business/salonConfigService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  return listLocations(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return createLocation(request);
}
