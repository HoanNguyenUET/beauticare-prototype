import type { NextRequest } from "next/server";
import { createStaff, listStaff } from "@/src/server/business/staffService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<Response> {
  return listStaff(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return createStaff(request);
}
