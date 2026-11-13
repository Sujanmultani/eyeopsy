import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import {
  sendSignupOtpService,
  verifySignupOtpService,
  registerMerchantService,
} from "@/server/services/merchant.service";
import { User } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";
import { Otp } from "@/server/models/Otp";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { Counter } from "@/server/models/Counter";
import * as emailModule from "@/server/lib/email";
import * as auditModule from "@/server/lib/audit";
import { validateDocumentMagicBytes, sanitizeFilename } from "@/server/lib/document-validation";
import { normalizeIndianMobile, merchantSignupSchema } from "@/server/validators/merchant";
import { signSessionToken, verifySessionToken } from "@/server/lib/auth";

function mockQuery<T>(val: T) {
  return {
    session: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    populate: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(val),
    then: (resolve: (value: T) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve(val).then(resolve, reject),
  } as never;
}

describe("Merchant Signup Flow & Fixes (Parts 1-3, 5-7)", () => {
  let abortTransactionMock = vi.fn();
  let commitTransactionMock = vi.fn();
  let endSessionMock = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
    vi.spyOn(dbModule, "supportsReplicaSet").mockResolvedValue(true);
    vi.spyOn(auditModule, "logAudit").mockResolvedValue({} as never);
    vi.spyOn(Counter, "findOneAndUpdate").mockReturnValue(mockQuery({ seq: 1 }) as never);

    abortTransactionMock = vi.fn();
    commitTransactionMock = vi.fn();
    endSessionMock = vi.fn();

    vi.spyOn(mongoose, "startSession").mockResolvedValue({
      startTransaction: vi.fn(),
      commitTransaction: commitTransactionMock,
      abortTransaction: abortTransactionMock,
      endSession: endSessionMock,
    } as never);
  });

  const validSignupInput = {
    businessName: "Optical Express Care",
    businessType: "Optical Retail Store",
    businessEmail: "optics@expresscare.in",
    mobile: "+91 98765 43210",
    address: {
      line1: "Shop 102, Commercial Street",
      city: "Ahmedabad",
      state: "Gujarat",
      pin: "380001",
    },
    gstin: "24AAAAA0000A1Z5",
    pan: "ABCDE1234F",
    authorizedPerson: {
      fullName: "Dr. Rajesh Shah",
      role: "Proprietor",
      isOwner: true,
    },
    documents: [
      {
        type: "identity_pan" as const,
        cloudinaryPublicId: "kyc_id_pan_123",
        mimeType: "image/png",
        size: 102400,
      },
      {
        type: "udyam" as const,
        cloudinaryPublicId: "kyc_udyam_cert_789",
        mimeType: "application/pdf",
        size: 204800,
      },
      {
        type: "gst_certificate" as const,
        cloudinaryPublicId: "kyc_gst_cert_456",
        mimeType: "application/pdf",
        size: 204800,
      },
    ],
    password: "SecurePassword@2026",
    termsAccepted: true,
    privacyAccepted: true,
  };

  describe("Part 1: Server-Enforced Email Verification (Security)", () => {
    it("verifySignupOtpService must NOT delete OTP on success; marks verifiedAt and extends expiry", async () => {
      const mockOtpDoc = {
        _id: new mongoose.Types.ObjectId(),
        identifier: "optics@expresscare.in",
        purpose: "signup_email",
        codeHash: "$2a$10$abcdef1234567890abcdef1234567890abcdef1234567890abcdef12", // mock hash
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        attempts: 0,
        verifiedAt: undefined as Date | undefined,
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Otp, "findOne").mockReturnValue(mockQuery(mockOtpDoc));
      const deleteOneSpy = vi.spyOn(Otp, "deleteOne").mockResolvedValue({} as never);

      // Mock compareOtp to match
      const authLib = await import("@/server/lib/auth");
      vi.spyOn(authLib, "compareOtp").mockResolvedValue(true);

      const result = await verifySignupOtpService("optics@expresscare.in", "123456");

      expect(result.verified).toBe(true);
      expect(deleteOneSpy).not.toHaveBeenCalled();
      expect(mockOtpDoc.verifiedAt).toBeInstanceOf(Date);
      expect(mockOtpDoc.save).toHaveBeenCalled();
    });

    it("direct registration without a verified OTP record is rejected with 403", async () => {
      vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Merchant, "findOne").mockReturnValue(mockQuery(null));
      // No verified OTP found
      vi.spyOn(Otp, "findOne").mockReturnValue(mockQuery(null));

      await expect(
        registerMerchantService(validSignupInput, "127.0.0.1")
      ).rejects.toThrow("Please verify your email first.");
    });

    it("OTP verified for email A cannot be used to register email B", async () => {
      vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Merchant, "findOne").mockReturnValue(mockQuery(null));

      // Otp query checks identifier === cleanEmail ("optics@expresscare.in")
      vi.spyOn(Otp, "findOne").mockImplementation(((query: { identifier: string }) => {
        if (query.identifier === "other@domain.com") {
          return mockQuery({ _id: new mongoose.Types.ObjectId(), verifiedAt: new Date() });
        }
        return mockQuery(null);
      }) as never);

      await expect(
        registerMerchantService(validSignupInput, "127.0.0.1")
      ).rejects.toThrow("Please verify your email first.");
    });

    it("verified OTP older than 30 minutes is rejected as expired", async () => {
      vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Merchant, "findOne").mockReturnValue(mockQuery(null));

      // Otp query matches only verifiedAt >= now - 30m; if expired, returns null
      vi.spyOn(Otp, "findOne").mockReturnValue(mockQuery(null));

      await expect(
        registerMerchantService(validSignupInput, "127.0.0.1")
      ).rejects.toThrow("Please verify your email first.");
    });

    it("consumed OTP is deleted inside the transaction and cannot be reused", async () => {
      vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Merchant, "findOne").mockReturnValue(mockQuery(null));

      const otpDocId = new mongoose.Types.ObjectId();
      vi.spyOn(Otp, "findOne").mockReturnValue(
        mockQuery({ _id: otpDocId, identifier: "optics@expresscare.in", verifiedAt: new Date() })
      );
      const deleteOtpSpy = vi.spyOn(Otp, "deleteOne").mockResolvedValue({} as never);

      vi.spyOn(User, "create").mockResolvedValue([{ _id: new mongoose.Types.ObjectId() }] as never);
      vi.spyOn(Merchant, "create").mockResolvedValue([
        { _id: new mongoose.Types.ObjectId(), businessName: validSignupInput.businessName },
      ] as never);
      vi.spyOn(MerchantDocument, "create").mockResolvedValue([] as never);
      vi.spyOn(emailModule, "sendApplicationReceivedEmail").mockResolvedValue(true);

      const res = await registerMerchantService(validSignupInput, "127.0.0.1");
      expect(res.applicationId).toBeDefined();

      // Check OTP deletion was called with session
      expect(deleteOtpSpy).toHaveBeenCalledWith(
        { _id: otpDocId },
        expect.objectContaining({ session: expect.anything() })
      );
    });
  });

  describe("Part 3: Registration Reliability & Post-Commit Safety", () => {
    it("post-commit email failure does NOT abort transaction or fail registration response", async () => {
      vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Merchant, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Otp, "findOne").mockReturnValue(
        mockQuery({ _id: new mongoose.Types.ObjectId(), verifiedAt: new Date() })
      );
      vi.spyOn(Otp, "deleteOne").mockResolvedValue({} as never);

      vi.spyOn(User, "create").mockResolvedValue([{ _id: new mongoose.Types.ObjectId() }] as never);
      vi.spyOn(Merchant, "create").mockResolvedValue([
        { _id: new mongoose.Types.ObjectId(), businessName: validSignupInput.businessName },
      ] as never);
      vi.spyOn(MerchantDocument, "create").mockResolvedValue([] as never);

      // Email sending throws an error (e.g. SMTP down)
      vi.spyOn(emailModule, "sendApplicationReceivedEmail").mockRejectedValue(
        new Error("SMTP connection timeout")
      );

      const res = await registerMerchantService(validSignupInput, "127.0.0.1");

      expect(res.businessName).toBe(validSignupInput.businessName);
      expect(commitTransactionMock).toHaveBeenCalled();
      // abortTransaction must NOT be called because transaction was already committed!
      expect(abortTransactionMock).not.toHaveBeenCalled();
    });

    it("duplicate key errors (code 11000) are mapped to friendly field-specific messages", async () => {
      vi.spyOn(Otp, "findOne").mockReturnValue(
        mockQuery({ _id: new mongoose.Types.ObjectId(), verifiedAt: new Date() })
      );
      vi.spyOn(Otp, "deleteOne").mockResolvedValue({} as never);

      // Simulate duplicate GSTIN from Mongo unique index
      const duplicateError = Object.assign(new Error("E11000 duplicate key error collection"), {
        code: 11000,
        keyPattern: { gstin: 1 },
      });

      vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Merchant, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(User, "create").mockRejectedValue(duplicateError);

      await expect(
        registerMerchantService(validSignupInput, "127.0.0.1")
      ).rejects.toThrow("This GSTIN is already registered with another business.");
    });
  });

  describe("Part 5: Dev Experience & Config (devOtp gate)", () => {
    it("devOtp is returned ONLY in development when SMTP is not configured", async () => {
      const envObj = process.env as Record<string, string | undefined>;
      const originalEnv = envObj.NODE_ENV;
      const originalHost = envObj.SMTP_HOST;
      delete envObj.SMTP_HOST;

      try {
        envObj.NODE_ENV = "development";
        vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
        vi.spyOn(Otp, "deleteMany").mockResolvedValue({} as never);
        vi.spyOn(Otp, "create").mockResolvedValue({} as never);
        vi.spyOn(emailModule, "sendOtpEmail").mockResolvedValue(true);

        const res = await sendSignupOtpService("dev@teststore.com");
        expect(res.devOtp).toBeDefined();
        expect(res.devOtp).toHaveLength(6);
      } finally {
        envObj.NODE_ENV = originalEnv;
        envObj.SMTP_HOST = originalHost;
      }
    });

    it("devOtp is NEVER returned when NODE_ENV is production or test", async () => {
      const envObj = process.env as Record<string, string | undefined>;
      const originalEnv = envObj.NODE_ENV;
      try {
        envObj.NODE_ENV = "production";
        vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
        vi.spyOn(Otp, "deleteMany").mockResolvedValue({} as never);
        vi.spyOn(Otp, "create").mockResolvedValue({} as never);
        vi.spyOn(emailModule, "sendOtpEmail").mockResolvedValue(true);

        const resProd = await sendSignupOtpService("prod@teststore.com");
        expect(resProd.devOtp).toBeUndefined();

        envObj.NODE_ENV = "test";
        const resTest = await sendSignupOtpService("test@teststore.com");
        expect(resTest.devOtp).toBeUndefined();
      } finally {
        envObj.NODE_ENV = originalEnv;
      }
    });
  });

  describe("Part 6: Document Magic Bytes & KYC Requirements", () => {
    it("validates PDF magic bytes correctly (%PDF-)", () => {
      const validPdfBuffer = Buffer.from("%PDF-1.4\n%testpdfcontent");
      const result = validateDocumentMagicBytes(validPdfBuffer, "application/pdf", "cert.pdf");
      expect(result.valid).toBe(true);
      expect(result.detectedType).toBe("application/pdf");
    });

    it("validates PNG magic bytes correctly (\\x89PNG)", () => {
      const validPngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
      const result = validateDocumentMagicBytes(validPngBuffer, "image/png", "pan.png");
      expect(result.valid).toBe(true);
      expect(result.detectedType).toBe("image/png");
    });

    it("rejects mismatched file types (e.g. text file disguised as pdf)", () => {
      const fakePdfBuffer = Buffer.from("Hello world, this is a plain text file pretending to be pdf");
      const result = validateDocumentMagicBytes(fakePdfBuffer, "application/pdf", "fake.pdf");
      expect(result.valid).toBe(false);
      expect(result.error).toContain("File content does not match");
    });

    it("sanitizes unsafe file names containing path traversal or weird characters", () => {
      expect(sanitizeFilename("../../../etc/passwd.pdf")).toBe("passwd.pdf");
      expect(sanitizeFilename("my doc & file (1)*.png")).toBe("my_doc_file_1.png");
    });

    it("requires PAN document plus Udyam MSME certificate in schema; other docs are optional", () => {
      // Missing PAN doc
      const missingPanDoc = {
        ...validSignupInput,
        documents: [
          {
            type: "udyam" as const,
            cloudinaryPublicId: "pub_1",
            mimeType: "application/pdf",
            size: 1024,
          },
        ],
      };
      const res1 = merchantSignupSchema.safeParse(missingPanDoc);
      expect(res1.success).toBe(false);

      // Missing Udyam doc
      const missingUdyamDoc = {
        ...validSignupInput,
        documents: [
          {
            type: "identity_pan" as const,
            cloudinaryPublicId: "pub_2",
            mimeType: "image/png",
            size: 1024,
          },
        ],
      };
      const res2 = merchantSignupSchema.safeParse(missingUdyamDoc);
      expect(res2.success).toBe(false);

      // Missing PAN in business info
      const missingPanField = {
        ...validSignupInput,
        pan: "",
      };
      const res3 = merchantSignupSchema.safeParse(missingPanField);
      expect(res3.success).toBe(false);

      // Only PAN + Udyam present (NO GST, NO Shop License) -> MUST succeed
      const onlyPanAndUdyam = {
        ...validSignupInput,
        gstin: "",
        documents: [
          {
            type: "identity_pan" as const,
            cloudinaryPublicId: "pub_pan",
            mimeType: "image/png",
            size: 1024,
          },
          {
            type: "udyam" as const,
            cloudinaryPublicId: "pub_udyam",
            mimeType: "application/pdf",
            size: 2048,
          },
        ],
      };
      const res4 = merchantSignupSchema.safeParse(onlyPanAndUdyam);
      expect(res4.success).toBe(true);
    });
  });

  describe("Part 4: Validation & Normalization", () => {
    it("normalizes Indian mobile numbers stripping spaces, dashes, +91, or leading zero", () => {
      expect(normalizeIndianMobile("+91 98765-43210")).toBe("9876543210");
      expect(normalizeIndianMobile("09876543210")).toBe("9876543210");
      expect(normalizeIndianMobile("919876543210")).toBe("9876543210");
      expect(normalizeIndianMobile("98765 43210")).toBe("9876543210");
    });
  });

  describe("Part 7: End-to-End Service Level Signup Flow", () => {
    it("executes send-otp -> verify-otp -> register -> submitted merchant -> restricted login session", async () => {
      // 1. sendSignupOtpService
      vi.spyOn(User, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Otp, "deleteMany").mockResolvedValue({} as never);
      const mockOtpRecord: Record<string, unknown> = {
        _id: new mongoose.Types.ObjectId(),
        identifier: "optics@expresscare.in",
        purpose: "signup_email",
        codeHash: "hashed_code_123",
        attempts: 0,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        save: vi.fn().mockResolvedValue(true),
      };
      vi.spyOn(Otp, "create").mockResolvedValue(mockOtpRecord as never);
      vi.spyOn(emailModule, "sendOtpEmail").mockResolvedValue(true);

      const sendRes = await sendSignupOtpService("optics@expresscare.in");
      expect(sendRes.success).toBe(true);

      // 2. verifySignupOtpService
      vi.spyOn(Otp, "findOne").mockReturnValue(mockQuery(mockOtpRecord));
      const authLib = await import("@/server/lib/auth");
      vi.spyOn(authLib, "compareOtp").mockResolvedValue(true);

      const verifyRes = await verifySignupOtpService("optics@expresscare.in", "123456");
      expect(verifyRes.verified).toBe(true);
      expect(mockOtpRecord.verifiedAt).toBeDefined();

      // 3. registerMerchantService
      vi.spyOn(Merchant, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Otp, "deleteOne").mockResolvedValue({} as never);

      const userId = new mongoose.Types.ObjectId();
      const merchantId = new mongoose.Types.ObjectId();
      vi.spyOn(User, "create").mockResolvedValue([{ _id: userId, email: "optics@expresscare.in", role: "merchant" }] as never);
      vi.spyOn(Merchant, "create").mockResolvedValue([
        {
          _id: merchantId,
          userId,
          businessName: "Optical Express Care",
          status: "submitted",
          applicationId: "EOP-APP-20261005-0001",
        },
      ] as never);
      vi.spyOn(MerchantDocument, "create").mockResolvedValue([] as never);
      vi.spyOn(emailModule, "sendApplicationReceivedEmail").mockResolvedValue(true);

      const regRes = await registerMerchantService(validSignupInput, "127.0.0.1");
      expect(regRes.applicationId).toBeDefined();

      // 4. Login session creation & status check
      const sessionToken = await signSessionToken({
        userId: userId.toString(),
        email: "optics@expresscare.in",
        role: "merchant",
        status: "active",
        merchantStatus: "submitted",
        applicationId: regRes.applicationId,
        tokenVersion: 0,
      });

      const verifiedSession = await verifySessionToken(sessionToken);
      expect(verifiedSession).not.toBeNull();
      expect(verifiedSession?.merchantStatus).toBe("submitted");
      expect(verifiedSession?.role).toBe("merchant");
    });
  });
});
