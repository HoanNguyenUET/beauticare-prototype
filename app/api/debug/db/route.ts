import { NextResponse } from "next/server";
import { prisma } from "@/src/server/db";

type DbDebugOk = {
  status: "ok";
  database: "connected";
  provider: "postgresql";
};

type DbDebugError = {
  status: "error";
  database: "disconnected";
  message: string;
  detail?: string;
};

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw<[{ result: number }]>`SELECT 1 AS result`;

    const payload: DbDebugOk = {
      status: "ok",
      database: "connected",
      provider: "postgresql"
    };

    return NextResponse.json(payload);
  } catch (error: unknown) {
    const payload: DbDebugError = {
      status: "error",
      database: "disconnected",
      message: "Không thể kết nối PostgreSQL. Vui lòng kiểm tra Docker và DATABASE_URL.",
      detail:
        process.env.NODE_ENV === "development" && error instanceof Error
          ? error.message
          : undefined
    };

    return NextResponse.json(payload, { status: 503 });
  }
}
