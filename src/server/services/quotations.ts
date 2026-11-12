import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Quotation, IQuotation, QuotationStatus } from "@/server/models/Quotation";
import { Product } from "@/server/models/Product";
import { Order } from "@/server/models/Order";
import { Merchant } from "@/server/models/Merchant";
import { User } from "@/server/models/User";
import { validateOrderQuantity } from "@/server/services/orderRules";
import { createOrder } from "@/server/services/orders";
import { generateQuotationNumber } from "@/server/lib/counter";
import { logAudit } from "@/server/lib/audit";
import { sendEmail } from "@/server/lib/email";
import { formatPaise } from "@/server/lib/indianCurrency";

/**
 * Merchant: Request a custom quotation for bulk order lines.
 * Enforces minimum order quantity rules and loads base pricing from DB.
 */
export async function createQuotationRequest(params: {
  merchantId: string;
  lines: Array<{
    productId: string;
    variantSku: string;
    qty: number;
  }>;
  remarks?: string;
}): Promise<IQuotation> {
  await connectToDatabase();

  const { merchantId, lines, remarks } = params;

  if (!lines || lines.length === 0) {
    throw new Error("Quotation must contain at least one line item");
  }

  const merchant = await Merchant.findById(merchantId);
  if (!merchant || merchant.status !== "approved") {
    throw new Error("Only approved merchants can request quotations");
  }

  // 1. Enforce Minimum Order Quantity rule
  await validateOrderQuantity(
    merchant._id,
    lines.map((l) => ({ productId: l.productId, quantity: l.qty })),
    undefined,
    { isTrialOrder: false }
  );

  // 2. Fetch products and calculate initial base line items from DB
  const quotationLines = [];
  let subtotalPaise = 0;
  let gstPaise = 0;

  for (const line of lines) {
    const product = await Product.findById(line.productId);
    if (!product || product.status !== "active") {
      throw new Error(`Product ${line.productId} not found or inactive`);
    }

    const variant = product.variants.find((v) => v.variantSku === line.variantSku);
    if (!variant) {
      throw new Error(`Variant ${line.variantSku} not found on product ${product.name}`);
    }

    const unitPricePaise = variant.merchantPricePaise;
    const gstRatePercent = product.gstRatePercent || 18;
    const lineSubtotal = line.qty * unitPricePaise;
    const lineGst = Math.round((lineSubtotal * gstRatePercent) / 100);
    const lineTotal = lineSubtotal + lineGst;

    subtotalPaise += lineSubtotal;
    gstPaise += lineGst;

    quotationLines.push({
      productId: product._id,
      variantSku: variant.variantSku,
      name: `${product.name} (${variant.label || variant.variantSku})`,
      sku: product.sku,
      hsn: product.hsn || "90014090",
      qty: line.qty,
      quotedUnitPricePaise: unitPricePaise,
      gstRatePercent,
      lineSubtotalPaise: lineSubtotal,
      lineGstPaise: lineGst,
      lineTotalPaise: lineTotal,
    });
  }

  const shippingPaise = 0;
  const grandTotalPaise = subtotalPaise + gstPaise + shippingPaise;

  const quotationNo = await generateQuotationNumber();
  const validTill = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days validity

  const initialSnapshot = {
    lines: quotationLines,
    subtotalPaise,
    gstPaise,
    shippingPaise,
    grandTotalPaise,
    remarks,
  };

  const quotation = await Quotation.create({
    quotationNo,
    merchantId: merchant._id,
    status: "requested",
    lines: quotationLines,
    subtotalPaise,
    gstPaise,
    shippingPaise,
    grandTotalPaise,
    remarks,
    validTill,
    versions: [
      {
        version: 1,
        snapshot: initialSnapshot,
        by: merchant.userId.toString(),
        at: new Date(),
        reason: "Initial quotation requested by merchant",
      },
    ],
  });

  await logAudit({
    actorId: merchant.userId.toString(),
    actorRole: "merchant",
    action: "QUOTATION_REQUESTED",
    entityType: "Quotation",
    entityId: quotation._id.toString(),
    after: { quotationNo, grandTotalPaise, itemCount: lines.length },
    reason: remarks || "New quotation requested",
  });

  // Send email to notify team / merchant
  const user = await User.findById(merchant.userId);
  if (user?.email) {
    try {
      await sendEmail({
        to: user.email,
        subject: `Quotation Request Received: ${quotationNo} | EYEOPSY`,
        html: `
          <div style="font-family: sans-serif; padding: 20px;">
            <h2>Quotation Request Received</h2>
            <p>Your quotation request <strong>${quotationNo}</strong> has been submitted to the EYEOPSY sales team.</p>
            <p>We will review your quantities and provide custom wholesale pricing shortly.</p>
          </div>
        `,
      });
    } catch (e) {
      console.error("[Email Error]: Failed to send quotation requested email", e);
    }
  }

  return quotation;
}

/**
 * Merchant: Reorder from a previous order into a new quotation.
 */
export async function reorderFromPreviousOrder(params: {
  merchantId: string;
  orderId: string;
  remarks?: string;
}): Promise<IQuotation> {
  await connectToDatabase();

  const { merchantId, orderId, remarks } = params;

  const order = await Order.findOne({
    _id: new mongoose.Types.ObjectId(orderId),
    merchantId: new mongoose.Types.ObjectId(merchantId),
  });

  if (!order) {
    throw new Error("Previous order not found or unauthorized");
  }

  return createQuotationRequest({
    merchantId,
    lines: order.lines.map((l) => ({
      productId: l.productId.toString(),
      variantSku: l.variantSku,
      qty: l.qty,
    })),
    remarks: remarks || `Reorder request from previous order ${order.orderNo}`,
  });
}

/**
 * Admin: Update quotation (prices, GST, shipping, validity, terms, status).
 * Appends an immutable version on every edit.
 */
export async function adminUpdateQuotation(params: {
  quotationId: string;
  adminId: string;
  action: "approve_and_send" | "request_info" | "modify" | "reject";
  lines?: Array<{
    variantSku: string;
    quotedUnitPricePaise: number;
    gstRatePercent?: number;
    qty?: number;
  }>;
  shippingPaise?: number;
  validTill?: Date;
  terms?: string[];
  remarks?: string;
  reason: string;
  ip?: string;
}): Promise<IQuotation> {
  await connectToDatabase();

  const { quotationId, adminId, action, lines, shippingPaise, validTill, terms, remarks, reason, ip } = params;

  if (!reason || reason.trim().length === 0) {
    throw new Error("A reason is mandatory for modifying or updating a quotation.");
  }

  const quotation = await Quotation.findById(quotationId);
  if (!quotation) {
    throw new Error("Quotation not found");
  }

  if (["converted", "completed"].includes(quotation.status)) {
    throw new Error(`Cannot modify quotation in final status '${quotation.status}'`);
  }

  // If modifying lines:
  if (lines && lines.length > 0) {
    let newSubtotal = 0;
    let newGst = 0;

    quotation.lines = quotation.lines.map((existingLine) => {
      const updated = lines.find((l) => l.variantSku === existingLine.variantSku);
      if (updated) {
        const quotedUnitPricePaise = updated.quotedUnitPricePaise ?? existingLine.quotedUnitPricePaise;
        const gstRatePercent = updated.gstRatePercent ?? existingLine.gstRatePercent;
        const qty = updated.qty ?? existingLine.qty;
        const lineSubtotal = qty * quotedUnitPricePaise;
        const lineGst = Math.round((lineSubtotal * gstRatePercent) / 100);

        newSubtotal += lineSubtotal;
        newGst += lineGst;

        return {
          ...existingLine,
          qty,
          quotedUnitPricePaise,
          gstRatePercent,
          lineSubtotalPaise: lineSubtotal,
          lineGstPaise: lineGst,
          lineTotalPaise: lineSubtotal + lineGst,
        };
      }

      const lineSubtotal = existingLine.qty * existingLine.quotedUnitPricePaise;
      const lineGst = Math.round((lineSubtotal * existingLine.gstRatePercent) / 100);
      newSubtotal += lineSubtotal;
      newGst += lineGst;

      return {
        ...existingLine,
        lineSubtotalPaise: lineSubtotal,
        lineGstPaise: lineGst,
        lineTotalPaise: lineSubtotal + lineGst,
      };
    });

    quotation.subtotalPaise = newSubtotal;
    quotation.gstPaise = newGst;
  }

  if (shippingPaise !== undefined) {
    quotation.shippingPaise = Math.max(0, shippingPaise);
  }

  quotation.grandTotalPaise = quotation.subtotalPaise + quotation.gstPaise + quotation.shippingPaise;

  if (validTill) {
    quotation.validTill = validTill;
  }

  if (terms) {
    quotation.terms = terms;
  }

  if (remarks !== undefined) {
    quotation.remarks = remarks;
  }

  // Update Status
  let targetStatus: QuotationStatus = quotation.status;
  if (action === "approve_and_send") {
    targetStatus = "sent";
  } else if (action === "modify") {
    targetStatus = "quotation_prepared";
  } else if (action === "request_info") {
    targetStatus = "under_review";
  } else if (action === "reject") {
    targetStatus = "rejected";
  }
  quotation.status = targetStatus;

  // Append new version
  const nextVersionNum = (quotation.versions.length || 0) + 1;
  const snapshotData = {
    status: targetStatus,
    lines: quotation.lines,
    subtotalPaise: quotation.subtotalPaise,
    gstPaise: quotation.gstPaise,
    shippingPaise: quotation.shippingPaise,
    grandTotalPaise: quotation.grandTotalPaise,
    validTill: quotation.validTill,
    terms: quotation.terms,
    remarks: quotation.remarks,
  };

  quotation.versions.push({
    version: nextVersionNum,
    snapshot: snapshotData,
    by: adminId,
    at: new Date(),
    reason,
  });

  const updatedQuotation = await quotation.save();

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "QUOTATION_UPDATED",
    entityType: "Quotation",
    entityId: quotation._id.toString(),
    after: {
      version: nextVersionNum,
      status: targetStatus,
      grandTotalPaise: quotation.grandTotalPaise,
      action,
    },
    reason,
    ip,
  });

  // Notify merchant via email
  try {
    const merchant = await Merchant.findById(quotation.merchantId);
    if (merchant) {
      const user = await User.findById(merchant.userId);
      if (user?.email) {
        let subject = `Quotation Update: ${quotation.quotationNo} | EYEOPSY`;
        let body = `<p>Your quotation <strong>${quotation.quotationNo}</strong> has been updated.</p>`;

        if (action === "approve_and_send") {
          subject = `Quotation Ready: ${quotation.quotationNo} | EYEOPSY`;
          body = `
            <p>Your quotation <strong>${quotation.quotationNo}</strong> is ready for review.</p>
            <p><strong>Quoted Total:</strong> ${formatPaise(quotation.grandTotalPaise)}</p>
            <p><strong>Valid Until:</strong> ${new Date(quotation.validTill).toLocaleDateString("en-IN")}</p>
            <p>Log in to your EYEOPSY merchant portal to review and accept the quotation.</p>
          `;
        } else if (action === "reject") {
          subject = `Quotation Declined: ${quotation.quotationNo} | EYEOPSY`;
          body = `<p>Quotation <strong>${quotation.quotationNo}</strong> could not be approved at this time. Reason: ${reason}</p>`;
        }

        await sendEmail({
          to: user.email,
          subject,
          html: `<div style="font-family: sans-serif; padding: 20px;"><h2>Quotation Status</h2>${body}</div>`,
        });
      }
    }
  } catch (e) {
    console.error("[Email Error]: Failed to send quotation update email", e);
  }

  return updatedQuotation;
}

/**
 * Merchant: Accept quotation and convert into confirmed wholesale order.
 * Strictly uses server-locked quotation pricing.
 */
export async function merchantAcceptQuotation(params: {
  quotationId: string;
  merchantId: string;
  shippingAddress?: {
    line1: string;
    city: string;
    state: string;
    pin: string;
  };
}) {
  await connectToDatabase();

  const { quotationId, merchantId, shippingAddress } = params;

  // Conversion occurs inside createOrder with quotationId
  const order = await createOrder({
    merchantId,
    quotationId,
    shippingAddress,
    source: "quotation",
  });

  // Update quotation status to accepted
  await Quotation.findByIdAndUpdate(quotationId, {
    $set: { status: "accepted", convertedOrderId: order._id },
    $push: {
      versions: {
        version: 999,
        snapshot: { status: "accepted", orderId: order._id.toString() },
        by: merchantId,
        at: new Date(),
        reason: "Quotation accepted by merchant and converted to Order",
      },
    },
  });

  return order;
}

/**
 * Merchant: Reject quotation.
 */
export async function merchantRejectQuotation(params: {
  quotationId: string;
  merchantId: string;
  reason?: string;
}): Promise<IQuotation> {
  await connectToDatabase();

  const { quotationId, merchantId, reason } = params;

  const quotation = await Quotation.findOne({
    _id: new mongoose.Types.ObjectId(quotationId),
    merchantId: new mongoose.Types.ObjectId(merchantId),
  });

  if (!quotation) {
    throw new Error("Quotation not found or unauthorized");
  }

  if (["converted", "completed", "accepted"].includes(quotation.status)) {
    throw new Error(`Cannot reject quotation in status '${quotation.status}'`);
  }

  quotation.status = "rejected";
  quotation.versions.push({
    version: quotation.versions.length + 1,
    snapshot: { status: "rejected" },
    by: merchantId,
    at: new Date(),
    reason: reason || "Rejected by merchant",
  });

  return quotation.save();
}

/**
 * Merchant: Re-quote from an existing quotation.
 */
export async function merchantReQuote(params: {
  quotationId: string;
  merchantId: string;
  remarks?: string;
}): Promise<IQuotation> {
  await connectToDatabase();

  const { quotationId, merchantId, remarks } = params;

  const existing = await Quotation.findOne({
    _id: new mongoose.Types.ObjectId(quotationId),
    merchantId: new mongoose.Types.ObjectId(merchantId),
  });

  if (!existing) {
    throw new Error("Quotation not found");
  }

  return createQuotationRequest({
    merchantId,
    lines: existing.lines.map((l) => ({
      productId: l.productId.toString(),
      variantSku: l.variantSku,
      qty: l.qty,
    })),
    remarks: remarks || `Re-quote request for ${existing.quotationNo}`,
  });
}

/**
 * Fetches single quotation with ownership check.
 */
export async function getQuotationById(
  quotationId: string,
  merchantId?: string
): Promise<IQuotation | null> {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(quotationId)) {
    return null;
  }

  const query: Record<string, unknown> = {
    _id: new mongoose.Types.ObjectId(quotationId),
  };

  if (merchantId) {
    query.merchantId = new mongoose.Types.ObjectId(merchantId);
  }

  return Quotation.findOne(query).populate("lines.productId", "name brand images");
}

/**
 * Lists quotations with pagination and filters.
 */
export async function listQuotations(params: {
  merchantId?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  await connectToDatabase();

  const page = Math.max(1, params.page || 1);
  const limit = Math.min(50, Math.max(1, params.limit || 20));
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};

  if (params.merchantId) {
    query.merchantId = new mongoose.Types.ObjectId(params.merchantId);
  }

  if (params.status && params.status !== "all") {
    query.status = params.status;
  }

  const [quotations, total] = await Promise.all([
    Quotation.find(query)
      .populate("merchantId", "businessName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Quotation.countDocuments(query),
  ]);

  return {
    quotations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Cron helper: Mark expired quotations whose validTill has passed.
 */
export async function expireQuotationsCron(): Promise<number> {
  await connectToDatabase();

  const result = await Quotation.updateMany(
    {
      validTill: { $lt: new Date() },
      status: { $in: ["draft", "requested", "under_review", "quotation_prepared", "sent"] },
    },
    {
      $set: { status: "expired" },
      $push: {
        versions: {
          version: 999,
          snapshot: { status: "expired" },
          by: "system_cron",
          at: new Date(),
          reason: "Validity period ended",
        },
      },
    }
  );

  return result.modifiedCount;
}
