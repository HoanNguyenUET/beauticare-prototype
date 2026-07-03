import type { NextRequest } from "next/server";

export function getRequestIp(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    undefined
  );
}

export async function readJsonObject(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
  } catch {
    return {};
  }

  return {};
}

export function stringField(body: Record<string, unknown>, key: string) {
  const value = body[key];

  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

export function optionalStringField(body: Record<string, unknown>, key: string) {
  const value = stringField(body, key);
  return value.length > 0 ? value : undefined;
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

