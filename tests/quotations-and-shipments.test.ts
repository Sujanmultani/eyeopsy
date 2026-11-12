import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import {
  createQuotationRequest,
  adminUpdateQuotation,
  getQuotationById,
} from "@/server/services/quotations";
import { validateAwb, createOrUpdateShipment } from "@/server/services/shipments";
import { Quotation } from "@/server/models/Quotation";
import { Merchant } from "@/server/models/Merchant";
import { Order } from "@/server/models/Order";
import { Shipment } from "@/server/models/Shipment";
import { User } from "@/server/models/User";
import { AuditLog } from "@/server/models/AuditLog";
import * as orderRulesModule from "@/server/services/orderRules";
import * as ordersModule from "@/server/services/orders";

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

describe("Milestone 3: Quotations Flow & Shipment Tracking", () => {
  const merchantIdA = new mongoose.Types.ObjectId();
  const merchantIdB = new mongoose.Types.ObjectId();
  const quotationId = new mongoose.Types.ObjectId();
  const sampleProductId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
    vi.spyOn(AuditLog, "create").mockResolvedValue({} as never);
    vi.spyOn(Merchant, "findById").mockReturnValue(
      mockQuery({ _id: merchantIdA, userId: new mongoose.Types.ObjectId() })
    );
    vi.spyOn(User, "findById").mockReturnValue(
      mockQuery({ _id: new mongoose.Types.ObjectId(), email: "merchant@example.com" })
    );
  });

  describe("Quotation Creation & MOQ Enforcement", () => {
    it("should enforce minimum order quantity when merchant requests a quotation", async () => {
      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          status: "approved",
          userId: new mongoose.Types.ObjectId(),
        })
      );

      vi.spyOn(orderRulesModule, "validateOrderQuantity").mockRejectedValue(
        new Error("MIN_QTY_NOT_MET: Minimum quantity required is 50, but got 20.")
      );

      await expect(
        createQuotationRequest({
          merchantId: merchantIdA.toString(),
          lines: [{ productId: sampleProductId.toString(), variantSku: "VAR-1", qty: 20 }],
        })
      ).rejects.toThrow("MIN_QTY_NOT_MET");
    });
  });

  describe("Quotation Versioning", () => {
    it("should append a new immutable version on every admin edit", async () => {
      const mockQuotationDoc: any = {
        _id: quotationId,
        merchantId: merchantIdA,
        quotationNo: "EOP-QTN-20261004-0001",
        status: "requested",
        subtotalPaise: 1000000,
        gstPaise: 180000,
        shippingPaise: 0,
        grandTotalPaise: 1180000,
        lines: [
          {
            variantSku: "VAR-1",
            quotedUnitPricePaise: 20000,
            gstRatePercent: 18,
            qty: 50,
          },
        ],
        versions: [
          {
            version: 1,
            snapshot: {},
            by: "merchant",
            at: new Date(),
          },
        ],
        save: vi.fn().mockImplementation(async function (this: any) {
          return this;
        }),
      };

      vi.spyOn(Quotation, "findById").mockReturnValue(mockQuery(mockQuotationDoc));

      await adminUpdateQuotation({
        quotationId: quotationId.toString(),
        adminId: "admin_test",
        action: "modify",
        lines: [
          {
            variantSku: "VAR-1",
            quotedUnitPricePaise: 18000, // Discounted custom quote price!
          },
        ],
        reason: "Volume wholesale discount applied for 50 units",
      });

      expect(mockQuotationDoc.versions.length).toBe(2);
      expect(mockQuotationDoc.versions[1].version).toBe(2);
      expect(mockQuotationDoc.versions[1].reason).toBe(
        "Volume wholesale discount applied for 50 units"
      );
      expect(mockQuotationDoc.status).toBe("quotation_prepared");
      // Recalculated: 50 * 18000 = 900000 + 18% GST (162000) = 1062000
      expect(mockQuotationDoc.grandTotalPaise).toBe(1062000);
    });
  });

  describe("Quotation Expiry Protection", () => {
    it("should reject acceptance if quotation has passed its validTill date", async () => {
      const expiredDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          status: "approved",
          userId: new mongoose.Types.ObjectId(),
        })
      );

      vi.spyOn(Quotation, "findOne").mockReturnValue(
        mockQuery({
          _id: quotationId,
          merchantId: merchantIdA,
          status: "sent",
          validTill: expiredDate,
          save: vi.fn(),
        })
      );

      vi.spyOn(mongoose, "startSession").mockResolvedValue({
        startTransaction: vi.fn(),
        commitTransaction: vi.fn(),
        abortTransaction: vi.fn(),
        endSession: vi.fn(),
      } as never);

      await expect(
        ordersModule.createOrder({
          merchantId: merchantIdA.toString(),
          quotationId: quotationId.toString(),
        })
      ).rejects.toThrow("Quotation has expired and cannot be accepted.");
    });
  });

  describe("Tenant Isolation on Quotations", () => {
    it("should prevent Merchant B from accessing Merchant A's quotation", async () => {
      vi.spyOn(Quotation, "findOne").mockImplementation((query: any) => {
        if (query.merchantId?.toString() === merchantIdB.toString()) {
          return mockQuery(null);
        }
        return mockQuery({ _id: quotationId, merchantId: merchantIdA });
      });

      const quotationForB = await getQuotationById(
        quotationId.toString(),
        merchantIdB.toString()
      );
      expect(quotationForB).toBeNull();
    });
  });

  describe("Shipment Tracking & AWB Format Validation", () => {
    it("should validate courier AWB format correctly", () => {
      expect(validateAwb("BLUEDART123456")).toBe(true);
      expect(validateAwb("DTDC-998877")).toBe(true);
      expect(validateAwb("12345")).toBe(false); // Too short (< 6)
      expect(validateAwb("invalid@awb#")).toBe(false); // Invalid characters
    });

    it("should drive order status through allowed transitions on shipment update", async () => {
      const orderDoc: any = {
        _id: new mongoose.Types.ObjectId(),
        orderNo: "EOP-ORD-SHIP",
        merchantId: merchantIdA,
        status: "packed", // Can transition to shipped
      };
      vi.spyOn(Order, "findById").mockReturnValue(mockQuery(orderDoc));
      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({ _id: merchantIdA, userId: new mongoose.Types.ObjectId() })
      );
      vi.spyOn(Shipment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Shipment, "create").mockResolvedValue({
        _id: new mongoose.Types.ObjectId(),
        orderId: orderDoc._id,
        status: "shipped",
      } as never);

      const updateOrderSpy = vi
        .spyOn(ordersModule, "updateOrderStatusByAdmin")
        .mockResolvedValue({} as never);

      await createOrUpdateShipment({
        orderId: orderDoc._id.toString(),
        courier: "BlueDart",
        awb: "BD9876543210",
        status: "shipped",
        adminId: "admin_tester",
      });

      expect(updateOrderSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: orderDoc._id.toString(),
          newStatus: "shipped",
        })
      );
    });
  });
});
