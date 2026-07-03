import type { NextRequest } from "next/server";
import { getStaff, updateStaff } from "@/src/server/business/staffService";

export const dynamic = "force-dynamic";

type StaffRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: NextRequest, context: StaffRouteContext): Promise<Response> {
  const { id } = await context.params;
  return getStaff(request, id);
}

export async function PATCH(request: NextRequest, context: StaffRouteContext): Promise<Response> {
  const { id } = await context.params;
  return updateStaff(request, id);
}
