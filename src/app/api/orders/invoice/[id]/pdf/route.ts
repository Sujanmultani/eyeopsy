import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Invoice } from "@/server/models/Invoice";
import { Order } from "@/server/models/Order";
import { Merchant } from "@/server/models/Merchant";
import { generateInvoicePdf } from "@/server/services/pdf";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 });
    }

    await connectToDatabase();
    const invoice = await Invoice.findById(id).lean();
    if (!invoice || !invoice.immutableSnapshot) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const order = invoice.orderId
      ? await Order.findById(invoice.orderId).lean()
      : null;

    const session = await getServerSession();
    const orderNoParam = req.nextUrl.searchParams.get("orderNo")?.trim().toUpperCase();
    const emailParam = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();

    let authorized = false;

    if (session?.role === "admin") {
      authorized = true;
    } else if (session && order) {
      if (
        order.customer?.email &&
        order.customer.email.toLowerCase() === session.email.toLowerCase()
      ) {
        authorized = true;
      } else if (session.role === "merchant" && invoice.merchantId) {
        const merchant = await Merchant.findOne({ userId: session.userId }).lean();
        if (merchant && merchant._id.toString() === invoice.merchantId.toString()) {
          authorized = true;
        }
      }
    }

    if (
      !authorized &&
      order &&
      orderNoParam &&
      emailParam &&
      order.orderNo === orderNoParam &&
      order.customer?.email?.toLowerCase() === emailParam
    ) {
      authorized = true;
    }

    if (!authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const pdfBuffer = await generateInvoicePdf(invoice as never);
    const safeFilename = invoice.invoiceNo.replace(/[/\\?%*:|"<>]/g, "_");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeFilename}.pdf"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to generate invoice PDF" },
      { status: 500 }
    );
  }
}
