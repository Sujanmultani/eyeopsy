import { NextRequest, NextResponse } from "next/server";
import { merchantSignupSchema } from "@/server/validators/merchant";
import { registerMerchantService } from "@/server/services/merchant.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = merchantSignupSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validated.error.issues.map((e) => ({
            field: e.path.map(String).join("."),
            message: e.message,
          })),
        },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1";

    const result = await registerMerchantService(validated.data, ip);

    return NextResponse.json({
      success: true,
      message: "Merchant application submitted successfully",
      ...result,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to submit merchant application" },
      { status: 400 }
    );
  }
}
