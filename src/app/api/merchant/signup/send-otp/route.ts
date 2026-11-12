import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendSignupOtpService } from "@/server/services/merchant.service";
import {
  checkRateLimit,
  createRateLimitResponse,
  createServiceUnavailableResponse,
} from "@/server/lib/rate-limit";

const bodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    // 1. IP Rate limit: 10 per hour (3600s)
    const ipLimit = await checkRateLimit(`signup_send_otp:ip:${ip}`, 10, 3600, {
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
        { error: validated.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const cleanEmail = validated.data.email.toLowerCase();

    // 2. Target Rate limit: 3 per 10 minutes (600s) per email
    const emailLimit = await checkRateLimit(`signup_send_otp:email:${cleanEmail}`, 3, 600, {
      isAuthRoute: true,
    });
    if (!emailLimit.success) {
      if (emailLimit.serviceUnavailable) {
        return createServiceUnavailableResponse();
      }
      return createRateLimitResponse(emailLimit.reset);
    }

    const result = await sendSignupOtpService(cleanEmail);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    console.error("[send-otp error]:", err);

    const isUserFacingError =
      err.message.includes("already exists") ||
      err.message.includes("valid email");

    const friendlyMessage = isUserFacingError
      ? err.message
      : "We couldn't send the code. Please try again in a minute.";

    return NextResponse.json(
      { error: friendlyMessage },
      { status: 400 }
    );
  }
}
