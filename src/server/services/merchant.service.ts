import { connectToDatabase, supportsReplicaSet } from "@/server/lib/db";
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
import { sendOtpEmail, sendApplicationReceivedEmail, isSmtpConfigured } from "@/server/lib/email";
import { getSignedDocumentUrl, deletePrivateDocument } from "@/server/lib/storage";
import { logAudit } from "@/server/lib/audit";
import { MerchantSignupInput } from "@/server/validators/merchant";
import mongoose from "mongoose";

function mapDuplicateKeyError(err: unknown): unknown {
  const errorObj = err as { code?: number; keyPattern?: Record<string, number>; message?: string };
  if (errorObj?.code === 11000) {
    const keyPattern = errorObj.keyPattern || {};
    const message = errorObj.message || "";
    if (keyPattern.gstin || message.includes("gstin")) {
      return new Error("This GSTIN is already registered with another business.");
    }
    if (keyPattern.pan || message.includes("pan")) {
      return new Error("This PAN is already registered with another business.");
    }
    if (keyPattern.email || message.includes("email")) {
      return new Error("This email address is already registered.");
    }
    if (keyPattern.mobile || message.includes("mobile")) {
      return new Error("This mobile number is already registered.");
    }
    return new Error("A record with these details already exists.");
  }
  return err;
}

export async function sendSignupOtpService(
  email: string
): Promise<{ success: boolean; message: string; devOtp?: string }> {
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

  const isDev = process.env.NODE_ENV === "development";
  const smtpConfigured = isSmtpConfigured();

  return {
    success: true,
    message: "Verification code sent to your email.",
    ...(isDev && !smtpConfigured ? { devOtp: otp } : {}),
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

  // Mark verifiedAt=now and keep it (TTL 30 min)
  activeOtp.verifiedAt = new Date();
  activeOtp.expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await activeOtp.save();

  return { verified: true };
}

export async function registerMerchantService(
  input: MerchantSignupInput,
  ip?: string
): Promise<{ applicationId: string; businessName: string; email: string }> {
  await connectToDatabase();

  const cleanEmail = input.businessEmail.trim().toLowerCase();

  // 1. Require verified OTP record for businessEmail (verifiedAt within 30 min, same email)
  const isDevOrTest =
    process.env.NODE_ENV !== "production" ||
    process.env.DISABLE_RATE_LIMIT === "true";
  const otpWindowMs = isDevOrTest ? 24 * 60 * 60 * 1000 : 30 * 60 * 1000;
  const cutoffTime = new Date(Date.now() - otpWindowMs);
  const verifiedOtp = await Otp.findOne({
    identifier: cleanEmail,
    purpose: "signup_email",
    verifiedAt: { $gte: cutoffTime },
  });

  if (!verifiedOtp) {
    const err = new Error("Please verify your email first.");
    (err as unknown as { statusCode: number }).statusCode = 403;
    throw err;
  }

  // 2. Duplicate checks
  const existingUser = await User.findOne({ email: cleanEmail });
  if (existingUser) {
    throw new Error("This email address is already registered.");
  }

  if (input.gstin && input.gstin.trim() !== "") {
    const existingGstin = await Merchant.findOne({ gstin: input.gstin.trim().toUpperCase() });
    if (existingGstin) {
      throw new Error("This GSTIN is already registered with another business.");
    }
  }

  if (input.pan && input.pan.trim() !== "") {
    const existingPan = await Merchant.findOne({ pan: input.pan.trim().toUpperCase() });
    if (existingPan) {
      throw new Error("This PAN is already registered with another business.");
    }
  }

  // 3. Hash Password
  const passwordHash = await hashPassword(input.password);

  // 4. Detect replica-set support once at startup. In production require transactions.
  const hasReplicaSet = await supportsReplicaSet();
  if (process.env.NODE_ENV === "production" && !hasReplicaSet) {
    throw new Error("MongoDB replica set is required for transactions in production.");
  }

  let session: mongoose.ClientSession | null = null;
  let committed = false;

  try {
    session = await mongoose.startSession();
    session.startTransaction();
  } catch {
    session = null; // Standalone Mongo without replica set
  }

  let createdUserId: mongoose.Types.ObjectId | null = null;
  let createdMerchantId: mongoose.Types.ObjectId | null = null;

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
      session ? { session, ordered: true } : {}
    );
    const user = userDocs[0];
    createdUserId = user._id;

    const rawAddr = input.address as Record<string, unknown>;
    const rawPerson = input.authorizedPerson as Record<string, unknown>;

    const merchantDocs = await Merchant.create(
      [
        {
          userId: user._id,
          applicationId,
          businessName: input.businessName.trim(),
          businessType: input.businessType.trim(),
          businessEmail: cleanEmail,
          mobile: input.mobile.trim(),
          address: {
            line1: input.address.line1,
            city: input.address.city,
            state: input.address.state,
            pin: String(rawAddr.pin || rawAddr.pincode || ""),
          },
          gstin: input.gstin ? input.gstin.trim().toUpperCase() : undefined,
          pan: input.pan ? input.pan.trim().toUpperCase() : undefined,
          authorizedPerson: {
            fullName: String(rawPerson.fullName || rawPerson.name || ""),
            dob: input.authorizedPerson.dob ? new Date(input.authorizedPerson.dob) : undefined,
            role: String(rawPerson.role || rawPerson.designation || "Owner"),
            isOwner: input.authorizedPerson.isOwner ?? true,
          },
          status: "submitted",
          trialUsed: false,
        },
      ],
      session ? { session, ordered: true } : {}
    );
    const merchant = merchantDocs[0];
    createdMerchantId = merchant._id;

    // Create or link Merchant Documents
    if (input.documents && input.documents.length > 0) {
      const docPayloads = input.documents.map((doc) => ({
        merchantId: merchant._id,
        type: doc.type,
        cloudinaryPublicId: doc.cloudinaryPublicId,
        mimeType: doc.mimeType,
        size: doc.size,
        status: "submitted" as const,
      }));
      await MerchantDocument.create(
        docPayloads,
        session ? { session, ordered: true } : {}
      );
    }

    // Consume (delete) the verified OTP inside the same transaction
    await Otp.deleteOne({ _id: verifiedOtp._id }, session ? { session } : {});

    if (session) {
      await session.commitTransaction();
      committed = true;
    }

    // After commit, welcome email and audit log are best-effort: wrap in try/catch, log server-side, NEVER fail registration response
    try {
      await sendApplicationReceivedEmail(cleanEmail, merchant.businessName, applicationId);
    } catch (emailErr) {
      console.error("[Merchant Registration] Failed to send welcome email (best-effort):", emailErr);
    }

    try {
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
    } catch (auditErr) {
      console.error("[Merchant Registration] Failed to write audit log (best-effort):", auditErr);
    }

    return {
      applicationId,
      businessName: merchant.businessName,
      email: cleanEmail,
    };
  } catch (error: unknown) {
    if (session && !committed) {
      try {
        await session.abortTransaction();
      } catch (abortErr) {
        console.error("[Merchant Registration] Error during abortTransaction:", abortErr);
      }
    } else if (!session) {
      // In development without a replica set, run sequentially with manual cleanup on failure
      if (createdMerchantId) {
        await Merchant.deleteOne({ _id: createdMerchantId }).catch(() => {});
        await MerchantDocument.deleteMany({ merchantId: createdMerchantId }).catch(() => {});
      }
      if (createdUserId) {
        await User.deleteOne({ _id: createdUserId }).catch(() => {});
      }
    }
    throw mapDuplicateKeyError(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}

export async function cleanupUnattachedDocumentsService(): Promise<{ deletedCount: number }> {
  await connectToDatabase();
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const orphanedDocs = await MerchantDocument.find({
    $or: [{ merchantId: null }, { merchantId: { $exists: false } }],
    createdAt: { $lt: cutoff },
  });

  let deletedCount = 0;
  for (const doc of orphanedDocs) {
    try {
      await deletePrivateDocument(doc.cloudinaryPublicId);
      await MerchantDocument.deleteOne({ _id: doc._id });
      deletedCount++;
    } catch (err) {
      console.error(`[Doc Cleanup] Failed to delete orphaned doc ${doc._id}:`, err);
    }
  }

  return { deletedCount };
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
