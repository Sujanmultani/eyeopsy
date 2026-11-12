import { NextRequest, NextResponse } from "next/server";
import { verifyOtpSchema } from "@/server/validators/auth";
import { verifyLoginOtpService } from "@/server/services/auth.service";
import { getSessionCookieName } from "@/server/lib/auth";
import { withApiErrors, AppError } from "@/server/lib/errors";

export const POST = withApiErrors(async (req: NextRequest) => {
  const body = await req.json();
  const validated = verifyOtpSchema.parse(body);

  const challengeCookie = req.cookies.get("login_challenge")?.value;
  const challengeToken = challengeCookie || (body as { challengeToken?: string }).challengeToken;

  if (!challengeToken) {
    throw new AppError("Login session expired or invalid. Please sign in again.", 401);
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || undefined;

  const result = await verifyLoginOtpService({
    otp: validated.otp,
    challengeToken,
    callbackUrl: validated.callbackUrl,
    ip,
    userAgent,
  });

  const response = NextResponse.json({
    success: true,
    redirectUrl: result.redirectUrl,
    user: result.user,
  });

  const cookieName = getSessionCookieName();
  const isAdmin = result.user.role === "admin";
  const sessionMaxAge = isAdmin ? 8 * 60 * 60 : 7 * 24 * 60 * 60;

  // Set session cookie
  response.cookies.set({
    name: cookieName,
    value: result.token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionMaxAge,
  });

  // Invalidate and delete login_challenge cookie
  response.cookies.set({
    name: "login_challenge",
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 0,
  });

  return response;
});
