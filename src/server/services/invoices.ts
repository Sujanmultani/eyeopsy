import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Invoice, IInvoice, IInvoiceSnapshot, InvoiceType } from "@/server/models/Invoice";
import { IOrder } from "@/server/models/Order";
import { Merchant } from "@/server/models/Merchant";
import { generateInvoiceNumber } from "@/server/lib/counter";
import { paiseToWords } from "@/server/lib/indianCurrency";
import { logAudit } from "@/server/lib/audit";
import { escapeRegex } from "@/server/lib/search";

import { GSTIN_REGEX } from "@/server/validators/merchant";

export function getSellerDetails() {
  const isProduction = process.env.NODE_ENV === "production";
  const name = process.env.SELLER_NAME;
  const gstin = process.env.SELLER_GSTIN;
  const address = process.env.SELLER_ADDRESS;
  const state = process.env.SELLER_STATE;
  const stateCode = process.env.SELLER_STATE_CODE;

  if (isProduction) {
    if (!name || !gstin || !address || !state || !stateCode) {
      throw new Error(
        "Missing required seller configuration (SELLER_NAME, SELLER_GSTIN, SELLER_ADDRESS, SELLER_STATE, SELLER_STATE_CODE) for production invoice generation."
      );
    }
    if (!GSTIN_REGEX.test(gstin)) {
      throw new Error(`Invalid SELLER_GSTIN format: ${gstin}`);
    }
    return { name, gstin, address, state, stateCode, isDraft: false };
  }

  // Development/Test fallback with clearly marked placeholders
  const devGstin = gstin && GSTIN_REGEX.test(gstin) ? gstin : "DEV ONLY - NOT A REAL GSTIN";
  const devName = name || "EYEOPSY (DEV ONLY)";
  const devAddress = address || "DEV ONLY - NO REAL ADDRESS CONFIGURED";
  const devState = state || "Karnataka";
  const devStateCode = stateCode || "29";
  const isDraft = devGstin === "DEV ONLY - NOT A REAL GSTIN";

  return {
    name: devName,
    gstin: devGstin,
    address: devAddress,
    state: devState,
    stateCode: devStateCode,
    isDraft,
  };
}

/**
 * Creates an immutable Tax Invoice / Invoice snapshot for a confirmed, paid order.
 * Must run inside a MongoDB transaction if called within the payment capture transaction.
 * Idempotent: If an invoice already exists for this order, it returns the existing invoice.
 */
export async function createInvoiceForOrder(
  order: IOrder,
  session?: mongoose.ClientSession
): Promise<IInvoice> {
  await connectToDatabase();

  // 1. Idempotency Check: Don't create duplicate invoices for the same order
  const existingQuery = Invoice.findOne({ orderId: order._id, type: "invoice" });
  if (session) existingQuery.session(session);
  const existing = await existingQuery;
  if (existing) {
    return existing;
  }

  // 2. Fetch Buyer (Merchant or Retail Customer) profile
  let merchant = null;
  if (order.merchantId) {
    const merchantQuery = Merchant.findById(order.merchantId);
    if (session) merchantQuery.session(session);
    merchant = await merchantQuery;
  }

  if (!merchant && !order.customer) {
    throw new Error(`Buyer details not found for order ${order._id}`);
  }

  const seller = getSellerDetails();
  const buyerState = (
    order.shippingAddress?.state ||
    merchant?.address.state ||
    "Gujarat"
  ).trim();
  const isIntraState = buyerState.toLowerCase() === seller.state.trim().toLowerCase();

  // 3. Compute tax line snapshots
  let totalCgstPaise = 0;
  let totalSgstPaise = 0;
  let totalIgstPaise = 0;

  const linesSnapshot = order.lines.map((l) => {
    const ratePaise = l.unitPricePaise;
    const taxableValuePaise = l.lineSubtotalPaise;
    const gstRatePercent = l.gstRatePercent;
    const totalGst = l.lineGstPaise;

    let cgstPaise = 0;
    let sgstPaise = 0;
    let igstPaise = 0;

    if (isIntraState) {
      cgstPaise = Math.round(totalGst / 2);
      sgstPaise = totalGst - cgstPaise;
      totalCgstPaise += cgstPaise;
      totalSgstPaise += sgstPaise;
    } else {
      igstPaise = totalGst;
      totalIgstPaise += igstPaise;
    }

    return {
      productId: l.productId,
      variantSku: l.variantSku,
      name: l.name,
      hsn: l.hsn || "90014090",
      qty: l.qty,
      ratePaise,
      taxableValuePaise,
      gstRatePercent,
      cgstPaise,
      sgstPaise,
      igstPaise,
      totalPaise: l.lineTotalPaise,
    };
  });

  const subtotalPaise = order.subtotalPaise;
  const discountPaise = order.discountPaise || 0;
  const grandTotalPaise = order.grandTotalPaise;
  const computedNet = subtotalPaise - discountPaise + totalCgstPaise + totalSgstPaise + totalIgstPaise + (order.shippingPaise || 0);
  const roundOffPaise = grandTotalPaise - computedNet;

  const buyerAddress = order.shippingAddress
    ? `${order.shippingAddress.line1}, ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pin}`
    : merchant
    ? `${merchant.address.line1}, ${merchant.address.city}, ${merchant.address.state} - ${merchant.address.pin}`
    : buyerState;

  const snapshot: IInvoiceSnapshot = {
    seller,
    buyer: {
      name: merchant?.businessName || order.customer?.businessName || order.customer?.name || "Retail Customer",
      companyName: merchant?.businessName || order.customer?.businessName || undefined,
      gstin: merchant?.gstin || order.customer?.gstin || undefined,
      address: buyerAddress,
      state: buyerState,
    },
    placeOfSupply: buyerState,
    lines: linesSnapshot,
    subtotalPaise,
    discountPaise,
    cgstTotalPaise: totalCgstPaise,
    sgstTotalPaise: totalSgstPaise,
    igstTotalPaise: totalIgstPaise,
    roundOffPaise,
    grandTotalPaise,
    amountInWords: paiseToWords(grandTotalPaise),
    terms: [
      "1. Goods once dispatched can only be returned in accordance with EYEOPSY return policy.",
      "2. All payments are strictly in INR via approved payment gateways.",
      "3. Subject to jurisdiction of Surat, Gujarat courts.",
    ],
  };

  // 4. Generate Atomic Indian FY invoice number
  const prefix = process.env.INVOICE_PREFIX || "EOP";
  const invoiceNo = await generateInvoiceNumber(prefix, session);

  // 5. Create Invoice record
  const created = await Invoice.create(
    [
      {
        invoiceNo,
        type: "invoice",
        orderId: order._id,
        ...(order.merchantId ? { merchantId: order.merchantId } : {}),
        immutableSnapshot: snapshot,
      },
    ],
    session ? { session } : {}
  );

  return created[0];
}

/**
 * Creates a Credit Note for an order refund.
 * References the original invoice and captures the refund amount.
 */
export async function createCreditNoteForOrder(params: {
  order: IOrder;
  refundAmountPaise: number;
  reason: string;
  adminId: string;
  session?: mongoose.ClientSession;
}): Promise<IInvoice> {
  await connectToDatabase();
  const { order, refundAmountPaise, reason, adminId, session } = params;

  // Find original invoice
  const origQuery = Invoice.findOne({ orderId: order._id, type: "invoice" });
  if (session) origQuery.session(session);
  const origInvoice = await origQuery;

  const seller = getSellerDetails();
  const merchantQuery = Merchant.findById(order.merchantId);
  if (session) merchantQuery.session(session);
  const merchant = await merchantQuery;

  if (!merchant) {
    throw new Error("Merchant not found");
  }

  const buyerState = (order.shippingAddress?.state || merchant.address.state || "Karnataka").trim();
  const prefix = process.env.INVOICE_PREFIX || "EOP";
  const invoiceNo = await generateInvoiceNumber(prefix, session);

  const snapshot: IInvoiceSnapshot = {
    seller,
    buyer: {
      name: merchant.businessName,
      companyName: merchant.businessName,
      gstin: merchant.gstin || undefined,
      address: `${merchant.address.line1}, ${merchant.address.city}, ${merchant.address.state} - ${merchant.address.pin}`,
      state: buyerState,
    },
    placeOfSupply: buyerState,
    lines: [
      {
        variantSku: "REFUND_ADJUSTMENT",
        name: `Refund adjustment: ${reason}`,
        hsn: "90014090",
        qty: 1,
        ratePaise: refundAmountPaise,
        taxableValuePaise: refundAmountPaise,
        gstRatePercent: 0,
        cgstPaise: 0,
        sgstPaise: 0,
        igstPaise: 0,
        totalPaise: refundAmountPaise,
      },
    ],
    subtotalPaise: refundAmountPaise,
    discountPaise: 0,
    cgstTotalPaise: 0,
    sgstTotalPaise: 0,
    igstTotalPaise: 0,
    roundOffPaise: 0,
    grandTotalPaise: refundAmountPaise,
    amountInWords: paiseToWords(refundAmountPaise),
    notes: origInvoice ? `Against Original Invoice ${origInvoice.invoiceNo}` : `Against Order ${order.orderNo}`,
    terms: ["Credit note issued against cancelled / returned order."],
  };

  const created = await Invoice.create(
    [
      {
        invoiceNo,
        type: "credit_note",
        orderId: order._id,
        merchantId: order.merchantId,
        originalInvoiceId: origInvoice?._id,
        immutableSnapshot: snapshot,
      },
    ],
    session ? { session } : {}
  );

  await logAudit(
    {
      actorId: adminId,
      actorRole: "admin",
      action: "CREDIT_NOTE_CREATED",
      entityType: "Invoice",
      entityId: created[0]._id.toString(),
      after: {
        creditNoteNo: invoiceNo,
        orderId: order._id.toString(),
        amountPaise: refundAmountPaise,
        reason,
      },
      reason,
    },
    session
  );

  return created[0];
}

/**
 * Attaches a manual external PDF bill uploaded by admin.
 */
export async function createExternalBill(params: {
  merchantId: string;
  orderId?: string;
  billNo: string;
  billDate: Date;
  reference?: string;
  fileId: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  actorId: string;
}): Promise<IInvoice> {
  await connectToDatabase();

  const prefix = process.env.INVOICE_PREFIX || "EOP";
  const invoiceNo = await generateInvoiceNumber(prefix);

  const bill = await Invoice.create({
    invoiceNo,
    type: "external_bill",
    orderId: params.orderId ? new mongoose.Types.ObjectId(params.orderId) : undefined,
    merchantId: new mongoose.Types.ObjectId(params.merchantId),
    externalBill: {
      billNo: params.billNo,
      billDate: params.billDate,
      reference: params.reference,
      fileId: params.fileId,
      fileUrl: params.fileUrl,
      fileName: params.fileName,
      fileSize: params.fileSize,
    },
  });

  await logAudit({
    actorId: params.actorId,
    actorRole: "admin",
    action: "EXTERNAL_BILL_UPLOADED",
    entityType: "Invoice",
    entityId: bill._id.toString(),
    after: {
      billNo: params.billNo,
      merchantId: params.merchantId,
      orderId: params.orderId,
    },
    reason: `External bill ${params.billNo} uploaded by admin`,
  });

  return bill;
}

/**
 * Retrieves single invoice with tenant ownership check.
 */
export async function getInvoiceById(
  invoiceId: string,
  merchantId?: string
): Promise<IInvoice | null> {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
    return null;
  }

  const query: Record<string, unknown> = {
    _id: new mongoose.Types.ObjectId(invoiceId),
  };

  if (merchantId) {
    query.merchantId = new mongoose.Types.ObjectId(merchantId);
  }

  return Invoice.findOne(query);
}

/**
 * Lists invoices with search and pagination.
 */
export async function listInvoices(params: {
  merchantId?: string;
  type?: InvoiceType;
  search?: string;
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

  if (params.type) {
    query.type = params.type;
  }

  if (params.search && params.search.trim().length > 0) {
    const escaped = escapeRegex(params.search, 100);
    const searchRegex = new RegExp(escaped, "i");
    query.$or = [
      { invoiceNo: searchRegex },
      { "externalBill.billNo": searchRegex },
      { "immutableSnapshot.buyer.name": searchRegex },
      { "immutableSnapshot.buyer.companyName": searchRegex },
    ];
  }

  const [invoices, total] = await Promise.all([
    Invoice.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Invoice.countDocuments(query),
  ]);

  return {
    invoices,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}
