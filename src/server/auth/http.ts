import { NextResponse } from "next/server";

export type ApiErrorBody = {
  ok: false;
  error: {
    code: string;
    message: string;
  };
};

export function jsonOk<T extends object>(body: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, ...body }, init);
}

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json<ApiErrorBody>(
    {
      ok: false,
      error: {
        code,
        message
      }
    },
    { status }
  );
}

