import { NextRequest, NextResponse } from "next/server";
import { getServerSession, getSessionCookieName, SESSION_COOKIE_NAME } from "@/server/lib/auth";
import { logoutService } from "@/server/services/auth.service";
import { withApiErrors } from "@/server/lib/errors";

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  if (session?.userId) {
    await logoutService(session.userId, ip);
  }

  const response = NextResponse.json({
    success: true,
    message: "Logged out successfully",
  });

  const cookieName = getSessionCookieName();

  // Clear both dynamic host-prefixed cookie and legacy cookie name
  const clearCookieOptions = {
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };

  response.cookies.set({
    name: cookieName,
    ...clearCookieOptions,
  });

  if (cookieName !== SESSION_COOKIE_NAME) {
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      ...clearCookieOptions,
    });
  }

  // Prevent caching so browser Back button does not show sensitive cached state
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
});
