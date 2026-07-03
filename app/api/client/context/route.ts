import type { NextRequest } from "next/server";
import { jsonOk } from "@/src/server/auth/http";
import { getClientShellContextFromRequest } from "@/src/server/client/context";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const context = await getClientShellContextFromRequest(request);

  return jsonOk({ context });
}
