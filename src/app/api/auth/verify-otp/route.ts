import { NextRequest, NextResponse } from "next/server";
import { verifyOtpSchema } from "@/server/validators/auth";
import { verifyLoginOtpService } from "@/server/services/auth.service";
import { SESSION_COOKIE_NAME } from "@/server/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = verifyOtpSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid OTP format" },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1";

    const result = await verifyLoginOtpService({
      identifier: validated.data.identifier,
      otp: validated.data.otp,
      ip,
    });

    const response = NextResponse.json({
      success: true,
      redirectUrl: result.redirectUrl,
      user: result.user,
    });

    // Set HTTP-only, secure, sameSite=lax cookie
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: result.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to verify OTP" },
      { status: 400 }
    );
  }
}
