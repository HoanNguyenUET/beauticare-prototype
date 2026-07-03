import { NextResponse } from "next/server";
import { createHealthPayload } from "@/src/server/health";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(createHealthPayload());
}
