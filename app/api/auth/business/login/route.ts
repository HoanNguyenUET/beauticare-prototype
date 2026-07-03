import type { NextRequest } from "next/server";
import { loginBusiness } from "@/src/server/auth/service";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  return loginBusiness(request);
}

