import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import { calculateCart } from "@/server/services/pricing";
import { validateOrderQuantity, MinQuantityError } from "@/server/services/orderRules";
import { reserveStock, releaseStock } from "@/server/services/inventory";
import { getMerchantOrderById, updateOrderStatusByAdmin, ALLOWED_STATUS_TRANSITIONS } from "@/server/services/orders";
import { Product } from "@/server/models/Product";
import { Merchant } from "@/server/models/Merchant";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { Order } from "@/server/models/Order";
import { Settings } from "@/server/models/Settings";
import { Offer } from "@/server/models/Offer";
import { AuditLog } from "@/server/models/AuditLog";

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

describe("Milestone 2: Catalogue, Pricing, Inventory & Order Services", () => {
  const merchantIdA = new mongoose.Types.ObjectId();
  const dummyAdminId = new mongoose.Types.ObjectId().toString();
  const sampleProductId = new mongoose.Types.ObjectId();
  const sampleVariantSku = "LENZ-STD-100";

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
    vi.spyOn(AuditLog, "create").mockResolvedValue({} as never);
  });

  // 1. Price Tampering Prevention & DB-Only Lookup
  describe("Price Tampering Protection", () => {
    it("should strictly look up product prices from DB and ignore any client-sent prices", async () => {
      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          status: "approved",
          address: { state: "Gujarat" },
        })
      );

      vi.spyOn(Product, "find").mockReturnValue(
        mockQuery([
          {
            _id: sampleProductId,
            sku: "LENZ-STD",
            name: "LENZGLOW 100ml",
            brand: "LENZGLOW",
            hsn: "3402",
            gstRatePercent: 18,
            status: "active",
            variants: [
              {
                variantSku: sampleVariantSku,
                retailPricePaise: 15000,
                merchantPricePaise: 9000,
                mrpPaise: 15000,
              },
            ],
          },
        ])
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          offerBands: [],
        })
      );

      vi.spyOn(Offer, "find").mockReturnValue(mockQuery([]));

      // Client passes a tampered lower unitPrice of 10 paise
      const inputLines = [
        {
          productId: sampleProductId.toString(),
          variantSku: sampleVariantSku,
          qty: 50,
          unitPricePaise: 10,
        } as unknown as import("@/server/services/pricing").InputCartLine,
      ];

      const calculation = await calculateCart(merchantIdA, inputLines);

      // Server enforces 9000 paise from database
      expect(calculation.lines[0].unitPricePaise).toBe(9000);
      expect(calculation.subtotalPaise).toBe(50 * 9000); // 450,000 paise = Rs 4,500
      expect(calculation.lines[0].unitPricePaise).not.toBe(10);
    });
  });

  // 2. GST Calculation: Intra-state vs Inter-state and Stable Rounding
  describe("GST Calculation Rules", () => {
    it("should apply CGST 50% + SGST 50% for intra-state Gujarat merchant, with grandTotal = sum of parts", async () => {
      process.env.SELLER_STATE = "Gujarat";

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          status: "approved",
          address: { state: "Gujarat" }, // Same state -> Intra
        })
      );

      vi.spyOn(Product, "find").mockReturnValue(
        mockQuery([
          {
            _id: sampleProductId,
            sku: "LENZ-STD",
            name: "LENZGLOW",
            hsn: "3402",
            gstRatePercent: 18,
            status: "active",
            variants: [
              {
                variantSku: sampleVariantSku,
                retailPricePaise: 15000,
                merchantPricePaise: 9000,
                mrpPaise: 15000,
              },
            ],
          },
        ])
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(mockQuery({ offerBands: [] }));
      vi.spyOn(Offer, "find").mockReturnValue(mockQuery([]));

      const calculation = await calculateCart(merchantIdA, [
        { productId: sampleProductId.toString(), variantSku: sampleVariantSku, qty: 50 },
      ]);

      expect(calculation.gstBreakup.isInterState).toBe(false);
      expect(calculation.gstBreakup.igstPaise).toBe(0);
      expect(calculation.gstBreakup.cgstPaise + calculation.gstBreakup.sgstPaise).toBe(calculation.gstPaise);
      expect(calculation.grandTotalPaise).toBe(
        calculation.subtotalPaise - calculation.discountPaise + calculation.gstPaise + calculation.shippingPaise
      );
    });

    it("should apply 100% IGST for inter-state Maharashtra merchant", async () => {
      process.env.SELLER_STATE = "Gujarat";

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          status: "approved",
          address: { state: "Maharashtra" }, // Inter-state
        })
      );

      vi.spyOn(Product, "find").mockReturnValue(
        mockQuery([
          {
            _id: sampleProductId,
            sku: "LENZ-STD",
            name: "LENZGLOW",
            hsn: "3402",
            gstRatePercent: 18,
            status: "active",
            variants: [
              {
                variantSku: sampleVariantSku,
                retailPricePaise: 15000,
                merchantPricePaise: 9000,
                mrpPaise: 15000,
              },
            ],
          },
        ])
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(mockQuery({ offerBands: [] }));
      vi.spyOn(Offer, "find").mockReturnValue(mockQuery([]));

      const calculation = await calculateCart(merchantIdA, [
        { productId: sampleProductId.toString(), variantSku: sampleVariantSku, qty: 50 },
      ]);

      expect(calculation.gstBreakup.isInterState).toBe(true);
      expect(calculation.gstBreakup.igstPaise).toBe(calculation.gstPaise);
      expect(calculation.gstBreakup.cgstPaise).toBe(0);
      expect(calculation.gstBreakup.sgstPaise).toBe(0);
    });
  });

  // 3. Offer Bands & Visibility Thresholds (19,999 vs 20,000)
  describe("Offer Bands Threshold Boundaries", () => {
    it("should not apply Rs 20,000 offer band when order is 1,999,900 paise (Rs 19,999)", async () => {
      const offer20kId = new mongoose.Types.ObjectId();
      const mockOffer20k = {
        _id: offer20kId,
        title: "Tier 1 - 5% Discount",
        type: "percent",
        value: 5,
        minOrderPaise: 2000000,
        status: "active",
        validFrom: new Date(Date.now() - 1000),
        validTo: new Date(Date.now() + 100000),
      };

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          status: "approved",
          address: { state: "Gujarat" },
        })
      );

      vi.spyOn(Product, "find").mockReturnValue(
        mockQuery([
          {
            _id: sampleProductId,
            variants: [{ variantSku: "EXPENSIVE-1", merchantPricePaise: 1999900, retailPricePaise: 2500000 }],
            gstRatePercent: 18,
            status: "active",
          },
        ])
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          offerBands: [{ minPaise: 2000000, maxPaise: 5000000, offerIds: [offer20kId] }],
        })
      );

      vi.spyOn(Offer, "find").mockReturnValue(mockQuery([mockOffer20k]));

      const calculation = await calculateCart(merchantIdA, [
        { productId: sampleProductId.toString(), variantSku: "EXPENSIVE-1", qty: 1 },
      ]);

      expect(calculation.subtotalPaise).toBe(1999900);
      expect(calculation.appliedOffers.length).toBe(0);
      expect(calculation.discountPaise).toBe(0);
    });

    it("should apply Rs 20,000 offer band when order hits exactly 2,000,000 paise (Rs 20,000)", async () => {
      const offer20kId = new mongoose.Types.ObjectId();
      const mockOffer20k = {
        _id: offer20kId,
        title: "Tier 1 - 5% Discount",
        type: "percent",
        value: 5,
        minOrderPaise: 2000000,
        status: "active",
        validFrom: new Date(Date.now() - 1000),
        validTo: new Date(Date.now() + 100000),
      };

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          status: "approved",
          address: { state: "Gujarat" },
        })
      );

      vi.spyOn(Product, "find").mockReturnValue(
        mockQuery([
          {
            _id: sampleProductId,
            variants: [{ variantSku: "EXPENSIVE-1", merchantPricePaise: 2000000, retailPricePaise: 2500000 }],
            gstRatePercent: 18,
            status: "active",
          },
        ])
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          offerBands: [{ minPaise: 2000000, maxPaise: 5000000, offerIds: [offer20kId] }],
        })
      );

      vi.spyOn(Offer, "find").mockReturnValue(mockQuery([mockOffer20k]));

      const calculation = await calculateCart(merchantIdA, [
        { productId: sampleProductId.toString(), variantSku: "EXPENSIVE-1", qty: 1 },
      ]);

      expect(calculation.subtotalPaise).toBe(2000000);
      expect(calculation.appliedOffers.length).toBe(1);
      // 5% of 2,000,000 is 100,000 paise (Rs 1,000)
      expect(calculation.discountPaise).toBe(100000);
    });
  });

  // 4. Minimum Order Quantity (MOQ)
  describe("Minimum Order Quantity Enforcement", () => {
    it("should reject 49 units on first order and accept 50 units", async () => {
      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          completedOrderCount: 0,
        })
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          firstOrderMinQty: 50,
          repeatOrderMinQty: 100,
          minQtyScope: "cart_total",
          trialEnabled: false,
        })
      );

      // 49 rejected
      await expect(
        validateOrderQuantity(merchantIdA, [{ productId: "p1", quantity: 49 }])
      ).rejects.toThrow(MinQuantityError);

      // 50 accepted
      const res = await validateOrderQuantity(merchantIdA, [{ productId: "p1", quantity: 50 }]);
      expect(res.requiredMinQty).toBe(50);
      expect(res.currentQuantity).toBe(50);
    });

    it("should reject 99 units on repeat order and accept 100 units", async () => {
      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          completedOrderCount: 1, // Repeat order
        })
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          firstOrderMinQty: 50,
          repeatOrderMinQty: 100,
          minQtyScope: "cart_total",
          trialEnabled: false,
        })
      );

      // 99 rejected
      await expect(
        validateOrderQuantity(merchantIdA, [{ productId: "p1", quantity: 99 }])
      ).rejects.toThrow(MinQuantityError);

      // 100 accepted
      const res = await validateOrderQuantity(merchantIdA, [{ productId: "p1", quantity: 100 }]);
      expect(res.requiredMinQty).toBe(100);
      expect(res.currentQuantity).toBe(100);
    });
  });

  // 5. Oversell Protection via Atomic Conditional $inc
  describe("Inventory Oversell Concurrency Protection", () => {
    it("should reject reservation when available stock is less than requested quantity", async () => {
      vi.spyOn(Product, "findById").mockReturnValue(
        mockQuery({
          _id: sampleProductId,
          variants: [{ variantSku: sampleVariantSku, stockTracked: true }],
        })
      );

      // Mock StockSummary.findOneAndUpdate returning null (meaning condition available >= qty failed)
      vi.spyOn(StockSummary, "findOneAndUpdate").mockReturnValue(mockQuery(null));
      vi.spyOn(StockSummary, "findOne").mockReturnValue(mockQuery({ available: 10 }));

      const dummySession = {} as mongoose.ClientSession;

      await expect(
        reserveStock(
          new mongoose.Types.ObjectId(),
          [{ productId: sampleProductId.toString(), variantSku: sampleVariantSku, qty: 50 }],
          dummySession
        )
      ).rejects.toThrow(/OUT_OF_STOCK/);
    });
  });

  // 6. Expiry Job Idempotence
  describe("Reservation Expiry Job Idempotence", () => {
    it("should cancel expired unpaid orders and release stock idempotently", async () => {
      const orderId = new mongoose.Types.ObjectId();
      const mockExpiredOrder = {
        _id: orderId,
        orderNo: "EOP-ORD-20261003-0001",
        status: "pending_payment",
        statusHistory: [],
        save: vi.fn().mockResolvedValue({}),
      };

      vi.spyOn(Order, "find").mockReturnValue(mockQuery([mockExpiredOrder]));

      // First release
      vi.spyOn(StockLedger, "find")
        .mockReturnValueOnce(
          mockQuery([
            {
              productId: sampleProductId,
              variantSku: sampleVariantSku,
              qty: -50,
              type: "reserve",
            },
          ])
        )
        .mockReturnValueOnce(mockQuery([]));

      vi.spyOn(StockSummary, "findOneAndUpdate").mockReturnValue(mockQuery({}));
      vi.spyOn(StockLedger, "create").mockResolvedValue({} as never);

      const released = await releaseStock(orderId);
      expect(released).toBe(1);

      // Second release call for the same order should return 0 (idempotent, won't double-release)
      vi.spyOn(StockLedger, "find")
        .mockReturnValueOnce(mockQuery([{ qty: -50, type: "reserve" }]))
        .mockReturnValueOnce(mockQuery([{ qty: 50, type: "release" }]));

      const secondRelease = await releaseStock(orderId);
      expect(secondRelease).toBe(0);
    });
  });

  // 7. Trial Order Rules
  describe("Trial Order Rules", () => {
    it("should block trial order if trialEnabled is false in settings", async () => {
      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          completedOrderCount: 0,
          trialUsed: false,
        })
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          firstOrderMinQty: 50,
          trialEnabled: false,
          trialQty: 10,
        })
      );

      await expect(
        validateOrderQuantity(merchantIdA, [{ productId: "p1", quantity: 10 }], undefined, {
          isTrialOrder: true,
        })
      ).rejects.toThrow(/Trial orders are currently disabled/);
    });

    it("should block a second trial order if merchant already has a pending_payment trial order", async () => {
      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          completedOrderCount: 0,
          trialUsed: false,
        })
      );

      vi.spyOn(Settings, "findOne").mockReturnValue(
        mockQuery({
          firstOrderMinQty: 50,
          trialEnabled: true,
          trialQty: 10,
        })
      );

      vi.spyOn(Order, "findOne").mockReturnValue(
        mockQuery({
          _id: new mongoose.Types.ObjectId(),
          orderNo: "EOP-ORD-PENDING-TRIAL",
          isTrial: true,
          status: "pending_payment",
        })
      );

      await expect(
        validateOrderQuantity(merchantIdA, [{ productId: "p1", quantity: 10 }], undefined, {
          isTrialOrder: true,
        })
      ).rejects.toThrow(/already pending payment/i);
    });
  });

  // 8. Tenant Ownership Isolation
  describe("Merchant Tenant Isolation", () => {
    it("should return null/404 when Merchant A attempts to access Merchant B order", async () => {
      const orderBId = new mongoose.Types.ObjectId().toString();

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(null));

      const result = await getMerchantOrderById(merchantIdA, orderBId);
      expect(result).toBeNull();
    });
  });

  // 9. Allowed Status Transitions
  describe("Order Status Transition Enforcement", () => {
    it("should reject illegal status transitions (e.g., delivered -> packed)", async () => {
      const dummyOrderId = new mongoose.Types.ObjectId().toString();

      vi.spyOn(Order, "findById").mockReturnValue(
        mockQuery({
          _id: dummyOrderId,
          status: "delivered",
          statusHistory: [],
          save: vi.fn().mockResolvedValue({}),
        })
      );

      // Attempting delivered -> packed
      await expect(
        updateOrderStatusByAdmin({
          orderId: dummyOrderId,
          newStatus: "packed",
          adminId: dummyAdminId,
        })
      ).rejects.toThrow(/Invalid status transition/);
    });

    it("should allow valid transitions (e.g. pending_payment -> confirmed -> processing)", () => {
      expect(ALLOWED_STATUS_TRANSITIONS.pending_payment).toContain("confirmed");
      expect(ALLOWED_STATUS_TRANSITIONS.confirmed).toContain("processing");
      expect(ALLOWED_STATUS_TRANSITIONS.processing).toContain("packed");
      expect(ALLOWED_STATUS_TRANSITIONS.packed).toContain("shipped");
    });
  });
});
