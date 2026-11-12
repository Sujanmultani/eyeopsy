import { NextRequest, NextResponse } from "next/server";
import { handleRazorpayWebhook } from "@/server/services/payments";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");
    const eventIdHeader = req.headers.get("x-razorpay-event-id") || undefined;

    if (!signature) {
      return NextResponse.json(
        { error: "Missing x-razorpay-signature header" },
        { status: 400 }
      );
    }

    const result = await handleRazorpayWebhook(rawBody, signature, eventIdHeader);

    return NextResponse.json(
      { message: result.message },
      { status: result.status }
    );
  } catch (error: unknown) {
    // Log server-side and return a generic message, never err.message
    console.error("[Razorpay Webhook Error]:", error);
    return NextResponse.json(
      { error: "Failed to process Razorpay webhook" },
      { status: 500 }
    );
  }
}
