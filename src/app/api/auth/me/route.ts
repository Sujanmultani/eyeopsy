import { NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { User } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";
import { withApiErrors, AppError } from "@/server/lib/errors";

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  if (!session) {
    throw new AppError("Unauthorized session. Please sign in.", 401);
  }

  await connectToDatabase();
  const user = await User.findById(session.userId).select("-passwordHash");
  if (!user || user.status !== "active") {
    throw new AppError("Unauthorized session. Please sign in.", 401);
  }

  // Verify token version for revoked sessions
  if ((user.tokenVersion || 0) !== session.tokenVersion) {
    throw new AppError("Session expired or revoked. Please sign in again.", 401);
  }

  let merchant = null;
  if (user.role === "merchant") {
    merchant = await Merchant.findOne({ userId: user._id });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user._id.toString(),
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      status: user.status,
      merchant: merchant
        ? {
            id: merchant._id.toString(),
            applicationId: merchant.applicationId,
            merchantCode: merchant.merchantCode,
            businessName: merchant.businessName,
            businessType: merchant.businessType,
            businessEmail: merchant.businessEmail,
            mobile: merchant.mobile,
            gstin: merchant.gstin || null,
            pan: merchant.pan || null,
            address: merchant.address || null,
            authorizedPerson: merchant.authorizedPerson || null,
            status: merchant.status,
            trialUsed: merchant.trialUsed,
            reviewNote: merchant.reviewNote || null,
            reviewedAt: merchant.reviewedAt || null,
            createdAt: merchant.createdAt,
          }
        : null,
    },
  });
});
