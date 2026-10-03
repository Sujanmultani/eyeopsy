import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE_NAME, SessionPayload } from "@/server/lib/session-types";

const JWT_SECRET_STRING = process.env.JWT_SECRET || "default_eyeopsy_super_secure_jwt_secret_key_32_chars";
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);

async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Static assets & API bypass
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifyToken(token) : null;

  // 1. Admin Routes Protection (/admin/*)
  if (pathname.startsWith("/admin")) {
    if (!session || session.role !== "admin") {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. Merchant Portal Protection (/merchant/*)
  if (pathname.startsWith("/merchant")) {
    // Public merchant signup page is accessible without auth
    if (pathname === "/merchant/signup") {
      return NextResponse.next();
    }

    // Unauthenticated merchant redirect
    if (!session || session.role !== "merchant") {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Application Status page is accessible to all merchants (submitted, review, rejected, etc.)
    if (pathname === "/merchant/application-status") {
      if (session.merchantStatus === "approved") {
        return NextResponse.redirect(new URL("/merchant", req.url));
      }
      return NextResponse.next();
    }

    // Approved-only merchant pages (/merchant, /merchant/orders, etc.)
    if (session.merchantStatus !== "approved") {
      return NextResponse.redirect(new URL("/merchant/application-status", req.url));
    }
  }

  // Response with Cache-Control no-store on protected paths
  const response = NextResponse.next();
  if (pathname.startsWith("/admin") || pathname.startsWith("/merchant")) {
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/merchant/:path*",
  ],
};
