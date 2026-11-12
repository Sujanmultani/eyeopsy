import mongoose from "mongoose";
import crypto from "crypto";
import Razorpay from "razorpay";
import { connectToDatabase } from "@/server/lib/db";
import { Order, IOrder } from "@/server/models/Order";
import { Merchant } from "@/server/models/Merchant";
import { User } from "@/server/models/User";
import { Payment, IPayment } from "@/server/models/Payment";
import { WebhookEvent } from "@/server/models/WebhookEvent";
import { validateOrderQuantity } from "@/server/services/orderRules";
import { createInvoiceForOrder, createCreditNoteForOrder } from "@/server/services/invoices";
import { releaseStock } from "@/server/services/inventory";
import { logAudit } from "@/server/lib/audit";
import { sendEmail } from "@/server/lib/email";
import { formatPaise } from "@/server/lib/indianCurrency";

/**
 * Returns an instance of Razorpay SDK.
 */
export function getRazorpayClient(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) not configured.");
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

/**
 * Initiates Razorpay payment for an order.
 * - Enforces tenant ownership
 * - Order must be pending_payment and not expired
 * - Re-validates order quantity / reservation validity
 * - Reads grandTotalPaise strictly from DB (ignores any client amount)
 * - Creates Razorpay Order if not already created, otherwise reuses it
 * - Saves Payment row with status "created"
 */
export async function initiateOrderPayment(params: {
  orderId: string;
  merchantId: string;
}): Promise<{
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}> {
  await connectToDatabase();

  const { orderId, merchantId } = params;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  const order = await Order.findOne({
    _id: new mongoose.Types.ObjectId(orderId),
    merchantId: new mongoose.Types.ObjectId(merchantId),
  });

  if (!order) {
    throw new Error("Order not found or unauthorized");
  }

  if (order.status !== "pending_payment") {
    throw new Error(`Order cannot be paid in current status '${order.status}'`);
  }

  if (order.reservationExpiresAt && order.reservationExpiresAt < new Date()) {
    throw new Error("Stock reservation for this order has expired. Please re-order.");
  }

  // Re-verify minimum order quantity rules
  if (order.merchantId) {
    await validateOrderQuantity(
      order.merchantId,
      order.lines.map((l) => ({ productId: l.productId, quantity: l.qty })),
      undefined,
      { isTrialOrder: order.isTrial }
    );
  }

  // If Razorpay order already exists on order document, reuse it
  if (order.razorpayOrderId) {
    return {
      razorpayOrderId: order.razorpayOrderId,
      amountPaise: order.grandTotalPaise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
    };
  }

  const razorpay = getRazorpayClient();
  const options = {
    amount: order.grandTotalPaise, // in paise strictly from DB
    currency: "INR",
    receipt: order.orderNo,
    notes: {
      orderId: order._id.toString(),
      orderNo: order.orderNo,
      merchantId: order.merchantId ? order.merchantId.toString() : merchantId,
    },
  };

  const razorpayOrder = await razorpay.orders.create(options);

  order.razorpayOrderId = razorpayOrder.id;
  await order.save();

  // Create append-only Payment row in 'created' status
  await Payment.create({
    orderId: order._id,
    merchantId: order.merchantId || new mongoose.Types.ObjectId(merchantId),
    provider: "razorpay",
    razorpayOrderId: razorpayOrder.id,
    amountPaise: order.grandTotalPaise,
    currency: "INR",
    type: "charge",
    status: "created",
  });

  return {
    razorpayOrderId: razorpayOrder.id,
    amountPaise: order.grandTotalPaise,
    currency: "INR",
    keyId: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
  };
}

/**
 * Verifies Razorpay HMAC signature on client completion.
 * Sets paymentStatus = 'payment_pending' as a UI hint ONLY.
 * NEVER confirms an order here. Order confirmation is strictly performed
 * by the server-side webhook inside a transactional boundary.
 */
export async function verifyPaymentSignatureHint(params: {
  orderId: string;
  merchantId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ valid: boolean; message: string }> {
  await connectToDatabase();

  const { orderId, merchantId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = params;

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    throw new Error("Razorpay secret not configured");
  }

  const expectedData = `${razorpayOrderId}|${razorpayPaymentId}`;
  const generatedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(expectedData)
    .digest("hex");

  const isMatch =
    generatedSignature.length === razorpaySignature.length &&
    crypto.timingSafeEqual(
      Buffer.from(generatedSignature, "utf-8"),
      Buffer.from(razorpaySignature, "utf-8")
    );

  if (!isMatch) {
    return { valid: false, message: "Invalid payment signature" };
  }

  // Update order paymentStatus to payment_pending as UI hint ONLY
  await Order.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(orderId),
      merchantId: new mongoose.Types.ObjectId(merchantId),
      status: "pending_payment",
    },
    {
      $set: { paymentStatus: "payment_pending" },
    }
  );

  return { valid: true, message: "Payment verification received. Awaiting webhook confirmation." };
}

/**
 * Verifies Razorpay Webhook Signature using HMAC SHA-256 and timingSafeEqual.
 */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;

  const generatedSignature = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (generatedSignature.length !== signature.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(generatedSignature, "utf-8"),
    Buffer.from(signature, "utf-8")
  );
}

/**
 * Main Webhook Handler:
 * - Reads raw body and verifies X-Razorpay-Signature
 * - Idempotency through WebhookEvent unique eventId (duplicate = 200 no-op)
 * - Inserts WebhookEvent INSIDE the same Mongo transaction as the state change
 * - Handles payment.captured, payment.failed, refund.processed
 * - On captured: executes ONE Mongo transaction for state changes, payment row,
 *   completedOrderCount increment, trialUsed flag, and Invoice snapshot.
 * - Handles late payments and amount mismatches safely.
 */
export async function handleRazorpayWebhook(
  rawBody: string,
  signature: string,
  eventIdHeader?: string
): Promise<{ status: number; message: string }> {
  await connectToDatabase();

  // 1. Verify Signature
  if (!verifyWebhookSignature(rawBody, signature)) {
    return { status: 400, message: "Invalid webhook signature" };
  }

  const payload = JSON.parse(rawBody);
  const eventType = payload.event;
  const eventId = eventIdHeader || payload.event_id || payload.id;

  if (!eventId) {
    return { status: 400, message: "Missing webhook event ID" };
  }

  // 2. Pre-check idempotency outside transaction to quickly short-circuit already processed events
  const existingEvent = await WebhookEvent.findOne({ eventId });
  if (existingEvent) {
    return { status: 200, message: "Webhook event already processed" };
  }

  // 3. Dispatch Event Handlers (Transaction with WebhookEvent insertion is handled inside)
  if (eventType === "payment.captured") {
    return await handlePaymentCaptured(payload.payload.payment.entity, eventId, rawBody, eventType);
  } else if (eventType === "payment.failed") {
    await handlePaymentFailed(payload.payload.payment.entity, eventId, rawBody, eventType);
  } else if (eventType === "refund.processed") {
    await handleRefundProcessed(payload.payload.refund.entity, eventId, rawBody, eventType);
  }

  return { status: 200, message: "Webhook processed successfully" };
}

/**
 * Handles payment.captured inside ONE Mongo Transaction with WebhookEvent insertion.
 */
export async function handlePaymentCaptured(
  entity: {
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    method?: string;
    notes?: Record<string, string>;
    created_at?: number;
  },
  eventId: string,
  rawBody?: string,
  eventType: string = "payment.captured"
): Promise<{ status: number; message: string }> {
  const session = await mongoose.startSession();
  session.startTransaction();

  let emailToSend: {
    to: string;
    orderNo: string;
    amountPaise: number;
    invoiceNo: string;
  } | null = null;

  try {
    // A. Idempotency Check inside Transaction
    const existingInTx = await WebhookEvent.findOne({ eventId }).session(session);
    if (existingInTx) {
      await session.commitTransaction();
      return { status: 200, message: "Webhook event already processed" };
    }

    const payloadHash = rawBody
      ? crypto.createHash("sha256").update(rawBody).digest("hex")
      : crypto.createHash("sha256").update(eventId).digest("hex");

    // Insert WebhookEvent INSIDE the same Mongo transaction as state change
    try {
      await WebhookEvent.create(
        [
          {
            eventId,
            type: eventType,
            payloadHash,
          },
        ],
        { session }
      );
    } catch (err: unknown) {
      if ((err as { code?: number }).code === 11000) {
        await session.abortTransaction();
        return { status: 200, message: "Duplicate webhook event ignored" };
      }
      throw err;
    }

    // Locate order by razorpayOrderId or notes.orderId
    let order: IOrder | null = null;
    if (entity.order_id) {
      order = await Order.findOne({ razorpayOrderId: entity.order_id }).session(session);
    }
    if (!order && entity.notes?.orderId) {
      order = await Order.findById(entity.notes.orderId).session(session);
    }

    if (!order) {
      console.warn(`[Webhook]: Order not found for Razorpay order ${entity.order_id}`);
      await session.commitTransaction();
      return { status: 200, message: "Order not found" };
    }

    // Second Guard: If order.paymentStatus is already "paid", return without side effects
    if (order.paymentStatus === "paid") {
      await session.commitTransaction();
      return { status: 200, message: "Order is already paid" };
    }

    // Second Guard: unique partial index on Payment.razorpayPaymentId for captured charges
    const existingCapturedPayment = await Payment.findOne({
      razorpayPaymentId: entity.id,
      type: "charge",
      status: "captured",
    }).session(session);

    if (existingCapturedPayment) {
      await session.commitTransaction();
      return { status: 200, message: "Payment already captured" };
    }

    // B. Late-payment rule:
    // Compare Razorpay payment entity.created_at with order.reservationExpiresAt.
    // If order.status is still pending_payment and stock is still reserved, CONFIRM the order even if the webhook arrives after expiry.
    // Only mark needsRefund when the order is already cancelled or stock was released.
    if (order.status === "cancelled") {
      await Payment.create(
        [
          {
            orderId: order._id,
            merchantId: order.merchantId,
            provider: "razorpay",
            razorpayOrderId: entity.order_id,
            razorpayPaymentId: entity.id,
            amountPaise: entity.amount,
            currency: entity.currency || "INR",
            type: "charge",
            status: "captured",
            method: entity.method,
            eventId,
          },
        ],
        { session }
      );

      order.paymentFlags = {
        ...(order.paymentFlags || { amountMismatch: false }),
        needsRefund: true,
      };
      order.statusHistory.push({
        status: "cancelled",
        at: new Date(),
        by: "razorpay_webhook",
        note: `Late payment of ${formatPaise(entity.amount)} captured for cancelled order. Marked for refund.`,
      });
      await order.save({ session });

      await logAudit(
        {
          actorId: "razorpay_webhook",
          actorRole: "system",
          action: "ORDER_LATE_PAYMENT",
          entityType: "Order",
          entityId: order._id.toString(),
          after: { needsRefund: true, amountPaise: entity.amount },
          reason: "Payment received for cancelled order. Flagged for refund.",
        },
        session
      );

      await session.commitTransaction();
      return { status: 200, message: "Payment marked for refund (order was cancelled)" };
    }

    // C. Check Amount or Currency Mismatch
    if (entity.amount !== order.grandTotalPaise || (entity.currency && entity.currency !== "INR")) {
      await Payment.create(
        [
          {
            orderId: order._id,
            merchantId: order.merchantId,
            provider: "razorpay",
            razorpayOrderId: entity.order_id,
            razorpayPaymentId: entity.id,
            amountPaise: entity.amount,
            currency: entity.currency || "INR",
            type: "charge",
            status: "captured",
            method: entity.method,
            eventId,
          },
        ],
        { session }
      );

      order.status = "on_hold";
      order.paymentFlags = {
        ...(order.paymentFlags || { needsRefund: false }),
        amountMismatch: true,
      };
      order.statusHistory.push({
        status: "on_hold",
        at: new Date(),
        by: "razorpay_webhook",
        note: `Payment amount mismatch: expected ${formatPaise(order.grandTotalPaise)}, received ${formatPaise(entity.amount)}. Order put on hold.`,
      });
      await order.save({ session });

      await logAudit(
        {
          actorId: "razorpay_webhook",
          actorRole: "system",
          action: "ORDER_PAYMENT_MISMATCH",
          entityType: "Order",
          entityId: order._id.toString(),
          after: { amountMismatch: true, expected: order.grandTotalPaise, received: entity.amount },
          reason: "Amount mismatch detected on webhook capture. Order put on hold.",
        },
        session
      );

      await session.commitTransaction();
      return { status: 200, message: "Order put on hold due to amount mismatch" };
    }

    // D. Normal Successful Payment Confirmation
    // (If order.status is still pending_payment and stock is still reserved, CONFIRM the order even if the webhook arrives after expiry)
    order.paymentStatus = "paid";
    order.status = "confirmed";
    order.statusHistory.push({
      status: "confirmed",
      at: new Date(),
      by: "razorpay_webhook",
      note: `Payment of ${formatPaise(entity.amount)} captured successfully. Order confirmed.`,
    });
    await order.save({ session });

    // Append Payment Captured Row
    await Payment.create(
      [
        {
          orderId: order._id,
          merchantId: order.merchantId,
          provider: "razorpay",
          razorpayOrderId: entity.order_id,
          razorpayPaymentId: entity.id,
          amountPaise: entity.amount,
          currency: entity.currency || "INR",
          type: "charge",
          status: "captured",
          method: entity.method,
          eventId,
        },
      ],
      { session }
    );

    // Increment merchant completedOrderCount
    await Merchant.findByIdAndUpdate(
      order.merchantId,
      { $inc: { completedOrderCount: 1 } },
      { session }
    );

    // If order was a trial, set merchant trialUsed = true
    if (order.isTrial) {
      await Merchant.findByIdAndUpdate(
        order.merchantId,
        { $set: { trialUsed: true } },
        { session }
      );
    }

    // Create Invoice Snapshot
    const invoice = await createInvoiceForOrder(order, session);

    // Log Audit with session
    await logAudit(
      {
        actorId: "razorpay_webhook",
        actorRole: "system",
        action: "PAYMENT_CAPTURED",
        entityType: "Order",
        entityId: order._id.toString(),
        after: {
          paymentStatus: "paid",
          status: "confirmed",
          invoiceNo: invoice.invoiceNo,
          amountPaise: entity.amount,
        },
        reason: "Razorpay payment captured successfully",
      },
      session
    );

    // Fetch merchant user email for notification after commit
    const merchant = await Merchant.findById(order.merchantId).session(session);
    if (merchant) {
      const user = await User.findById(merchant.userId).session(session);
      if (user?.email) {
        emailToSend = {
          to: user.email,
          orderNo: order.orderNo,
          amountPaise: order.grandTotalPaise,
          invoiceNo: invoice.invoiceNo,
        };
      }
    }

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }

  // After transaction commit: Send order confirmation email
  if (emailToSend) {
    try {
      await sendEmail({
        to: emailToSend.to,
        subject: `Order Confirmed: ${emailToSend.orderNo} | EYEOPSY`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #1E293B;">
            <h2 style="color: #002050;">Your Order is Confirmed!</h2>
            <p>Thank you for your order with EYEOPSY.</p>
            <p><strong>Order Number:</strong> ${emailToSend.orderNo}</p>
            <p><strong>Invoice Number:</strong> ${emailToSend.invoiceNo}</p>
            <p><strong>Amount Paid:</strong> ${formatPaise(emailToSend.amountPaise)}</p>
            <p>We are currently processing your order. You can track its status and download your invoice from your Merchant Portal.</p>
          </div>
        `,
      });
    } catch (e) {
      console.error("[Email Error]: Failed to send order confirmation email", e);
    }
  }

  return { status: 200, message: "Webhook processed successfully" };
}

/**
 * Handles payment.failed:
 * - Appends Payment failed row
 * - Order remains pending_payment so merchant can retry
 */
async function handlePaymentFailed(
  entity: {
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    error_description?: string;
    method?: string;
  },
  eventId: string,
  rawBody?: string,
  eventType: string = "payment.failed"
) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const existingInTx = await WebhookEvent.findOne({ eventId }).session(session);
    if (existingInTx) {
      await session.commitTransaction();
      return;
    }

    const payloadHash = rawBody
      ? crypto.createHash("sha256").update(rawBody).digest("hex")
      : crypto.createHash("sha256").update(eventId).digest("hex");

    try {
      await WebhookEvent.create([{ eventId, type: eventType, payloadHash }], { session });
    } catch (err: unknown) {
      if ((err as { code?: number }).code === 11000) {
        await session.abortTransaction();
        return;
      }
      throw err;
    }

    const order = await Order.findOne({ razorpayOrderId: entity.order_id }).session(session);
    if (!order) {
      await session.commitTransaction();
      return;
    }

    await Payment.create(
      [
        {
          orderId: order._id,
          merchantId: order.merchantId,
          provider: "razorpay",
          razorpayOrderId: entity.order_id,
          razorpayPaymentId: entity.id,
          amountPaise: entity.amount,
          currency: entity.currency || "INR",
          type: "charge",
          status: "failed",
          failureReason: entity.error_description || "Payment failed",
          method: entity.method,
          eventId,
        },
      ],
      { session }
    );

    order.statusHistory.push({
      status: order.status,
      at: new Date(),
      by: "razorpay_webhook",
      note: `Payment failed: ${entity.error_description || "Transaction failed"}. Merchant can retry.`,
    });

    await order.save({ session });
    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Handles refund.processed webhook event.
 */
async function handleRefundProcessed(
  entity: {
    id: string;
    payment_id: string;
    amount: number;
    notes?: Record<string, string>;
  },
  eventId: string,
  rawBody?: string,
  eventType: string = "refund.processed"
) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const existingInTx = await WebhookEvent.findOne({ eventId }).session(session);
    if (existingInTx) {
      await session.commitTransaction();
      return;
    }

    const payloadHash = rawBody
      ? crypto.createHash("sha256").update(rawBody).digest("hex")
      : crypto.createHash("sha256").update(eventId).digest("hex");

    try {
      await WebhookEvent.create([{ eventId, type: eventType, payloadHash }], { session });
    } catch (err: unknown) {
      if ((err as { code?: number }).code === 11000) {
        await session.abortTransaction();
        return;
      }
      throw err;
    }

    const origPayment = await Payment.findOne({ razorpayPaymentId: entity.payment_id }).session(session);
    if (!origPayment) {
      await session.commitTransaction();
      return;
    }

    await Payment.create(
      [
        {
          orderId: origPayment.orderId,
          merchantId: origPayment.merchantId,
          provider: "razorpay",
          razorpayPaymentId: entity.id,
          amountPaise: entity.amount,
          currency: "INR",
          type: "refund",
          status: "refunded",
          eventId,
        },
      ],
      { session }
    );

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Reconciles pending_payment orders older than 3 minutes with Razorpay.
 * Fetches payments from Razorpay and processes captured ones through the same idempotent capture service.
 * Designed to run before expireUnpaidOrders so a paid order is never cancelled.
 */
export async function reconcilePendingPayments(): Promise<{
  reconciledCount: number;
  orderIds: string[];
}> {
  await connectToDatabase();
  const threeMinutesAgo = new Date(Date.now() - 3 * 60 * 1000);

  // Find pending_payment orders with a razorpayOrderId created older than 3 minutes ago
  const pendingOrders = await Order.find({
    status: "pending_payment",
    razorpayOrderId: { $exists: true, $ne: "" },
    createdAt: { $lt: threeMinutesAgo },
  });

  const reconciledIds: string[] = [];

  for (const order of pendingOrders) {
    try {
      const razorpay = getRazorpayClient();
      const paymentsResponse = await razorpay.orders.fetchPayments(order.razorpayOrderId!);
      const items = (paymentsResponse as { items?: Array<{
        id: string;
        order_id: string;
        amount: number;
        currency: string;
        method?: string;
        created_at?: number;
        status: string;
        notes?: Record<string, string>;
      }> }).items || [];

      const capturedPayment = items.find((p) => p.status === "captured");
      if (capturedPayment) {
        const eventId = `reconcile_${capturedPayment.id}`;
        const rawPayload = JSON.stringify({
          event: "payment.captured",
          id: eventId,
          payload: { payment: { entity: capturedPayment } },
        });

        await handlePaymentCaptured(
          {
            id: capturedPayment.id,
            order_id: capturedPayment.order_id,
            amount: capturedPayment.amount,
            currency: capturedPayment.currency || "INR",
            method: capturedPayment.method,
            created_at: capturedPayment.created_at,
            notes: capturedPayment.notes,
          },
          eventId,
          rawPayload,
          "payment.captured"
        );
        reconciledIds.push(order._id.toString());
      }
    } catch (err) {
      console.error(`[Reconcile Error] Failed to reconcile order ${order.orderNo}:`, err);
    }
  }

  return {
    reconciledCount: reconciledIds.length,
    orderIds: reconciledIds,
  };
}

/**
 * Admin: Refund an order.
 * - Calls Razorpay refund API
 * - Appends refund Payment row
 * - Sets paymentStatus to 'refunded' or 'partially_refunded'
 * - Creates credit note Invoice
 * - Reverses completedOrderCount ONLY IF full refund of the merchant's first paid order
 * - Releases reserved stock if order not shipped yet
 * - Writes immutable audit log
 * - Sends email
 */
export async function processOrderRefund(params: {
  orderId: string;
  amountPaise: number;
  reason: string;
  adminId: string;
  ip?: string;
}): Promise<{ success: boolean; creditNoteNo: string }> {
  await connectToDatabase();

  const { orderId, amountPaise, reason, adminId, ip } = params;

  if (amountPaise <= 0) {
    throw new Error("Refund amount must be greater than zero");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error("Order not found");
  }

  if (order.paymentStatus !== "paid" && order.paymentStatus !== "partially_refunded") {
    throw new Error(`Cannot refund order with payment status '${order.paymentStatus}'`);
  }

  // Find captured charge payment for this order
  const capturedPayment = await Payment.findOne({
    orderId: order._id,
    type: "charge",
    status: "captured",
  });

  if (!capturedPayment || !capturedPayment.razorpayPaymentId) {
    throw new Error("Captured payment record not found for this order");
  }

  // Calculate previously refunded amount
  const previousRefunds = await Payment.find({
    orderId: order._id,
    type: "refund",
    status: "refunded",
  });
  const totalPreviouslyRefunded = previousRefunds.reduce((sum, r) => sum + r.amountPaise, 0);

  if (totalPreviouslyRefunded + amountPaise > order.grandTotalPaise) {
    throw new Error(
      `Refund exceeds order grand total. Already refunded: ${formatPaise(totalPreviouslyRefunded)}, requested: ${formatPaise(amountPaise)}, total: ${formatPaise(order.grandTotalPaise)}`
    );
  }

  // Call Razorpay Refund API
  let rzpRefundId = `rfnd_${Date.now()}`;
  try {
    const razorpay = getRazorpayClient();
    const rzpRefund = await razorpay.payments.refund(capturedPayment.razorpayPaymentId, {
      amount: amountPaise,
      notes: { reason, orderId: order._id.toString() },
    });
    rzpRefundId = rzpRefund.id;
  } catch (err: unknown) {
    console.error("[Razorpay Refund API error]:", err);
    throw new Error(`Razorpay refund failed: ${(err as Error).message || "Gateway error"}`);
  }

  const isFullRefund = totalPreviouslyRefunded + amountPaise >= order.grandTotalPaise;

  const session = await mongoose.startSession();
  session.startTransaction();

  let creditNoteNo = "";

  try {
    // 1. Append refund Payment row
    await Payment.create(
      [
        {
          orderId: order._id,
          merchantId: order.merchantId,
          provider: "razorpay",
          razorpayOrderId: order.razorpayOrderId,
          razorpayPaymentId: rzpRefundId,
          amountPaise,
          currency: "INR",
          type: "refund",
          status: "refunded",
          actorId: adminId,
        },
      ],
      { session }
    );

    // 2. Update order payment status
    order.paymentStatus = isFullRefund ? "refunded" : "partially_refunded";
    if (isFullRefund && ["confirmed", "pending_payment", "processing", "packed"].includes(order.status)) {
      order.status = "cancelled";
    }
    order.statusHistory.push({
      status: order.status,
      at: new Date(),
      by: adminId,
      note: `Refund of ${formatPaise(amountPaise)} processed by admin: ${reason}`,
    });
    await order.save({ session });

    // 3. Create Credit Note
    const creditNote = await createCreditNoteForOrder({
      order,
      refundAmountPaise: amountPaise,
      reason,
      adminId,
      session,
    });
    creditNoteNo = creditNote.invoiceNo;

    // 4. Release stock if order is cancelled before shipping
    if (isFullRefund && ["confirmed", "pending_payment"].includes(order.status)) {
      await releaseStock(order._id, session);
    }

    // 5. Rule: reverse completedOrderCount only if full refund of the merchant's first paid order
    const merchant = await Merchant.findById(order.merchantId).session(session);
    if (isFullRefund && merchant && merchant.completedOrderCount === 1) {
      await Merchant.findByIdAndUpdate(
        order.merchantId,
        {
          $inc: { completedOrderCount: -1 },
          ...(order.isTrial ? { $set: { trialUsed: false } } : {}),
        },
        { session }
      );
    }

    // 6. Audit log
    await logAudit(
      {
        actorId: adminId,
        actorRole: "admin",
        action: "ORDER_REFUNDED",
        entityType: "Order",
        entityId: order._id.toString(),
        after: {
          refundAmountPaise: amountPaise,
          isFullRefund,
          creditNoteNo,
          paymentStatus: order.paymentStatus,
        },
        reason,
        ip,
      },
      session
    );

    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }

  // After commit: Send notification email
  try {
    const merchant = await Merchant.findById(order.merchantId);
    if (merchant) {
      const user = await User.findById(merchant.userId);
      if (user?.email) {
        await sendEmail({
          to: user.email,
          subject: `Refund Processed for Order ${order.orderNo} | EYEOPSY`,
          html: `
            <div style="font-family: sans-serif; padding: 20px;">
              <h2>Refund Confirmation</h2>
              <p>A refund of <strong>${formatPaise(amountPaise)}</strong> has been processed for your order <strong>${order.orderNo}</strong>.</p>
              <p><strong>Credit Note:</strong> ${creditNoteNo}</p>
              <p><strong>Reason:</strong> ${reason}</p>
              <p>The funds will reflect in your original payment method in 5-7 business days.</p>
            </div>
          `,
        });
      }
    }
  } catch (e) {
    console.error("[Email Error]: Failed to send refund email", e);
  }

  return { success: true, creditNoteNo };
}

/**
 * Admin: Record a manual offline payment.
 */
export async function recordManualPayment(params: {
  orderId: string;
  amountPaise: number;
  method: string;
  reason: string;
  adminId: string;
  ip?: string;
}): Promise<IPayment> {
  await connectToDatabase();

  const { orderId, amountPaise, method, reason, adminId, ip } = params;

  if (!reason || reason.trim().length === 0) {
    throw new Error("A reason is strictly mandatory for manual payment entry.");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error("Order not found");
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const payment = await Payment.create(
      [
        {
          orderId: order._id,
          merchantId: order.merchantId,
          provider: "razorpay",
          amountPaise,
          currency: "INR",
          type: "manual",
          status: "captured",
          method: method || "bank_transfer",
          actorId: adminId,
          failureReason: `Manual payment recorded: ${reason}`,
        },
      ],
      { session }
    );

    // If matches grand total, confirm order
    if (amountPaise === order.grandTotalPaise) {
      order.paymentStatus = "paid";
      order.status = "confirmed";
      order.statusHistory.push({
        status: "confirmed",
        at: new Date(),
        by: adminId,
        note: `Manual payment of ${formatPaise(amountPaise)} recorded by admin. Reason: ${reason}`,
      });
      await order.save({ session });

      await Merchant.findByIdAndUpdate(
        order.merchantId,
        { $inc: { completedOrderCount: 1 } },
        { session }
      );

      if (order.isTrial) {
        await Merchant.findByIdAndUpdate(
          order.merchantId,
          { $set: { trialUsed: true } },
          { session }
        );
      }

      await createInvoiceForOrder(order, session);
    }

    await logAudit(
      {
        actorId: adminId,
        actorRole: "admin",
        action: "MANUAL_PAYMENT_RECORDED",
        entityType: "Payment",
        entityId: payment[0]._id.toString(),
        after: {
          orderId: order._id.toString(),
          amountPaise,
          method,
          reason,
        },
        reason,
        ip,
      },
      session
    );

    await session.commitTransaction();
    return payment[0];
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Admin: List payments with filters and "Needs Refund" queue.
 */
export async function listPayments(params: {
  merchantId?: string;
  type?: string;
  status?: string;
  needsRefundOnly?: boolean;
  page?: number;
  limit?: number;
}) {
  await connectToDatabase();

  const page = Math.max(1, params.page || 1);
  const limit = Math.min(50, Math.max(1, params.limit || 20));
  const skip = (page - 1) * limit;

  if (params.needsRefundOnly) {
    const ordersNeedingRefund = await Order.find({ "paymentFlags.needsRefund": true })
      .populate("merchantId", "businessName email")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Order.countDocuments({ "paymentFlags.needsRefund": true });

    return {
      ordersNeedingRefund,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  const query: Record<string, unknown> = {};
  if (params.merchantId) {
    query.merchantId = new mongoose.Types.ObjectId(params.merchantId);
  }
  if (params.type) {
    query.type = params.type;
  }
  if (params.status) {
    query.status = params.status;
  }

  const [payments, total] = await Promise.all([
    Payment.find(query)
      .populate("orderId", "orderNo grandTotalPaise status paymentStatus paymentFlags")
      .populate("merchantId", "businessName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(query),
  ]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}
