import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendSignupOtpService } from "@/server/services/merchant.service";

const bodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = bodySchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const result = await sendSignupOtpService(validated.data.email);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to send signup OTP" },
      { status: 400 }
    );
  }
}
