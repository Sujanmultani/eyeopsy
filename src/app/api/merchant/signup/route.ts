import { NextRequest, NextResponse } from "next/server";
import { merchantSignupSchema } from "@/server/validators/merchant";
import { registerMerchantService } from "@/server/services/merchant.service";
import {
  checkRateLimit,
  createRateLimitResponse,
  createServiceUnavailableResponse,
} from "@/server/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    // 1. IP rate limit: 10 per hour
    const ipLimit = await checkRateLimit(`signup_submit:ip:${ip}`, 10, 3600, {
      isAuthRoute: true,
    });
    if (!ipLimit.success) {
      if (ipLimit.serviceUnavailable) {
        return createServiceUnavailableResponse();
      }
      return createRateLimitResponse(ipLimit.reset);
    }

    const body = await req.json();
    const validated = merchantSignupSchema.safeParse(body);

    if (!validated.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of validated.error.issues) {
        const path = issue.path.map(String).join(".");
        if (path && !fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      }
      return NextResponse.json(
        {
          error: "Validation failed. Please correct the highlighted errors.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    const cleanEmail = validated.data.businessEmail.toLowerCase();

    // 2. Email target rate limit: 3 per hour
    const emailLimit = await checkRateLimit(`signup_submit:email:${cleanEmail}`, 3, 3600, {
      isAuthRoute: true,
    });
    if (!emailLimit.success) {
      if (emailLimit.serviceUnavailable) {
        return createServiceUnavailableResponse();
      }
      return createRateLimitResponse(emailLimit.reset);
    }

    const result = await registerMerchantService(validated.data, ip);

    return NextResponse.json({
      success: true,
      message: "Merchant application submitted successfully",
      ...result,
    });
  } catch (error: unknown) {
    const err = error as Error & { statusCode?: number };
    console.error("[signup route error]:", err);

    const isEmailVerificationError =
      err.statusCode === 403 || /verify your email first/i.test(err.message);

    const statusCode = isEmailVerificationError ? 403 : 400;

    const isUserFacing =
      isEmailVerificationError ||
      err.message.includes("registered") ||
      err.message.includes("exists") ||
      err.message.includes("GSTIN") ||
      err.message.includes("PAN");

    const friendlyError =
      isUserFacing || process.env.NODE_ENV !== "production"
        ? err.message
        : "Registration could not be completed. Please check your information and try again.";

    return NextResponse.json(
      { error: friendlyError },
      { status: statusCode }
    );
  }
}
