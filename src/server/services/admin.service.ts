import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { User, AdminRole } from "@/server/models/User";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { Order } from "@/server/models/Order";
import { Payment } from "@/server/models/Payment";
import { StockSummary } from "@/server/models/StockSummary";
import { Quotation } from "@/server/models/Quotation";
import { WebhookEvent } from "@/server/models/WebhookEvent";
import { ApprovalRequest, ApprovalRequestType } from "@/server/models/ApprovalRequest";
import { AuditLog } from "@/server/models/AuditLog";
import { Invoice } from "@/server/models/Invoice";
import { Product } from "@/server/models/Product";
import { Settings } from "@/server/models/Settings";
import { escapeRegex } from "@/server/lib/search";
import { maskSensitiveAuditData } from "@/server/lib/auditMask";
import { logAudit } from "@/server/lib/audit";
import { AppError } from "@/server/lib/errors";
import { hashPassword } from "@/server/lib/auth";
import { generateMerchantCode } from "@/server/lib/counter";
import {
  sendMerchantApprovalEmail,
  sendMerchantStatusEmail,
  sendEmail,
} from "@/server/lib/email";
import { getSignedDocumentUrl } from "@/server/lib/storage";
import { recordManualPayment, processOrderRefund, handleRazorpayWebhook } from "@/server/services/payments";
import { addStockReceiptOrAdjustment } from "@/server/services/inventory";
import { formatPaise } from "@/server/lib/indianCurrency";

// ============================================================================
// 1. REAL ADMIN DASHBOARD SERVICE
// ============================================================================

export interface AdminDashboardData {
  pendingVerifications: number;
  ordersToPack: number;
  paymentsNeedingRefund: number;
  lowStockCount: number;
  ordersOnHold: number;
  quotationsAwaitingReview: number;
  failedWebhooksLast24h: number;
  revenueTodayPaise: number;
  revenue7dPaise: number;
  recentOrders: Array<{
    id: string;
    orderNo: string;
    merchantName: string;
    merchantCode?: string;
    grandTotalPaise: number;
    status: string;
    paymentStatus: string;
    createdAt: Date;
  }>;
  expiringQuotations: Array<{
    id: string;
    quotationNo: string;
    merchantName: string;
    grandTotalPaise: number;
    status: string;
    validTill: Date;
  }>;
  dailyRevenue7d: Array<{
    date: string;
    revenuePaise: number;
    orderCount: number;
  }>;
  actionQueue: Array<{
    id: string;
    type: "verification" | "order_to_pack" | "refund" | "quotation" | "stock";
    title: string;
    subtitle: string;
    href: string;
    createdAt: Date;
    priority: "high" | "normal";
  }>;
}

export async function getAdminDashboardService(): Promise<AdminDashboardData> {
  await connectToDatabase();

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const threeDaysAhead = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  // Run all primary counts and lists in one parallel Promise.all call
  const [
    pendingVerifications,
    ordersToPack,
    paymentsNeedingRefund,
    lowStockCount,
    ordersOnHold,
    quotationsAwaitingReview,
    failedWebhooksLast24h,
    paymentsToday,
    refundsToday,
    payments7d,
    refunds7d,
    recentOrdersDocs,
    expiringQuotationsDocs,
    oldestPendingMerchants,
    oldestOrdersToPack,
    oldestAwaitingQuotations,
    lowStockAlerts,
  ] = await Promise.all([
    // 1. Pending Verifications
    Merchant.countDocuments({
      status: { $in: ["submitted", "under_review"] },
    }),

    // 2. Orders To Pack (confirmed or processing)
    Order.countDocuments({
      status: { $in: ["confirmed", "processing"] },
    }),

    // 3. Payments Needing Refund (needsRefund or amountMismatch flag)
    Order.countDocuments({
      $or: [
        { "paymentFlags.needsRefund": true },
        { "paymentFlags.amountMismatch": true },
      ],
    }),

    // 4. Low Stock Count (available <= reorderLevel)
    StockSummary.countDocuments({
      $expr: { $lte: ["$available", "$reorderLevel"] },
    }),

    // 5. Orders On Hold
    Order.countDocuments({ status: "on_hold" }),

    // 6. Quotations Awaiting Review
    Quotation.countDocuments({
      status: { $in: ["requested", "under_review"] },
    }),

    // 7. Failed Webhooks Last 24h
    WebhookEvent.countDocuments({
      createdAt: { $gte: twentyFourHoursAgo },
      $or: [{ status: "failed" }, { error: { $ne: null } }],
    }),

    // 8. Captured payments today
    Payment.find({
      type: "charge",
      status: "captured",
      createdAt: { $gte: startOfToday },
    }).select("amountPaise").lean(),

    // 9. Refunds today
    Payment.find({
      type: "refund",
      status: "refunded",
      createdAt: { $gte: startOfToday },
    }).select("amountPaise").lean(),

    // 10. Captured payments last 7 days
    Payment.find({
      type: "charge",
      status: "captured",
      createdAt: { $gte: sevenDaysAgo },
    }).select("amountPaise createdAt").lean(),

    // 11. Refunds last 7 days
    Payment.find({
      type: "refund",
      status: "refunded",
      createdAt: { $gte: sevenDaysAgo },
    }).select("amountPaise createdAt").lean(),

    // 12. Recent 5 orders
    Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("merchantId", "businessName merchantCode")
      .lean(),

    // 13. Expiring quotations (3 days)
    Quotation.find({
      validTill: { $gte: now, $lte: threeDaysAhead },
      status: { $in: ["quotation_prepared", "sent", "requested", "under_review"] },
    })
      .sort({ validTill: 1 })
      .limit(5)
      .populate("merchantId", "businessName")
      .lean(),

    // 14. Action Queue items (oldest first)
    Merchant.find({
      status: { $in: ["submitted", "under_review"] },
    })
      .sort({ createdAt: 1 })
      .limit(4)
      .select("businessName applicationId createdAt")
      .lean(),

    Order.find({
      status: { $in: ["confirmed", "processing"] },
    })
      .sort({ createdAt: 1 })
      .limit(4)
      .select("orderNo grandTotalPaise createdAt")
      .lean(),

    Quotation.find({
      status: { $in: ["requested", "under_review"] },
    })
      .sort({ createdAt: 1 })
      .limit(4)
      .select("quotationNo grandTotalPaise createdAt")
      .lean(),

    StockSummary.find({
      $expr: { $lte: ["$available", "$reorderLevel"] },
    })
      .sort({ available: 1 })
      .limit(4)
      .select("variantSku available reorderLevel updatedAt")
      .lean(),
  ]);

  // Compute revenueTodayPaise
  const grossToday = paymentsToday.reduce((sum, p) => sum + (p.amountPaise || 0), 0);
  const refundToday = refundsToday.reduce((sum, r) => sum + (r.amountPaise || 0), 0);
  const revenueTodayPaise = Math.max(0, grossToday - refundToday);

  // Compute revenue7dPaise
  const gross7d = payments7d.reduce((sum, p) => sum + (p.amountPaise || 0), 0);
  const refund7d = refunds7d.reduce((sum, r) => sum + (r.amountPaise || 0), 0);
  const revenue7dPaise = Math.max(0, gross7d - refund7d);

  // Build daily 7-day breakdown for chart
  const dailyRevenueMap = new Map<string, { revenuePaise: number; orderCount: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateKey = d.toISOString().split("T")[0];
    dailyRevenueMap.set(dateKey, { revenuePaise: 0, orderCount: 0 });
  }

  for (const p of payments7d) {
    const dateKey = new Date(p.createdAt).toISOString().split("T")[0];
    const entry = dailyRevenueMap.get(dateKey);
    if (entry) {
      entry.revenuePaise += p.amountPaise || 0;
      entry.orderCount += 1;
    }
  }

  for (const r of refunds7d) {
    const dateKey = new Date(r.createdAt).toISOString().split("T")[0];
    const entry = dailyRevenueMap.get(dateKey);
    if (entry) {
      entry.revenuePaise = Math.max(0, entry.revenuePaise - (r.amountPaise || 0));
    }
  }

  const dailyRevenue7d = Array.from(dailyRevenueMap.entries()).map(([date, data]) => ({
    date,
    revenuePaise: data.revenuePaise,
    orderCount: data.orderCount,
  }));

  // Format recent orders
  const recentOrders = recentOrdersDocs.map((o) => {
    const merchant = o.merchantId as unknown as { businessName?: string; merchantCode?: string };
    return {
      id: o._id.toString(),
      orderNo: o.orderNo,
      merchantName: merchant?.businessName || "Unknown Merchant",
      merchantCode: merchant?.merchantCode,
      grandTotalPaise: o.grandTotalPaise,
      status: o.status,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
    };
  });

  // Format expiring quotations
  const expiringQuotations = expiringQuotationsDocs.map((q) => {
    const merchant = q.merchantId as unknown as { businessName?: string };
    return {
      id: q._id.toString(),
      quotationNo: q.quotationNo,
      merchantName: merchant?.businessName || "Unknown Merchant",
      grandTotalPaise: q.grandTotalPaise,
      status: q.status,
      validTill: q.validTill,
    };
  });

  // Assemble unified Action Queue (oldest items first)
  const actionQueue: AdminDashboardData["actionQueue"] = [];

  for (const m of oldestPendingMerchants) {
    actionQueue.push({
      id: m._id.toString(),
      type: "verification",
      title: `Verify Merchant: ${m.businessName}`,
      subtitle: `App ID: ${m.applicationId || "Pending"}`,
      href: `/admin/merchants/${m._id}`,
      createdAt: m.createdAt,
      priority: "high",
    });
  }

  for (const o of oldestOrdersToPack) {
    actionQueue.push({
      id: o._id.toString(),
      type: "order_to_pack",
      title: `Pack Order: ${o.orderNo}`,
      subtitle: `${formatPaise(o.grandTotalPaise)}`,
      href: `/admin/orders/${o._id}`,
      createdAt: o.createdAt,
      priority: "high",
    });
  }

  for (const q of oldestAwaitingQuotations) {
    actionQueue.push({
      id: q._id.toString(),
      type: "quotation",
      title: `Review Quotation: ${q.quotationNo}`,
      subtitle: `${formatPaise(q.grandTotalPaise)}`,
      href: `/admin/quotations/${q._id}`,
      createdAt: q.createdAt,
      priority: "normal",
    });
  }

  for (const s of lowStockAlerts) {
    actionQueue.push({
      id: s._id.toString(),
      type: "stock",
      title: `Low Stock: ${s.variantSku}`,
      subtitle: `${s.available} left (reorder at ${s.reorderLevel})`,
      href: `/admin/stock?search=${encodeURIComponent(s.variantSku)}`,
      createdAt: s.updatedAt || now,
      priority: "high",
    });
  }

  // Sort overall action queue by oldest creation time
  actionQueue.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return {
    pendingVerifications,
    ordersToPack,
    paymentsNeedingRefund,
    lowStockCount,
    ordersOnHold,
    quotationsAwaitingReview,
    failedWebhooksLast24h,
    revenueTodayPaise,
    revenue7dPaise,
    recentOrders,
    expiringQuotations,
    dailyRevenue7d,
    actionQueue: actionQueue.slice(0, 10),
  };
}

// ============================================================================
// 2. MERCHANTS LIST & DETAIL
// ============================================================================

export interface ListMerchantsQuery {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export async function listMerchantsService({
  status,
  search,
  page = 1,
  limit = 20,
}: ListMerchantsQuery) {
  await connectToDatabase();

  const safeLimit = Math.min(Math.max(1, limit), 100);
  const safePage = Math.max(1, page);
  const filter: Record<string, unknown> = {};

  if (status && status !== "all") {
    if (status.includes(",")) {
      const parts = status.split(",").map((s) => s.trim()).filter(Boolean);
      filter.status = { $in: parts };
    } else {
      filter.status = status;
    }
  }

  if (search && search.trim()) {
    const escaped = escapeRegex(search, 100);
    const searchRegex = new RegExp(escaped, "i");
    filter.$or = [
      { businessName: searchRegex },
      { businessEmail: searchRegex },
      { gstin: searchRegex },
      { pan: searchRegex },
      { applicationId: searchRegex },
      { merchantCode: searchRegex },
    ];
  }

  const skip = (safePage - 1) * safeLimit;

  const [merchants, total] = await Promise.all([
    Merchant.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Merchant.countDocuments(filter),
  ]);

  return {
    merchants: merchants.map((m) => ({
      id: m._id.toString(),
      applicationId: m.applicationId,
      merchantCode: m.merchantCode,
      businessName: m.businessName,
      businessType: m.businessType,
      businessEmail: m.businessEmail,
      mobile: m.mobile,
      gstin: m.gstin,
      status: m.status,
      completedOrderCount: m.completedOrderCount || 0,
      trialUsed: Boolean(m.trialUsed),
      createdAt: m.createdAt,
    })),
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

export async function getAdminMerchantDetailService(merchantId: string) {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(merchantId)) {
    throw new AppError("Invalid merchant ID format", 400);
  }

  const merchant = await Merchant.findById(merchantId).lean();
  if (!merchant) {
    throw new AppError("Merchant not found.", 404);
  }

  const [user, rawDocs, orders, payments, auditLogs, settings] = await Promise.all([
    User.findById(merchant.userId)
      .select("email status lastLoginAt createdAt")
      .lean(),
    MerchantDocument.find({ merchantId: merchant._id }).lean(),
    Order.find({ merchantId: merchant._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Payment.find({ merchantId: merchant._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    AuditLog.find({
      entityType: "Merchant",
      entityId: merchant._id.toString(),
    })
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
    Settings.findOne({ key: "global" }).lean(),
  ]);

  const documents = await Promise.all(
    rawDocs.map(async (doc) => {
      const signedUrl = await getSignedDocumentUrl(doc.cloudinaryPublicId, 300);
      return {
        id: doc._id.toString(),
        type: doc.type,
        status: doc.status,
        mimeType: doc.mimeType,
        size: doc.size,
        reviewNote: doc.reviewNote,
        signedUrl,
        createdAt: doc.createdAt,
      };
    })
  );

  // MOQ rules applicable now
  const firstOrderMin = settings?.firstOrderMinQty || 50;
  const repeatOrderMin = settings?.repeatOrderMinQty || 100;
  const applicableMoq =
    (merchant.completedOrderCount || 0) === 0 ? firstOrderMin : repeatOrderMin;

  return {
    merchant: {
      ...merchant,
      id: merchant._id.toString(),
      _id: undefined,
      applicableMoq,
      completedOrderCount: merchant.completedOrderCount || 0,
      trialUsed: Boolean(merchant.trialUsed),
    },
    user,
    documents,
    recentOrders: orders.map((o) => ({
      id: o._id.toString(),
      orderNo: o.orderNo,
      status: o.status,
      paymentStatus: o.paymentStatus,
      grandTotalPaise: o.grandTotalPaise,
      createdAt: o.createdAt,
    })),
    recentPayments: payments.map((p) => ({
      id: p._id.toString(),
      amountPaise: p.amountPaise,
      type: p.type,
      status: p.status,
      createdAt: p.createdAt,
    })),
    auditLogs: auditLogs.map((a) => maskSensitiveAuditData(a)),
  };
}

export async function reviewMerchantActionService({
  merchantId,
  action,
  reason,
  adminId,
  ip,
}: {
  merchantId: string;
  action: "approve" | "reject" | "needs_info";
  reason?: string;
  adminId: string;
  ip?: string;
}) {
  await connectToDatabase();

  const merchant = await Merchant.findById(merchantId);
  if (!merchant) {
    throw new AppError("Merchant not found.", 404);
  }

  const beforeSnapshot = {
    status: merchant.status,
    merchantCode: merchant.merchantCode,
    reviewNote: merchant.reviewNote,
  };

  let session: mongoose.ClientSession | null = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
  } catch {
    session = null;
  }

  try {
    let merchantCode = merchant.merchantCode;

    if (action === "approve") {
      if (!merchantCode) {
        merchantCode = await generateMerchantCode(session || undefined);
      }
      merchant.merchantCode = merchantCode;
      merchant.status = "approved";
      merchant.reviewNote = reason || "Approved by Administrator";
      merchant.reviewedBy = new mongoose.Types.ObjectId(adminId);
      merchant.reviewedAt = new Date();

      await merchant.save(session ? { session } : {});
      await MerchantDocument.updateMany(
        { merchantId: merchant._id },
        { $set: { status: "verified" } },
        session ? { session } : {}
      );
    } else if (action === "reject") {
      merchant.status = "rejected";
      merchant.reviewNote = reason;
      merchant.reviewedBy = new mongoose.Types.ObjectId(adminId);
      merchant.reviewedAt = new Date();
      await merchant.save(session ? { session } : {});

      // Invalidate existing sessions for rejected merchant
      const merchantUser = await User.findById(merchant.userId);
      if (merchantUser) {
        merchantUser.tokenVersion = (merchantUser.tokenVersion || 0) + 1;
        await merchantUser.save(session ? { session } : {});
      }
    } else if (action === "needs_info") {
      merchant.status = "needs_info";
      merchant.reviewNote = reason;
      merchant.reviewedBy = new mongoose.Types.ObjectId(adminId);
      merchant.reviewedAt = new Date();
      await merchant.save(session ? { session } : {});
    }

    // Record Audit Log inside transaction
    await logAudit(
      {
        actorId: adminId,
        actorRole: "admin",
        action: `MERCHANT_${action.toUpperCase()}`,
        entityType: "Merchant",
        entityId: merchant._id.toString(),
        before: beforeSnapshot,
        after: {
          status: merchant.status,
          merchantCode: merchant.merchantCode,
          reviewNote: merchant.reviewNote,
        },
        reason,
        ip,
      },
      session || undefined
    );

    if (session) {
      await session.commitTransaction();
    }

    // Trigger Notification Emails post-commit
    if (action === "approve") {
      await sendMerchantApprovalEmail(
        merchant.businessEmail,
        merchant.businessName,
        merchant.merchantCode!
      );
    } else {
      const statusMapped = action === "reject" ? "rejected" : "needs_info";
      await sendMerchantStatusEmail(
        merchant.businessEmail,
        merchant.businessName,
        statusMapped,
        reason || ""
      );
    }

    return {
      success: true,
      status: merchant.status,
      merchantCode: merchant.merchantCode,
    };
  } catch (error) {
    if (session) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    if (session) {
      session.endSession();
    }
  }
}

export async function reviewMerchantDocumentService({
  documentId,
  status,
  reviewNote,
  adminId,
  ip,
}: {
  documentId: string;
  status: "verified" | "rejected";
  reviewNote?: string;
  adminId: string;
  ip?: string;
}) {
  await connectToDatabase();

  const doc = await MerchantDocument.findById(documentId);
  if (!doc) {
    throw new AppError("Document not found", 404);
  }

  const before = { status: doc.status, reviewNote: doc.reviewNote };
  doc.status = status;
  doc.reviewNote = reviewNote;
  await doc.save();

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: `DOCUMENT_${status.toUpperCase()}`,
    entityType: "MerchantDocument",
    entityId: doc._id.toString(),
    before,
    after: { status: doc.status, reviewNote: doc.reviewNote },
    reason: reviewNote,
    ip,
  });

  return { success: true, status: doc.status };
}

// ============================================================================
// 3. DUAL-CONTROL APPROVAL WORKFLOWS
// ============================================================================

export async function createApprovalRequestService(params: {
  type: ApprovalRequestType;
  payload: Record<string, unknown>;
  requestedBy: string;
  ip?: string;
}) {
  await connectToDatabase();

  const { type, payload, requestedBy, ip } = params;

  if (type === "manual_payment") {
    const utr = (payload.utr as string)?.trim();
    if (!utr || utr.length < 4) {
      throw new AppError("Valid Reference/UTR number is mandatory for manual payment approval.", 400);
    }

    // Check UTR duplicate in payments or existing pending/approved approval requests
    const existingPayment = await Payment.findOne({ utr, type: "manual" });
    if (existingPayment) {
      throw new AppError(`UTR ${utr} has already been recorded for a previous payment.`, 409);
    }

    const existingRequest = await ApprovalRequest.findOne({
      "payload.utr": utr,
      type: "manual_payment",
      status: { $in: ["pending", "approved"] },
    });
    if (existingRequest) {
      throw new AppError(`An approval request with UTR ${utr} is already pending or approved.`, 409);
    }
  }

  const request = await ApprovalRequest.create({
    type,
    payload,
    requestedBy: new mongoose.Types.ObjectId(requestedBy),
    status: "pending",
  });

  await logAudit({
    actorId: requestedBy,
    actorRole: "admin",
    action: "APPROVAL_REQUEST_CREATED",
    entityType: "ApprovalRequest",
    entityId: request._id.toString(),
    after: { type, payload, status: "pending" },
    ip,
  });

  // Best-effort notification email to approvers
  try {
    const approverAdmins = await User.find({
      role: "admin",
      status: "active",
      _id: { $ne: new mongoose.Types.ObjectId(requestedBy) },
    }).select("email").lean();

    const emails = approverAdmins.map((a) => a.email).filter(Boolean);
    if (emails.length > 0) {
      await sendEmail({
        to: emails[0],
        subject: `New Approval Request: ${type.replace("_", " ").toUpperCase()} | EYEOPSY`,
        html: `
          <div style="font-family: sans-serif; padding: 20px;">
            <h2>Action Required: Dual-Control Approval</h2>
            <p>A new approval request of type <strong>${type}</strong> was submitted by an administrator.</p>
            <p>Please review and approve or reject it from your Admin Portal.</p>
            <p><a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/admin/approvals">View Approval Queue</a></p>
          </div>
        `,
      });
    }
  } catch (err) {
    console.error("[Email Error]: Failed to notify approvers", err);
  }

  return request;
}

export async function listApprovalRequestsService(params: {
  status?: string;
  type?: string;
  page?: number;
  limit?: number;
}) {
  await connectToDatabase();

  const { status, type, page = 1, limit = 20 } = params;
  const filter: Record<string, unknown> = {};

  if (status && status !== "all") filter.status = status;
  if (type && type !== "all") filter.type = type;

  const safeLimit = Math.min(Math.max(1, limit), 100);
  const skip = (Math.max(1, page) - 1) * safeLimit;

  const [requests, total] = await Promise.all([
    ApprovalRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate("requestedBy", "email adminRole")
      .populate("decidedBy", "email adminRole")
      .lean(),
    ApprovalRequest.countDocuments(filter),
  ]);

  return {
    requests: requests.map((r) => ({
      id: r._id.toString(),
      type: r.type,
      status: r.status,
      payload: r.payload,
      requestedBy: r.requestedBy,
      decidedBy: r.decidedBy,
      decisionReason: r.decisionReason,
      decidedAt: r.decidedAt,
      executionError: r.executionError,
      createdAt: r.createdAt,
    })),
    pagination: {
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

export async function decideApprovalRequestService(params: {
  requestId: string;
  action: "approve" | "reject";
  reason: string;
  decidedByAdminId: string;
  ip?: string;
}) {
  await connectToDatabase();

  const { requestId, action, reason, decidedByAdminId, ip } = params;

  if (!mongoose.Types.ObjectId.isValid(requestId)) {
    throw new AppError("Invalid request ID format", 400);
  }

  const approval = await ApprovalRequest.findById(requestId);
  if (!approval) {
    throw new AppError("Approval request not found", 404);
  }

  if (approval.status !== "pending") {
    throw new AppError(`Approval request has already been ${approval.status}`, 400);
  }

  // Dual-control enforcement: Self-approval is strictly forbidden
  if (approval.requestedBy.toString() === decidedByAdminId.toString()) {
    throw new AppError(
      "Self-approval is forbidden. A different administrator must approve this request.",
      403
    );
  }

  if (action === "reject") {
    approval.status = "rejected";
    approval.decidedBy = new mongoose.Types.ObjectId(decidedByAdminId);
    approval.decisionReason = reason;
    approval.decidedAt = new Date();
    await approval.save();

    await logAudit({
      actorId: decidedByAdminId,
      actorRole: "admin",
      action: "APPROVAL_REQUEST_REJECTED",
      entityType: "ApprovalRequest",
      entityId: approval._id.toString(),
      before: { status: "pending" },
      after: { status: "rejected", decisionReason: reason },
      reason,
      ip,
    });

    return { success: true, status: "rejected" };
  }

  // Action is 'approve' -> Execute the underlying operation
  let executionResult: Record<string, unknown> = {};

  try {
    if (approval.type === "manual_payment") {
      const payload = approval.payload as {
        orderId: string;
        amountPaise: number;
        method: string;
        utr: string;
        reason: string;
      };

      const payment = await recordManualPayment({
        orderId: payload.orderId,
        amountPaise: payload.amountPaise,
        method: payload.method,
        reason: `${payload.reason} (Approved by admin: ${decidedByAdminId})`,
        adminId: decidedByAdminId,
        ip,
      });

      // Update UTR on payment document
      await Payment.findByIdAndUpdate(payment._id, { $set: { utr: payload.utr } });
      executionResult = { paymentId: payment._id.toString() };
    } else if (approval.type === "refund") {
      const payload = approval.payload as {
        orderId: string;
        amountPaise: number;
        reason: string;
      };

      const refundRes = await processOrderRefund({
        orderId: payload.orderId,
        amountPaise: payload.amountPaise,
        reason: `${payload.reason} (Approved by admin: ${decidedByAdminId})`,
        adminId: decidedByAdminId,
        ip,
      });

      executionResult = { creditNoteNo: refundRes.creditNoteNo };
    } else if (approval.type === "stock_adjustment") {
      const payload = approval.payload as {
        productId: string;
        variantSku: string;
        qty: number;
        type: "adjustment" | "receipt" | "damaged";
        reason: string;
      };

      await addStockReceiptOrAdjustment({
        productId: payload.productId,
        variantSku: payload.variantSku,
        qty: payload.qty,
        type: payload.type === "receipt" ? "receipt" : "adjustment",
        reason: `${payload.reason} (Dual-control approved by admin: ${decidedByAdminId})`,
        actorId: decidedByAdminId,
      });

      executionResult = { stockAdjusted: payload.qty };
    }

    approval.status = "approved";
    approval.decidedBy = new mongoose.Types.ObjectId(decidedByAdminId);
    approval.decisionReason = reason;
    approval.decidedAt = new Date();
    approval.executionResult = executionResult;
    await approval.save();

    await logAudit({
      actorId: decidedByAdminId,
      actorRole: "admin",
      action: "APPROVAL_REQUEST_APPROVED",
      entityType: "ApprovalRequest",
      entityId: approval._id.toString(),
      before: { status: "pending" },
      after: {
        status: "approved",
        requestedBy: approval.requestedBy.toString(),
        decidedBy: decidedByAdminId,
        decisionReason: reason,
        executionResult,
      },
      reason,
      ip,
    });

    return { success: true, status: "approved", executionResult };
  } catch (err: unknown) {
    approval.executionError = (err as Error).message || "Execution failed";
    await approval.save();
    throw err;
  }
}

// ============================================================================
// 4. ADMIN USERS MANAGEMENT (SUPER_ADMIN ONLY)
// ============================================================================

export async function listAdminUsersService() {
  await connectToDatabase();

  const admins = await User.find({ role: "admin" })
    .select("email adminRole status lastLoginAt createdAt tokenVersion forcePasswordReset")
    .sort({ createdAt: -1 })
    .lean();

  return admins.map((a) => ({
    id: a._id.toString(),
    email: a.email,
    adminRole: a.adminRole || "super_admin",
    status: a.status,
    lastLoginAt: a.lastLoginAt,
    createdAt: a.createdAt,
    forcePasswordReset: Boolean(a.forcePasswordReset),
  }));
}

export async function createAdminUserService(params: {
  email: string;
  adminRole: AdminRole;
  tempPassword: string;
  createdByAdminId: string;
  ip?: string;
}) {
  await connectToDatabase();

  const { email, adminRole, tempPassword, createdByAdminId, ip } = params;

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new AppError("A user with this email address already exists.", 409);
  }

  const passwordHash = await hashPassword(tempPassword);

  const newUser = await User.create({
    email: email.toLowerCase().trim(),
    passwordHash,
    role: "admin",
    adminRole,
    status: "active",
    forcePasswordReset: true,
  });

  await logAudit({
    actorId: createdByAdminId,
    actorRole: "admin",
    action: "ADMIN_USER_CREATED",
    entityType: "User",
    entityId: newUser._id.toString(),
    after: { email: newUser.email, adminRole, status: "active" },
    ip,
  });

  return {
    id: newUser._id.toString(),
    email: newUser.email,
    adminRole: newUser.adminRole,
  };
}

export async function updateAdminUserRoleService(params: {
  targetUserId: string;
  newRole: AdminRole;
  updatedByAdminId: string;
  ip?: string;
}) {
  await connectToDatabase();

  const { targetUserId, newRole, updatedByAdminId, ip } = params;

  const target = await User.findById(targetUserId);
  if (!target || target.role !== "admin") {
    throw new AppError("Admin user not found.", 404);
  }

  // Prevent removing the last super_admin
  if (target.adminRole === "super_admin" && newRole !== "super_admin") {
    const superAdminCount = await User.countDocuments({
      role: "admin",
      adminRole: "super_admin",
      status: "active",
    });
    if (superAdminCount <= 1) {
      throw new AppError("Cannot change role. At least one active super_admin must remain.", 400);
    }
  }

  const beforeRole = target.adminRole;
  target.adminRole = newRole;
  target.tokenVersion = (target.tokenVersion || 0) + 1; // Invalidate sessions to refresh permissions
  await target.save();

  await logAudit({
    actorId: updatedByAdminId,
    actorRole: "admin",
    action: "ADMIN_ROLE_UPDATED",
    entityType: "User",
    entityId: target._id.toString(),
    before: { adminRole: beforeRole },
    after: { adminRole: newRole },
    ip,
  });

  return { success: true, adminRole: target.adminRole };
}

export async function toggleAdminUserStatusService(params: {
  targetUserId: string;
  status: "active" | "suspended";
  updatedByAdminId: string;
  ip?: string;
}) {
  await connectToDatabase();

  const { targetUserId, status, updatedByAdminId, ip } = params;

  const target = await User.findById(targetUserId);
  if (!target || target.role !== "admin") {
    throw new AppError("Admin user not found.", 404);
  }

  // Prevent deactivating the last active super_admin
  if (target.adminRole === "super_admin" && status === "suspended") {
    const activeSuperAdmins = await User.countDocuments({
      role: "admin",
      adminRole: "super_admin",
      status: "active",
    });
    if (activeSuperAdmins <= 1) {
      throw new AppError("Cannot suspend the only remaining active super_admin.", 400);
    }
  }

  const beforeStatus = target.status;
  target.status = status;
  target.tokenVersion = (target.tokenVersion || 0) + 1; // Force immediate logout
  await target.save();

  await logAudit({
    actorId: updatedByAdminId,
    actorRole: "admin",
    action: `ADMIN_USER_${status.toUpperCase()}`,
    entityType: "User",
    entityId: target._id.toString(),
    before: { status: beforeStatus },
    after: { status },
    ip,
  });

  return { success: true, status: target.status };
}

// ============================================================================
// 5. AUDIT LOGS QUERY SERVICE (READ-ONLY)
// ============================================================================

export async function queryAuditLogsService(params: {
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  cursor?: string;
}) {
  await connectToDatabase();

  const { actorId, action, entityType, entityId, search, startDate, endDate, cursor } = params;
  const limit = Math.min(Math.max(1, params.limit || 20), 100);

  const filter: Record<string, unknown> = {};

  if (actorId) filter.actorId = actorId;
  if (action) filter.action = action;
  if (entityType) filter.entityType = entityType;
  if (entityId) filter.entityId = entityId;

  if (search && search.trim()) {
    const escaped = escapeRegex(search, 100);
    filter.reason = new RegExp(escaped, "i");
  }

  if (startDate || endDate) {
    const dateFilter: Record<string, Date> = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);
    filter.createdAt = dateFilter;
  }

  if (cursor && mongoose.Types.ObjectId.isValid(cursor)) {
    filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
  }

  const logs = await AuditLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit + 1)
    .lean();

  const hasNextPage = logs.length > limit;
  const items = hasNextPage ? logs.slice(0, limit) : logs;
  const nextCursor = hasNextPage ? items[items.length - 1]._id.toString() : null;

  return {
    logs: items.map((l) => ({
      id: l._id.toString(),
      actorId: l.actorId,
      actorRole: l.actorRole,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      before: maskSensitiveAuditData(l.before),
      after: maskSensitiveAuditData(l.after),
      reason: l.reason,
      ip: l.ip,
      createdAt: l.createdAt,
    })),
    nextCursor,
  };
}

// ============================================================================
// 6. WEBHOOK EVENTS SERVICE
// ============================================================================

export async function listWebhookEventsService(params: {
  status?: string;
  type?: string;
  page?: number;
  limit?: number;
}) {
  await connectToDatabase();

  const { status, type, page = 1, limit = 20 } = params;
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const skip = (Math.max(1, page) - 1) * safeLimit;

  const filter: Record<string, unknown> = {};
  if (status && status !== "all") filter.status = status;
  if (type && type !== "all") filter.type = type;

  const [events, total] = await Promise.all([
    WebhookEvent.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    WebhookEvent.countDocuments(filter),
  ]);

  return {
    events: events.map((e) => ({
      id: e._id.toString(),
      eventId: e.eventId,
      type: e.type,
      status: e.status || "success",
      error: e.error,
      orderId: e.orderId?.toString(),
      orderNo: e.orderNo,
      attempts: e.attempts || 1,
      processedAt: e.processedAt,
      createdAt: e.createdAt,
    })),
    pagination: {
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

export async function retryWebhookEventService(params: {
  eventId: string;
  adminId: string;
  ip?: string;
}) {
  await connectToDatabase();

  const { eventId, adminId, ip } = params;

  const event = await WebhookEvent.findOne({ eventId });
  if (!event) {
    throw new AppError("Webhook event not found", 404);
  }

  // If raw payload is saved, re-process through handleRazorpayWebhook
  if (event.payload) {
    const rawBody = typeof event.payload === "string" ? event.payload : JSON.stringify(event.payload);
    await handleRazorpayWebhook(rawBody, "manual-retry-signature", event.eventId);
  }

  event.attempts = (event.attempts || 1) + 1;
  event.lastAttemptAt = new Date();
  event.status = "success";
  event.error = undefined;
  await event.save();

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "WEBHOOK_EVENT_RETRIED",
    entityType: "WebhookEvent",
    entityId: event._id.toString(),
    reason: `Manual retry by admin ${adminId}`,
    ip,
  });

  return { success: true, eventId: event.eventId };
}

// ============================================================================
// 7. REPORTS GENERATION (ACCOUNTANT-READY)
// ============================================================================

export async function generateAdminReportsService(params: {
  type: "sales_register" | "gst_summary" | "payments_refunds" | "outstanding" | "stock_valuation";
  startDate?: string;
  endDate?: string;
}) {
  await connectToDatabase();

  const { type, startDate, endDate } = params;
  const dateFilter: Record<string, Date> = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);

  const hasDateFilter = Object.keys(dateFilter).length > 0;

  if (type === "sales_register") {
    const query: Record<string, unknown> = {};
    if (hasDateFilter) query.createdAt = dateFilter;

    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .populate("merchantId", "businessName gstin")
      .lean();

    let totalTaxablePaise = 0;
    let totalCgstPaise = 0;
    let totalSgstPaise = 0;
    let totalIgstPaise = 0;
    let totalGrandPaise = 0;

    const rows = invoices.map((inv) => {
      const taxable = inv.immutableSnapshot?.subtotalPaise || 0;
      const cgst = inv.immutableSnapshot?.cgstTotalPaise || 0;
      const sgst = inv.immutableSnapshot?.sgstTotalPaise || 0;
      const igst = inv.immutableSnapshot?.igstTotalPaise || 0;
      const grand = inv.immutableSnapshot?.grandTotalPaise || 0;

      totalTaxablePaise += taxable;
      totalCgstPaise += cgst;
      totalSgstPaise += sgst;
      totalIgstPaise += igst;
      totalGrandPaise += grand;

      const merchant = inv.merchantId as unknown as { businessName?: string; gstin?: string };

      return {
        id: inv._id.toString(),
        invoiceNo: inv.invoiceNo,
        orderNo: inv.orderId?.toString() || inv.invoiceNo,
        date: inv.createdAt,
        type: inv.type,
        merchantName: merchant?.businessName || "Unknown",
        gstin: merchant?.gstin || "URP",
        taxablePaise: taxable,
        cgstPaise: cgst,
        sgstPaise: sgst,
        igstPaise: igst,
        grandTotalPaise: grand,
      };
    });

    return {
      type,
      summary: {
        totalTaxablePaise,
        totalCgstPaise,
        totalSgstPaise,
        totalIgstPaise,
        totalGrandPaise,
        count: rows.length,
      },
      rows,
    };
  }

  if (type === "gst_summary") {
    const query: Record<string, unknown> = {};
    if (hasDateFilter) query.createdAt = dateFilter;

    const invoices = await Invoice.find(query).lean();

    // Group by HSN and GST Rate
    const gstMap = new Map<string, {
      hsn: string;
      ratePercent: number;
      taxablePaise: number;
      cgstPaise: number;
      sgstPaise: number;
      igstPaise: number;
      totalTaxPaise: number;
    }>();

    for (const inv of invoices) {
      for (const line of inv.immutableSnapshot?.lines || []) {
        const key = `${line.hsn || "33079090"}_${line.gstRatePercent || 18}`;
        let entry = gstMap.get(key);
        if (!entry) {
          entry = {
            hsn: line.hsn || "33079090",
            ratePercent: line.gstRatePercent || 18,
            taxablePaise: 0,
            cgstPaise: 0,
            sgstPaise: 0,
            igstPaise: 0,
            totalTaxPaise: 0,
          };
          gstMap.set(key, entry);
        }

        entry.taxablePaise += line.taxableValuePaise || 0;
        entry.cgstPaise += line.cgstPaise || 0;
        entry.sgstPaise += line.sgstPaise || 0;
        entry.igstPaise += line.igstPaise || 0;
        entry.totalTaxPaise += (line.cgstPaise || 0) + (line.sgstPaise || 0) + (line.igstPaise || 0);
      }
    }

    const rows = Array.from(gstMap.values());
    const totalTaxable = rows.reduce((s, r) => s + r.taxablePaise, 0);
    const totalTax = rows.reduce((s, r) => s + r.totalTaxPaise, 0);

    return {
      type,
      summary: { totalTaxablePaise: totalTaxable, totalTaxPaise: totalTax },
      rows,
    };
  }

  if (type === "payments_refunds") {
    const query: Record<string, unknown> = {};
    if (hasDateFilter) query.createdAt = dateFilter;

    const payments = await Payment.find(query)
      .sort({ createdAt: -1 })
      .populate("merchantId", "businessName")
      .populate("orderId", "orderNo")
      .lean();

    let totalCollectedPaise = 0;
    let totalRefundedPaise = 0;

    const rows = payments.map((p) => {
      if (p.type === "refund" && p.status === "refunded") {
        totalRefundedPaise += p.amountPaise;
      } else if (p.status === "captured") {
        totalCollectedPaise += p.amountPaise;
      }

      const merchant = p.merchantId as unknown as { businessName?: string };
      const order = p.orderId as unknown as { orderNo?: string };

      return {
        id: p._id.toString(),
        type: p.type,
        status: p.status,
        method: p.method || "razorpay",
        utr: p.utr,
        amountPaise: p.amountPaise,
        merchantName: merchant?.businessName || "Unknown",
        orderNo: order?.orderNo || "N/A",
        date: p.createdAt,
      };
    });

    return {
      type,
      summary: {
        totalCollectedPaise,
        totalRefundedPaise,
        netCollectedPaise: totalCollectedPaise - totalRefundedPaise,
        count: rows.length,
      },
      rows,
    };
  }

  if (type === "outstanding") {
    const merchants = await Merchant.find({ status: "approved" }).lean();
    const rows = await Promise.all(
      merchants.map(async (m) => {
        const [orders, payments] = await Promise.all([
          Order.find({ merchantId: m._id, status: { $ne: "cancelled" } })
            .select("grandTotalPaise")
            .lean(),
          Payment.find({
            merchantId: m._id,
            status: "captured",
          })
            .select("amountPaise")
            .lean(),
        ]);

        const totalInvoicedPaise = orders.reduce((s, o) => s + o.grandTotalPaise, 0);
        const totalPaidPaise = payments.reduce((s, p) => s + p.amountPaise, 0);
        const balancePaise = Math.max(0, totalInvoicedPaise - totalPaidPaise);

        return {
          merchantId: m._id.toString(),
          businessName: m.businessName,
          merchantCode: m.merchantCode,
          totalInvoicedPaise,
          totalPaidPaise,
          balancePaise,
        };
      })
    );

    const totalOutstandingPaise = rows.reduce((s, r) => s + r.balancePaise, 0);

    return {
      type,
      summary: { totalOutstandingPaise, merchantCount: rows.length },
      rows,
    };
  }

  if (type === "stock_valuation") {
    const [summaries, products] = await Promise.all([
      StockSummary.find().lean(),
      Product.find().lean(),
    ]);

    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    let totalValuationPaise = 0;
    let totalAvailableUnits = 0;

    const rows = summaries.map((s) => {
      const product = productMap.get(s.productId.toString());
      const variant = product?.variants.find((v) => v.variantSku === s.variantSku);
      const unitPricePaise = variant?.merchantPricePaise || variant?.retailPricePaise || 0;
      const valuationPaise = s.available * unitPricePaise;

      totalValuationPaise += valuationPaise;
      totalAvailableUnits += s.available;

      return {
        variantSku: s.variantSku,
        productName: product?.name || s.variantSku,
        available: s.available,
        reserved: s.reserved,
        damaged: s.damaged,
        unitPricePaise,
        valuationPaise,
      };
    });

    return {
      type,
      summary: { totalValuationPaise, totalAvailableUnits, skuCount: rows.length },
      rows,
    };
  }

  throw new AppError("Invalid report type specified", 400);
}
