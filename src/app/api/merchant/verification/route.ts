import { NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { withApiErrors, AppError } from "@/server/lib/errors";

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  if (!session || session.role !== "merchant") {
    throw new AppError("Unauthorized: Merchant access required", 401);
  }

  await connectToDatabase();
  const merchant = await Merchant.findOne({ userId: session.userId }).lean();
  if (!merchant) {
    throw new AppError("Merchant profile not found", 404);
  }

  const docs = await MerchantDocument.find({ merchantId: merchant._id })
    .select("type mimeType size status reviewNote createdAt updatedAt")
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({
    merchant: {
      id: merchant._id.toString(),
      applicationId: merchant.applicationId,
      merchantCode: merchant.merchantCode || null,
      businessName: merchant.businessName,
      businessType: merchant.businessType,
      businessEmail: merchant.businessEmail,
      mobile: merchant.mobile,
      gstin: merchant.gstin || null,
      pan: merchant.pan || null,
      status: merchant.status,
      reviewNote: merchant.reviewNote || null,
      reviewedAt: merchant.reviewedAt || null,
      createdAt: merchant.createdAt,
    },
    documents: docs.map((d) => ({
      id: d._id.toString(),
      type: d.type,
      mimeType: d.mimeType,
      size: d.size,
      status: d.status,
      reviewNote: d.reviewNote || null,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    })),
  });
});
