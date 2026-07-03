import type { NextRequest } from "next/server";
import { me } from "@/src/server/auth/service";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return me(request);
}

