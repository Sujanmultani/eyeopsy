import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Order } from "@/server/models/Order";
import { Payment } from "@/server/models/Payment";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { createInvoiceForOrder } from "@/server/services/invoices";
import { sendEmail } from "@/server/lib/email";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors } from "@/server/lib/errors";

export const POST = withApiErrors(async (req: NextRequest) => {
  const body = await req.json();
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return NextResponse.json(
      { error: "Missing required payment verification fields" },
      { status: 400 }
    );
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Razorpay server configuration is missing" },
      { status: 500 }
    );
  }

  // 1. Verify HMAC SHA-256 signature
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
  const expectedSignature = hmac.digest("hex");

  if (expectedSignature !== razorpaySignature) {
    return NextResponse.json(
      { error: "Invalid payment signature. Payment cannot be verified." },
      { status: 400 }
    );
  }

  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Idempotency: if already confirmed/paid, return success
  if (order.paymentStatus === "paid") {
    return NextResponse.json({
      success: true,
      message: "Payment already verified",
      order: {
        id: order._id.toString(),
        orderNo: order.orderNo,
        status: order.status,
        paymentStatus: order.paymentStatus,
      },
    });
  }

  // 2. Mark order as confirmed and paid
  order.paymentStatus = "paid";
  order.status = "confirmed";
  order.paymentMethod = "online";
  order.razorpayOrderId = razorpayOrderId;
  order.statusHistory.push({
    status: "confirmed",
    at: new Date(),
    by: "consumer",
    note: `Online payment verified via Razorpay. Payment ID: ${razorpayPaymentId}`,
  });
  await order.save();

  // 3. Record in Payment Ledger
  try {
    await Payment.create({
      orderId: order._id,
      merchantId: order.merchantId,
      provider: "razorpay",
      type: "charge",
      status: "captured",
      amountPaise: order.grandTotalPaise,
      currency: "INR",
      method: "razorpay",
      razorpayOrderId,
      razorpayPaymentId,
      actorId: order.customer?.email || "consumer",
    });
  } catch (err) {
    console.warn("Failed to create Payment ledger entry for retail order:", err);
  }

  // 3b. Idempotent Inventory Deduction (if StockSummary tracks this SKU)
  try {
    const alreadyDeducted = await StockLedger.findOne({
      refType: "order",
      refId: order._id.toString(),
      type: "sale",
    }).lean();

    if (!alreadyDeducted) {
      for (const line of order.lines) {
        const updatedSummary = await StockSummary.findOneAndUpdate(
          { variantSku: line.variantSku, available: { $gte: line.qty } },
          { $inc: { available: -line.qty } },
          { new: true }
        );
        if (updatedSummary) {
          await StockLedger.create({
            productId: line.productId,
            variantSku: line.variantSku,
            type: "sale",
            qty: -line.qty,
            balanceAfter: updatedSummary.available,
            refType: "order",
            refId: order._id.toString(),
            reason: `Retail/Direct Order ${order.orderNo}`,
            actorId: order.customer?.email || "consumer",
            actorRole: "consumer",
          });
        }
      }
    }
  } catch (err) {
    console.warn("Retail stock deduction skipped/failed:", err);
  }

  // 3c. Auto-Generate GST Tax Invoice Snapshot (best-effort)
  let generatedInvoice: { id: string; invoiceNo: string } | null = null;
  try {
    const inv = await createInvoiceForOrder(order);
    generatedInvoice = {
      id: inv._id.toString(),
      invoiceNo: inv.invoiceNo,
    };
  } catch (err) {
    console.warn("Failed to auto-generate GST invoice for retail order:", err);
  }

  // 4. Audit Log
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  await logAudit({
    actorId: order.customer?.email || "anonymous",
    actorRole: "consumer",
    action: "payment.retail_verified",
    entityType: "Order",
    entityId: order._id.toString(),
    ip,
    after: {
      orderNo: order.orderNo,
      razorpayPaymentId,
      grandTotalPaise: order.grandTotalPaise,
    },
  }).catch(() => {});

  // 5. Send Order Confirmation Email
  const isBulk = order.orderType === "wholesale" || order.source === "website_bulk";
  const lineItem = order.lines[0];

  sendEmail({
    to: order.customer?.email || "",
    subject: `Payment Confirmed: ${order.orderNo} — EYEOPSY LENZGLOW™ (${isBulk ? "Bulk Wholesale" : "Single Buy"})`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #002050; font-size: 24px; margin: 0 0 6px 0;">EYEOPSY OPTICAL</h1>
          <p style="color: #64748b; font-size: 13px; margin: 0;">Care for Your Vision • Official Order Receipt</p>
        </div>
        
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin-bottom: 24px; text-align: center;">
          <h2 style="color: #166534; font-size: 18px; margin: 0 0 4px 0;">
            Payment Received &amp; Order Confirmed!
          </h2>
          <p style="color: #15803d; font-size: 13px; margin: 0;">Order Number: <strong>${order.orderNo}</strong></p>
          <p style="color: #047857; font-size: 12px; margin: 4px 0 0 0;">Transaction ID: <strong>${razorpayPaymentId}</strong></p>
        </div>

        <p style="font-size: 14px; line-height: 1.6;">Dear <strong>${order.customer?.name}</strong>${order.customer?.businessName ? ` (${order.customer.businessName})` : ""},</p>
        <p style="font-size: 14px; line-height: 1.6; color: #475569;">
          Your prepaid payment of <strong>₹${(order.grandTotalPaise / 100).toFixed(2)}</strong> has been verified. Your order has been scheduled for dispatch within 24 hours.
        </p>

        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px;">
          <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
            <th style="padding: 10px; text-align: left;">Item</th>
            <th style="padding: 10px; text-align: center;">Qty</th>
            <th style="padding: 10px; text-align: right;">Total</th>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 12px 10px;">
              <strong>${lineItem?.name || "LENZGLOW™ Spectacle Lens Cleaner"}</strong><br/>
              <span style="color: #64748b; font-size: 12px;">SKU: ${lineItem?.variantSku || ""}</span>
            </td>
            <td style="padding: 12px 10px; text-align: center;">${lineItem?.qty || 1}</td>
            <td style="padding: 12px 10px; text-align: right; font-weight: bold;">₹${(order.grandTotalPaise / 100).toFixed(2)}</td>
          </tr>
          <tr>
            <td colspan="2" style="padding: 8px 10px; text-align: right; color: #64748b;">Shipping:</td>
            <td style="padding: 8px 10px; text-align: right; color: #16a34a; font-weight: bold;">FREE</td>
          </tr>
          <tr style="font-size: 15px; font-weight: bold; border-top: 2px solid #002050;">
            <td colspan="2" style="padding: 12px 10px; text-align: right; color: #002050;">Total Paid:</td>
            <td style="padding: 12px 10px; text-align: right; color: #002050;">₹${(order.grandTotalPaise / 100).toFixed(2)}</td>
          </tr>
        </table>

        <div style="background: #f8fafc; border-radius: 8px; padding: 14px; margin-bottom: 20px; font-size: 12px; line-height: 1.6;">
          <strong style="color: #002050; display: block; margin-bottom: 4px;">Delivery Destination:</strong>
          ${order.customer?.businessName ? `<strong>${order.customer.businessName}</strong><br/>` : ""}
          ${order.shippingAddress?.line1}<br/>
          ${order.shippingAddress?.landmark ? `Landmark: ${order.shippingAddress.landmark}<br/>` : ""}
          ${order.shippingAddress?.city}, ${order.shippingAddress?.state} - ${order.shippingAddress?.pin}<br/>
          Phone: ${order.customer?.phone}
          ${order.customer?.gstin ? `<br/>GSTIN: <strong>${order.customer.gstin}</strong>` : ""}
        </div>

        <div style="font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px;">
          Payment Method: <strong>Prepaid Online (Razorpay)</strong> &bull; Status: <strong style="color: #16a34a;">PAID</strong><br/>
          Direct Support Desk: +91 99099 34786 | <a href="mailto:eyeopsysupport@gmail.com" style="color: #2563eb;">eyeopsysupport@gmail.com</a>
        </div>
      </div>
    `,
  }).catch((err) => console.warn("Failed to dispatch confirmation email:", err));

  return NextResponse.json({
    success: true,
    message: "Payment verified successfully",
    invoice: generatedInvoice,
    order: {
      id: order._id.toString(),
      orderNo: order.orderNo,
      status: order.status,
      paymentStatus: order.paymentStatus,
      grandTotal: order.grandTotalPaise / 100,
    },
  });
});
