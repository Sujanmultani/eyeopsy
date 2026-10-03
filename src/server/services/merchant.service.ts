import { connectToDatabase } from "@/server/lib/db";
import { User } from "@/server/models/User";
import { Merchant, IMerchant } from "@/server/models/Merchant";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { Otp } from "@/server/models/Otp";
import {
  hashPassword,
  generate6DigitOtp,
  hashOtp,
  compareOtp,
} from "@/server/lib/auth";
import { generateApplicationId } from "@/server/lib/counter";
import { sendOtpEmail, sendApplicationReceivedEmail } from "@/server/lib/email";
import { getSignedDocumentUrl } from "@/server/lib/storage";
import { logAudit } from "@/server/lib/audit";
import { MerchantSignupInput } from "@/server/validators/merchant";
import mongoose from "mongoose";

export async function sendSignupOtpService(email: string): Promise<{ success: boolean; message: string }> {
  await connectToDatabase();

  const cleanEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: cleanEmail });
  if (existingUser) {
    throw new Error("An account with this email address already exists.");
  }

  const otp = generate6DigitOtp();
  const codeHash = await hashOtp(otp);

  await Otp.deleteMany({ identifier: cleanEmail, purpose: "signup_email" });

  await Otp.create({
    identifier: cleanEmail,
    purpose: "signup_email",
    codeHash,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 mins
    attempts: 0,
  });

  await sendOtpEmail(cleanEmail, otp, "signup_email");

  return {
    success: true,
    message: "Verification code sent to your email.",
  };
}

export async function verifySignupOtpService(
  email: string,
  otp: string
): Promise<{ verified: boolean }> {
  await connectToDatabase();

  const cleanEmail = email.trim().toLowerCase();
  const activeOtp = await Otp.findOne({
    identifier: cleanEmail,
    purpose: "signup_email",
    expiresAt: { $gt: new Date() },
  });

  if (!activeOtp) {
    throw new Error("Verification code has expired or was not requested.");
  }

  if (activeOtp.attempts >= 5) {
    await Otp.deleteOne({ _id: activeOtp._id });
    throw new Error("Too many incorrect attempts. Please request a new code.");
  }

  const isValid = await compareOtp(otp, activeOtp.codeHash);
  if (!isValid) {
    activeOtp.attempts += 1;
    await activeOtp.save();
    throw new Error("Invalid verification code.");
  }

  await Otp.deleteOne({ _id: activeOtp._id });
  return { verified: true };
}

export async function registerMerchantService(
  input: MerchantSignupInput,
  ip?: string
): Promise<{ applicationId: string; businessName: string; email: string }> {
  await connectToDatabase();

  const cleanEmail = input.businessEmail.trim().toLowerCase();

  // 1. Duplicate checks
  const existingUser = await User.findOne({ email: cleanEmail });
  if (existingUser) {
    throw new Error("A user with this email address is already registered.");
  }

  if (input.gstin && input.gstin.trim() !== "") {
    const existingGstin = await Merchant.findOne({ gstin: input.gstin.trim().toUpperCase() });
    if (existingGstin) {
      throw new Error(`GSTIN ${input.gstin} is already registered with another business.`);
    }
  }

  if (input.pan && input.pan.trim() !== "") {
    const existingPan = await Merchant.findOne({ pan: input.pan.trim().toUpperCase() });
    if (existingPan) {
      throw new Error(`PAN ${input.pan} is already registered with another business.`);
    }
  }

  // 2. Hash Password
  const passwordHash = await hashPassword(input.password);

  // 3. Database session for atomic creation if replica set is available, or sequential rollback
  let session: mongoose.ClientSession | null = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
  } catch {
    session = null; // Standalone Mongo without replica set
  }

  try {
    const applicationId = await generateApplicationId(session || undefined);

    const userDocs = await User.create(
      [
        {
          email: cleanEmail,
          mobile: input.mobile,
          passwordHash,
          role: "merchant",
          status: "active",
        },
      ],
      session ? { session } : {}
    );
    const user = userDocs[0];

    const merchantDocs = await Merchant.create(
      [
        {
          userId: user._id,
          applicationId,
          businessName: input.businessName.trim(),
          businessType: input.businessType.trim(),
          businessEmail: cleanEmail,
          mobile: input.mobile.trim(),
          address: input.address,
          gstin: input.gstin ? input.gstin.trim().toUpperCase() : undefined,
          pan: input.pan ? input.pan.trim().toUpperCase() : undefined,
          authorizedPerson: input.authorizedPerson,
          status: "submitted",
          trialUsed: false,
        },
      ],
      session ? { session } : {}
    );
    const merchant = merchantDocs[0];

    // Create Merchant Documents
    if (input.documents && input.documents.length > 0) {
      const docPayloads = input.documents.map((doc) => ({
        merchantId: merchant._id,
        type: doc.type,
        cloudinaryPublicId: doc.cloudinaryPublicId,
        mimeType: doc.mimeType,
        size: doc.size,
        status: "submitted" as const,
      }));
      await MerchantDocument.create(docPayloads, session ? { session } : {});
    }

    if (session) {
      await session.commitTransaction();
    }

    // Send application received email
    await sendApplicationReceivedEmail(cleanEmail, merchant.businessName, applicationId);

    // Audit log
    await logAudit({
      actorId: user._id.toString(),
      actorRole: "merchant",
      action: "MERCHANT_APPLICATION_SUBMITTED",
      entityType: "Merchant",
      entityId: merchant._id.toString(),
      after: {
        applicationId,
        businessName: merchant.businessName,
        email: cleanEmail,
      },
      ip,
    });

    return {
      applicationId,
      businessName: merchant.businessName,
      email: cleanEmail,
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

export async function getMerchantByUserIdService(userId: string): Promise<IMerchant | null> {
  await connectToDatabase();
  return Merchant.findOne({ userId });
}

export async function getMerchantDocumentsService(
  merchantId: string,
  requestingUserId: string,
  requestingUserRole: string
) {
  await connectToDatabase();

  const merchant = await Merchant.findById(merchantId);
  if (!merchant) {
    throw new Error("Merchant record not found.");
  }

  // Strict ownership check: Merchant can only view their own documents
  if (requestingUserRole !== "admin" && merchant.userId.toString() !== requestingUserId) {
    throw new Error("Access denied: You are not authorized to view these documents.");
  }

  const docs = await MerchantDocument.find({ merchantId });

  // Generate signed short-lived URLs for each document
  const docsWithSignedUrls = await Promise.all(
    docs.map(async (doc) => {
      const signedUrl = await getSignedDocumentUrl(doc.cloudinaryPublicId, 300); // 5 min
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

  return docsWithSignedUrls;
}
