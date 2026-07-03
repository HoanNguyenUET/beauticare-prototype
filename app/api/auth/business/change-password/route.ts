import type { NextRequest } from "next/server";
import { changeBusinessPassword } from "@/src/server/auth/service";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return changeBusinessPassword(request);
}

