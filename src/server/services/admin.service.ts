import { connectToDatabase } from "@/server/lib/db";
import { Merchant, IMerchant } from "@/server/models/Merchant";
import { User } from "@/server/models/User";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { generateMerchantCode } from "@/server/lib/counter";
import {
  sendMerchantApprovalEmail,
  sendMerchantStatusEmail,
} from "@/server/lib/email";
import { getSignedDocumentUrl } from "@/server/lib/storage";
import { logAudit } from "@/server/lib/audit";
import mongoose from "mongoose";

export async function getAdminDashboardCountsService(): Promise<{
  pendingApplications: number;
  approvedMerchants: number;
  totalMerchants: number;
}> {
  await connectToDatabase();

  const [pendingApplications, approvedMerchants, totalMerchants] =
    await Promise.all([
      Merchant.countDocuments({ status: { $in: ["submitted", "under_review"] } }),
      Merchant.countDocuments({ status: "approved" }),
      Merchant.countDocuments(),
    ]);

  return {
    pendingApplications,
    approvedMerchants,
    totalMerchants,
  };
}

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
  limit = 10,
}: ListMerchantsQuery) {
  await connectToDatabase();

  const filter: Record<string, unknown> = {};

  if (status && status !== "all") {
    filter.status = status;
  }

  if (search && search.trim()) {
    const searchRegex = new RegExp(search.trim(), "i");
    filter.$or = [
      { businessName: searchRegex },
      { businessEmail: searchRegex },
      { gstin: searchRegex },
      { pan: searchRegex },
      { applicationId: searchRegex },
      { merchantCode: searchRegex },
    ];
  }

  const skip = (Math.max(1, page) - 1) * limit;

  const [merchants, total] = await Promise.all([
    Merchant.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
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
      createdAt: m.createdAt,
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getAdminMerchantDetailService(merchantId: string) {
  await connectToDatabase();

  const merchant = await Merchant.findById(merchantId).lean();
  if (!merchant) {
    throw new Error("Merchant not found.");
  }

  const [user, rawDocs] = await Promise.all([
    User.findById(merchant.userId).select("email status lastLoginAt createdAt").lean(),
    MerchantDocument.find({ merchantId: merchant._id }).lean(),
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

  return {
    merchant: {
      ...merchant,
      id: merchant._id.toString(),
      _id: undefined,
    },
    user,
    documents,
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
    throw new Error("Merchant not found.");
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
    } else if (action === "needs_info") {
      merchant.status = "needs_info";
      merchant.reviewNote = reason;
      merchant.reviewedBy = new mongoose.Types.ObjectId(adminId);
      merchant.reviewedAt = new Date();
      await merchant.save(session ? { session } : {});
    }

    if (session) {
      await session.commitTransaction();
    }

    // Trigger Notification Emails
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

    // Record Audit Log
    await logAudit({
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
    });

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
