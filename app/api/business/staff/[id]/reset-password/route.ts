import type { NextRequest } from "next/server";
import { resetStaffPassword } from "@/src/server/business/staffService";

export const dynamic = "force-dynamic";

type StaffRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(request: NextRequest, context: StaffRouteContext): Promise<Response> {
  const { id } = await context.params;
  return resetStaffPassword(request, id);
}
