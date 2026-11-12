import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifySignupOtpService } from "@/server/services/merchant.service";
import {
  checkRateLimit,
  createRateLimitResponse,
  createServiceUnavailableResponse,
} from "@/server/lib/rate-limit";

const bodySchema = z.object({
  email: z.string().trim().email(),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    // 1. IP rate limit: 20 per hour
    const ipLimit = await checkRateLimit(`signup_verify_otp:ip:${ip}`, 20, 3600, {
      isAuthRoute: true,
    });
    if (!ipLimit.success) {
      if (ipLimit.serviceUnavailable) {
        return createServiceUnavailableResponse();
      }
      return createRateLimitResponse(ipLimit.reset);
    }

    const body = await req.json();
    const validated = bodySchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const cleanEmail = validated.data.email.toLowerCase();

    // 2. Email target rate limit: 5 per 10 minutes
    const emailLimit = await checkRateLimit(`signup_verify_otp:email:${cleanEmail}`, 5, 600, {
      isAuthRoute: true,
    });
    if (!emailLimit.success) {
      if (emailLimit.serviceUnavailable) {
        return createServiceUnavailableResponse();
      }
      return createRateLimitResponse(emailLimit.reset);
    }

    const result = await verifySignupOtpService(cleanEmail, validated.data.otp);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    console.error("[verify-otp error]:", err);
    return NextResponse.json(
      { error: err.message || "Failed to verify signup OTP" },
      { status: 400 }
    );
  }
}
