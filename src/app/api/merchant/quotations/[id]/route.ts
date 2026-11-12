import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import {
  getQuotationById,
  merchantAcceptQuotation,
  merchantRejectQuotation,
  merchantReQuote,
} from "@/server/services/quotations";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const quotation = await getQuotationById(id, merchant._id.toString());
    if (!quotation) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    return NextResponse.json({ quotation });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to fetch quotation" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { action, shippingAddress, reason, remarks } = body;

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    if (action === "accept") {
      const order = await merchantAcceptQuotation({
        quotationId: id,
        merchantId: merchant._id.toString(),
        shippingAddress,
      });
      return NextResponse.json({
        success: true,
        orderId: order._id,
        orderNo: order.orderNo,
      });
    }

    if (action === "reject") {
      const quotation = await merchantRejectQuotation({
        quotationId: id,
        merchantId: merchant._id.toString(),
        reason,
      });
      return NextResponse.json({ success: true, quotation });
    }

    if (action === "re_quote") {
      const newQuotation = await merchantReQuote({
        quotationId: id,
        merchantId: merchant._id.toString(),
        remarks,
      });
      return NextResponse.json({ success: true, quotation: newQuotation });
    }

    return NextResponse.json({ error: "Invalid action. Expected 'accept', 'reject', or 're_quote'." }, { status: 400 });
  } catch (error: unknown) {
    const err = error as Error;
    const isClientError = err.message.includes("expired") || err.message.includes("cannot be");
    return NextResponse.json(
      { error: err.message || "Failed to process quotation action" },
      { status: isClientError ? 422 : 500 }
    );
  }
}
