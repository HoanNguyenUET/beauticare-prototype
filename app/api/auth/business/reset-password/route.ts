import type { NextRequest } from "next/server";
import { redeemBusinessResetPassword } from "@/src/server/business/staffService";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest): Promise<Response> {
  return redeemBusinessResetPassword(request);
}
