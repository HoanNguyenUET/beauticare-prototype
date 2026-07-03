import type { NextRequest } from "next/server";
import { updateStaffPermissions } from "@/src/server/business/staffService";

export const dynamic = "force-dynamic";

type StaffRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(request: NextRequest, context: StaffRouteContext): Promise<Response> {
  const { id } = await context.params;
  return updateStaffPermissions(request, id);
}
