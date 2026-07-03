import { NextResponse, type NextRequest } from "next/server";
import { AUTH_SESSION_COOKIE, BUSINESS_TEMP_COOKIE } from "@/src/server/auth/constants";
import { verifyAuthJwt } from "@/src/server/auth/jwt";

const businessPublicPaths = new Set([
  "/business/login",
  "/business/register"
]);

async function hasSessionForPortal(request: NextRequest, portal: "business" | "client") {
  const token = request.cookies.get(AUTH_SESSION_COOKIE)?.value;
  const claims = token ? await verifyAuthJwt(token) : null;
  return claims?.purpose === "session" && claims.portal === portal;
}

async function hasBusinessTempSession(request: NextRequest) {
  const token = request.cookies.get(BUSINESS_TEMP_COOKIE)?.value;
  const claims = token ? await verifyAuthJwt(token) : null;
  return claims?.purpose === "business_password_change" && claims.portal === "business";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (businessPublicPaths.has(pathname)) {
    return NextResponse.next();
  }

  if (pathname === "/business/change-password") {
    if ((await hasBusinessTempSession(request)) || (await hasSessionForPortal(request, "business"))) {
      return NextResponse.next();
    }

    return NextResponse.redirect(new URL("/business/login", request.url));
  }

  if (pathname === "/business" || pathname.startsWith("/business/")) {
    if (await hasSessionForPortal(request, "business")) {
      return NextResponse.next();
    }

    return NextResponse.redirect(new URL("/business/login", request.url));
  }

  if (pathname === "/client/account" || pathname.startsWith("/client/account/")) {
    if (await hasSessionForPortal(request, "client")) {
      return NextResponse.next();
    }

    return NextResponse.redirect(new URL("/client/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/business/:path*", "/client/account/:path*"]
};
