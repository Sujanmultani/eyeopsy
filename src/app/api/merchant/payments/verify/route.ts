import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { verifyPaymentSignatureHint } from "@/server/services/payments";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit per merchant user: 10 attempts per minute
    const rateLimitRes = await checkRateLimit(`verify_pay:${session.userId}`, 10, 60);
    if (!rateLimitRes.success) {
      return createRateLimitResponse(rateLimitRes.reset);
    }

    const body = await req.json();
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: "Missing required payment verification fields" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const result = await verifyPaymentSignatureHint({
      orderId,
      merchantId: merchant._id.toString(),
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!result.valid) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Payment verification failed" },
      { status: 500 }
    );
  }
}
