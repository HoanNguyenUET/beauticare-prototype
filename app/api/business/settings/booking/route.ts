import type { NextRequest } from "next/server";
import {
  getBookingSettings,
  updateBookingSettings
} from "@/src/server/business/salonConfigService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  return getBookingSettings(request);
}

export async function PATCH(request: NextRequest): Promise<Response> {
  return updateBookingSettings(request);
}
