import type { NextResponse } from "next/server";
import {
  AUTH_SESSION_COOKIE,
  BUSINESS_TEMP_COOKIE,
  BUSINESS_TEMP_MAX_AGE_SECONDS,
  SESSION_MAX_AGE_SECONDS
} from "./constants";

const secureCookie = process.env.NODE_ENV === "production";

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(AUTH_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS
  });
}

export function setBusinessTempCookie(response: NextResponse, token: string) {
  response.cookies.set(BUSINESS_TEMP_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: BUSINESS_TEMP_MAX_AGE_SECONDS
  });
}

export function clearAuthCookies(response: NextResponse) {
  response.cookies.set(AUTH_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: 0
  });
  response.cookies.set(BUSINESS_TEMP_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: 0
  });
}

