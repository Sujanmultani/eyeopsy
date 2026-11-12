import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import {
  createQuotationRequest,
  reorderFromPreviousOrder,
  listQuotations,
} from "@/server/services/quotations";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || undefined;
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const result = await listQuotations({
      merchantId: merchant._id.toString(),
      status,
      page,
      limit,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to list quotations" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit quotation submissions: 10 per minute per merchant
    const rateLimitRes = await checkRateLimit(`quote_create:${session.userId}`, 10, 60);
    if (!rateLimitRes.success) {
      return createRateLimitResponse(rateLimitRes.reset);
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const { lines, orderId, remarks } = body;

    // Check if reordering from previous order
    if (orderId) {
      const quotation = await reorderFromPreviousOrder({
        merchantId: merchant._id.toString(),
        orderId,
        remarks,
      });
      return NextResponse.json({ success: true, quotation }, { status: 201 });
    }

    // Direct line items
    if (!lines || !Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json(
        { error: "Lines array or previous orderId is required" },
        { status: 400 }
      );
    }

    const quotation = await createQuotationRequest({
      merchantId: merchant._id.toString(),
      lines,
      remarks,
    });

    return NextResponse.json({ success: true, quotation }, { status: 201 });
  } catch (error: unknown) {
    const err = error as Error;
    const isValidationError = err.message.includes("MIN_QTY_NOT_MET") || err.message.includes("not found");
    return NextResponse.json(
      { error: err.message || "Failed to create quotation request" },
      { status: isValidationError ? 422 : 500 }
    );
  }
}
