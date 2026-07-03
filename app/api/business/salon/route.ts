import type { NextRequest } from "next/server";
import { getSalonProfile, updateSalonProfile } from "@/src/server/business/salonConfigService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  return getSalonProfile(request);
}

export async function PATCH(request: NextRequest): Promise<Response> {
  return updateSalonProfile(request);
}
