import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifySignupOtpService } from "@/server/services/merchant.service";

const bodySchema = z.object({
  email: z.string().trim().email(),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = bodySchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const result = await verifySignupOtpService(validated.data.email, validated.data.otp);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to verify signup OTP" },
      { status: 400 }
    );
  }
}
