import type { NextRequest } from "next/server";
import {
  createMembershipTier,
  listMembershipTiers,
  updateMembershipTier
} from "@/src/server/business/salonConfigService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  return listMembershipTiers(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return createMembershipTier(request);
}

export async function PATCH(request: NextRequest): Promise<Response> {
  return updateMembershipTier(request);
}
