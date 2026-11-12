import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { initiateOrderPayment } from "@/server/services/payments";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit per merchant user: 10 attempts per minute
    const rateLimitRes = await checkRateLimit(`pay:${session.userId}`, 10, 60);
    if (!rateLimitRes.success) {
      return createRateLimitResponse(rateLimitRes.reset);
    }

    const { id } = await params;

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const paymentDetails = await initiateOrderPayment({
      orderId: id,
      merchantId: merchant._id.toString(),
    });

    return NextResponse.json({
      success: true,
      ...paymentDetails,
    });
  } catch (error: unknown) {
    const err = error as Error;
    const isClientError =
      err.message.includes("expired") ||
      err.message.includes("cannot be paid") ||
      err.message.includes("MIN_QTY_NOT_MET") ||
      err.message.includes("not found");

    return NextResponse.json(
      { error: err.message || "Failed to initiate payment" },
      { status: isClientError ? 422 : 500 }
    );
  }
}
