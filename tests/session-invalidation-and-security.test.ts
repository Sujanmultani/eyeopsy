import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import { getServerSession, signSessionToken } from "@/server/lib/auth";
import { User } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { createOrder } from "@/server/services/orders";
import { Order } from "@/server/models/Order";
import { Cart } from "@/server/models/Cart";
import { Product } from "@/server/models/Product";
import { Settings } from "@/server/models/Settings";
import { Offer } from "@/server/models/Offer";
import { AuditLog } from "@/server/models/AuditLog";
import * as counterModule from "@/server/lib/counter";
import * as inventoryModule from "@/server/services/inventory";
import { GET as downloadDocumentHandler } from "@/server/../app/api/documents/download/route";
import { NextRequest } from "next/server";

function mockQuery<T>(val: T) {
  return {
    select: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(val),
    then: (resolve: (value: T) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve(val).then(resolve, reject),
  };
}

describe("Security Fixes & Real Session Invalidation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
  });

  describe("1. Real Session Invalidation (getServerSession)", () => {
    it("should reject token used after logout when user.tokenVersion is incremented in DB", async () => {
      const userId = new mongoose.Types.ObjectId().toString();

      // Original session issued at tokenVersion 0
      const token = await signSessionToken({
        userId,
        email: "merchant@test.com",
        role: "merchant",
        status: "active",
        tokenVersion: 0,
      });

      // User logged out -> DB now has tokenVersion 1
      vi.spyOn(User, "findById").mockReturnValue(
        mockQuery({
          _id: new mongoose.Types.ObjectId(userId),
          email: "merchant@test.com",
          role: "merchant",
          status: "active",
          tokenVersion: 1, // Changed!
        }) as never
      );

      const session = await getServerSession(token);
      expect(session).toBeNull();
    });

    it("should reject token if user is suspended in DB", async () => {
      const userId = new mongoose.Types.ObjectId().toString();

      const token = await signSessionToken({
        userId,
        email: "suspended@test.com",
        role: "merchant",
        status: "active",
        tokenVersion: 0,
      });

      // User is now suspended in DB
      vi.spyOn(User, "findById").mockReturnValue(
        mockQuery({
          _id: new mongoose.Types.ObjectId(userId),
          email: "suspended@test.com",
          role: "merchant",
          status: "suspended", // Suspended!
          tokenVersion: 0,
        }) as never
      );

      const session = await getServerSession(token);
      expect(session).toBeNull();
    });

    it("should grant approved access immediately without re-login when merchant status updates to approved in DB", async () => {
      const userId = new mongoose.Types.ObjectId();

      // Token had status 'submitted' when created
      const token = await signSessionToken({
        userId: userId.toString(),
        email: "onboarded@test.com",
        role: "merchant",
        status: "active",
        merchantStatus: "submitted",
        tokenVersion: 0,
      });

      vi.spyOn(User, "findById").mockReturnValue(
        mockQuery({
          _id: userId,
          email: "onboarded@test.com",
          role: "merchant",
          status: "active",
          tokenVersion: 0,
        }) as never
      );

      // Merchant status in DB is now 'approved' with generated merchantCode
      vi.spyOn(Merchant, "findOne").mockReturnValue(
        mockQuery({
          _id: new mongoose.Types.ObjectId(),
          userId,
          status: "approved",
          merchantCode: "EOP-MER-00042",
        }) as never
      );

      const session = await getServerSession(token);
      expect(session).not.toBeNull();
      expect(session?.merchantStatus).toBe("approved");
      expect(session?.merchantCode).toBe("EOP-MER-00042");
    });
  });

  describe("2. KYC Document Access Controls", () => {
    it("should return 401 when unauthenticated user requests document download", async () => {
      // No cookie / unauthenticated
      const req = new NextRequest("http://localhost:3000/api/documents/download?id=651000000000000000000001");
      const res = await downloadDocumentHandler(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Unauthorized");
    });

    it("should reject path traversal attempts with 400", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const token = await signSessionToken({
        userId,
        email: "user@test.com",
        role: "merchant",
        status: "active",
        tokenVersion: 0,
      });

      vi.spyOn(User, "findById").mockReturnValue(
        mockQuery({
          _id: new mongoose.Types.ObjectId(userId),
          email: "user@test.com",
          role: "merchant",
          status: "active",
          tokenVersion: 0,
        }) as never
      );

      vi.spyOn(Merchant, "findOne").mockReturnValue(
        mockQuery({
          _id: new mongoose.Types.ObjectId(),
          userId,
          status: "approved",
        }) as never
      );

      const req = new NextRequest(
        "http://localhost:3000/api/documents/download?id=../../etc/passwd",
        {
          headers: {
            cookie: `eyeopsy_session=${token}`,
          },
        }
      );

      const res = await downloadDocumentHandler(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe("Invalid document ID");
    });

    it("should return 404 when Merchant B attempts to fetch Merchant A's document", async () => {
      const merchantUserIdB = new mongoose.Types.ObjectId();
      const merchantIdB = new mongoose.Types.ObjectId();
      const merchantIdA = new mongoose.Types.ObjectId();
      const documentIdA = new mongoose.Types.ObjectId();

      const tokenB = await signSessionToken({
        userId: merchantUserIdB.toString(),
        email: "merchantB@test.com",
        role: "merchant",
        status: "active",
        tokenVersion: 0,
      });

      vi.spyOn(User, "findById").mockReturnValue(
        mockQuery({
          _id: merchantUserIdB,
          email: "merchantB@test.com",
          role: "merchant",
          status: "active",
          tokenVersion: 0,
        }) as never
      );

      // Caller is Merchant B
      vi.spyOn(Merchant, "findOne").mockReturnValue(
        mockQuery({
          _id: merchantIdB,
          userId: merchantUserIdB,
          status: "approved",
        }) as never
      );

      // Document belongs to Merchant A
      vi.spyOn(MerchantDocument, "findById").mockResolvedValue({
        _id: documentIdA,
        merchantId: merchantIdA, // Owned by Merchant A!
        cloudinaryPublicId: "kyc_doc_123.pdf",
        type: "gstin_certificate",
      } as never);

      const req = new NextRequest(
        `http://localhost:3000/api/documents/download?id=${documentIdA.toString()}`,
        {
          headers: {
            cookie: `eyeopsy_session=${tokenB}`,
          },
        }
      );

      const res = await downloadDocumentHandler(req);
      expect(res.status).toBe(404);
      const data = await res.json();
      expect(data.error).toBe("Document not found");
    });
  });

  describe("3. Transactional Audit Log Integrity (Item 6)", () => {
    it("should abort transaction and not persist order if audit write throws inside createOrder", async () => {
      const merchantId = new mongoose.Types.ObjectId();
      const merchantUserId = new mongoose.Types.ObjectId();
      const productId = new mongoose.Types.ObjectId();

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantId,
          userId: merchantUserId,
          status: "approved",
          completedOrderCount: 1,
          trialUsed: false,
          address: {
            line1: "123 Market St",
            city: "Surat",
            state: "Gujarat",
            pin: "395001",
          },
        }) as never
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          firstOrderMinQty: 50,
          repeatOrderMinQty: 100,
          minQtyScope: "cart_total",
          reservationMinutes: 30,
          defaultGstPercent: 18,
          offerBands: [],
        }) as never
      );

      vi.spyOn(Product, "find").mockReturnValue(
        mockQuery([
          {
            _id: productId,
            sku: "LENZ-100",
            name: "LENZGLOW 100ml",
            brand: "LENZGLOW",
            hsn: "3402",
            status: "active",
            gstRatePercent: 18,
            variants: [
              {
                variantSku: "LENZ-100-STD",
                label: "100ml",
                merchantPricePaise: 12000,
                stockTracked: false,
              },
            ],
          },
        ]) as never
      );

      vi.spyOn(Offer, "find").mockReturnValue(mockQuery([]) as never);

      const abortTransactionMock = vi.fn().mockResolvedValue(undefined);
      const commitTransactionMock = vi.fn().mockResolvedValue(undefined);
      const endSessionMock = vi.fn().mockResolvedValue(undefined);

      vi.spyOn(mongoose, "startSession").mockResolvedValue({
        startTransaction: vi.fn(),
        commitTransaction: commitTransactionMock,
        abortTransaction: abortTransactionMock,
        endSession: endSessionMock,
      } as unknown as mongoose.ClientSession);

      vi.spyOn(Order, "create").mockResolvedValue([
        {
          _id: new mongoose.Types.ObjectId(),
          orderNo: "EOP-ORD-TEST-001",
          grandTotalPaise: 1200000,
          lines: [{ productId, variantSku: "LENZ-100-STD", qty: 100 }],
          status: "pending_payment",
        },
      ] as never);

      vi.spyOn(Cart, "findOneAndUpdate").mockResolvedValue({} as never);
      vi.spyOn(counterModule, "generateOrderNumber").mockResolvedValue("EOP-ORD-TEST-001");
      vi.spyOn(inventoryModule, "reserveStock").mockResolvedValue([] as never);

      // Force logAudit inside transaction to fail
      vi.spyOn(AuditLog, "create").mockRejectedValue(
        new Error("Database disk full during audit log write")
      );

      await expect(
        createOrder({
          merchantId,
          source: "direct",
          cartLines: [{ productId: productId.toString(), variantSku: "LENZ-100-STD", qty: 100 }],
        })
      ).rejects.toThrow("Database disk full during audit log write");

      // Transaction MUST be aborted, NOT committed
      expect(abortTransactionMock).toHaveBeenCalled();
      expect(commitTransactionMock).not.toHaveBeenCalled();
      expect(endSessionMock).toHaveBeenCalled();
    });
  });
});
