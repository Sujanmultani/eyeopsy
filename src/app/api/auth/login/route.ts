import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/server/validators/auth";
import { initiateLoginService } from "@/server/services/auth.service";
import { withApiErrors } from "@/server/lib/errors";

export const POST = withApiErrors(async (req: NextRequest) => {
  const body = await req.json();
  const validated = loginSchema.parse(body);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || undefined;

  const result = await initiateLoginService({
    identifier: validated.identifier,
    password: validated.password,
    ip,
    userAgent,
  });

  const response = NextResponse.json({
    success: true,
    email: result.email,
    maskedEmail: result.maskedEmail,
    devOtp: result.devOtp,
    message: result.message,
  });

  // Bind challenge via signed httpOnly cookie scoped exclusively to /api/auth
  response.cookies.set({
    name: "login_challenge",
    value: result.challengeToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 10 * 60, // 10 minutes
  });

  return response;
});
