import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  MinQuantityError,
  getRequiredMinQty,
  validateOrderQuantity,
  updatePlatformSettings,
  incrementMerchantCompletedOrders,
  decrementMerchantCompletedOrders,
} from "@/server/services/orderRules";
import { Merchant } from "@/server/models/Merchant";
import { Settings } from "@/server/models/Settings";
import { AuditLog } from "@/server/models/AuditLog";
import * as dbModule from "@/server/lib/db";
import mongoose from "mongoose";

describe("Quantity-Based Minimum Order Rules (MOQ)", () => {
  const dummyMerchantId = new mongoose.Types.ObjectId().toString();
  const dummyAdminId = new mongoose.Types.ObjectId().toString();

  let mockSettings: {
    _id: mongoose.Types.ObjectId;
    key: string;
    firstOrderMinQty: number;
    repeatOrderMinQty: number;
    minQtyScope: "cart_total" | "per_product";
    updatedBy?: mongoose.Types.ObjectId;
    save: () => Promise<unknown>;
  };

  let mockMerchant: {
    _id: mongoose.Types.ObjectId;
    businessName: string;
    completedOrderCount: number;
    save: () => Promise<unknown>;
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);

    mockSettings = {
      _id: new mongoose.Types.ObjectId(),
      key: "global",
      firstOrderMinQty: 50,
      repeatOrderMinQty: 100,
      minQtyScope: "cart_total",
      save: vi.fn().mockImplementation(async function () {
        return mockSettings;
      }),
    };

    mockMerchant = {
      _id: new mongoose.Types.ObjectId(dummyMerchantId),
      businessName: "Gujarat Optical World",
      completedOrderCount: 0,
      save: vi.fn().mockImplementation(async function () {
        return mockMerchant;
      }),
    };

    // Mock Settings queries
    vi.spyOn(Settings, "findOne").mockReturnValue({
      session: vi.fn().mockResolvedValue(mockSettings),
    } as unknown as ReturnType<typeof Settings.findOne>);

    vi.spyOn(Settings, "findOneAndUpdate").mockResolvedValue(mockSettings as unknown as never);

    // Mock Merchant queries
    vi.spyOn(Merchant, "findById").mockReturnValue({
      session: vi.fn().mockResolvedValue(mockMerchant),
    } as unknown as ReturnType<typeof Merchant.findById>);

    vi.spyOn(Merchant, "findByIdAndUpdate").mockImplementation(
      (async (id: unknown, update: { $inc?: { completedOrderCount?: number } }) => {
        if (update?.$inc?.completedOrderCount) {
          mockMerchant.completedOrderCount += update.$inc.completedOrderCount;
        }
        return mockMerchant;
      }) as unknown as typeof Merchant.findByIdAndUpdate
    );

    // Mock AuditLog to avoid DB writes during unit tests
    vi.spyOn(AuditLog, "create").mockResolvedValue({} as unknown as never);
  });

  describe("Rule 1: First Order MOQ (Default: 50 units)", () => {
    it("should reject first order when total quantity is 49 with typed MinQuantityError", async () => {
      mockMerchant.completedOrderCount = 0;

      const lines = [
        { productId: "lens-sv", quantity: 30 },
        { productId: "lens-bifocal", quantity: 19 },
      ]; // total 49

      await expect(validateOrderQuantity(dummyMerchantId, lines)).rejects.toThrow(MinQuantityError);

      try {
        await validateOrderQuantity(dummyMerchantId, lines);
      } catch (err: unknown) {
        const error = err as MinQuantityError;
        expect(error.code).toBe("MIN_QTY_NOT_MET");
        expect(error.required).toBe(50);
        expect(error.current).toBe(49);
        expect(error.scope).toBe("cart_total");
      }
    });

    it("should accept first order when total quantity is exactly 50", async () => {
      mockMerchant.completedOrderCount = 0;

      const lines = [
        { productId: "lens-sv", quantity: 25 },
        { productId: "lens-bluecut", quantity: 25 },
      ]; // total 50

      const result = await validateOrderQuantity(dummyMerchantId, lines);
      expect(result.valid).toBe(true);
      expect(result.currentQuantity).toBe(50);
      expect(result.requiredMinQty).toBe(50);
      expect(result.isFirstOrder).toBe(true);
    });
  });

  describe("Rule 2: Repeat Order MOQ (Default: 100 units after 1 paid order)", () => {
    it("should reject repeat order when quantity is 99 units", async () => {
      mockMerchant.completedOrderCount = 1; // 1 completed/paid order

      const lines = [{ productId: "lens-progressive", quantity: 99 }];

      await expect(validateOrderQuantity(dummyMerchantId, lines)).rejects.toThrow(MinQuantityError);

      try {
        await validateOrderQuantity(dummyMerchantId, lines);
      } catch (err: unknown) {
        const error = err as MinQuantityError;
        expect(error.code).toBe("MIN_QTY_NOT_MET");
        expect(error.required).toBe(100);
        expect(error.current).toBe(99);
      }
    });

    it("should accept repeat order when quantity is 100 or more units", async () => {
      mockMerchant.completedOrderCount = 1;

      const lines = [
        { productId: "lens-sv", quantity: 60 },
        { productId: "lens-bluecut", quantity: 40 },
      ]; // total 100

      const result = await validateOrderQuantity(dummyMerchantId, lines);
      expect(result.valid).toBe(true);
      expect(result.currentQuantity).toBe(100);
      expect(result.requiredMinQty).toBe(100);
      expect(result.isFirstOrder).toBe(false);
    });
  });

  describe("Rule 3: Order State Transition Integrity", () => {
    it("should NOT make merchant a repeat buyer while order is in pending_payment state", async () => {
      // Order created but payment not captured yet
      expect(mockMerchant.completedOrderCount).toBe(0);

      const rules = await getRequiredMinQty(dummyMerchantId);
      expect(rules.isFirstOrder).toBe(true);
      expect(rules.requiredMinQty).toBe(50);
    });

    it("should only increment completedOrderCount upon successful payment capture", async () => {
      expect(mockMerchant.completedOrderCount).toBe(0);

      // Webhook captures payment
      const newCount = await incrementMerchantCompletedOrders(dummyMerchantId, "EOP-ORD-101");
      expect(newCount).toBe(1);
      expect(mockMerchant.completedOrderCount).toBe(1);

      // Now repeat buyer rule applies
      const rules = await getRequiredMinQty(dummyMerchantId);
      expect(rules.isFirstOrder).toBe(false);
      expect(rules.requiredMinQty).toBe(100);
    });

    it("should restore first-order status when a first order is refunded or cancelled", async () => {
      // Suppose payment had been captured
      mockMerchant.completedOrderCount = 1;

      // Order is subsequently refunded/cancelled
      const reversedCount = await decrementMerchantCompletedOrders({
        merchantId: dummyMerchantId,
        orderId: "EOP-ORD-101",
        reason: "Customer cancellation and full gateway refund",
        actorId: dummyAdminId,
      });

      expect(reversedCount).toBe(0);
      expect(mockMerchant.completedOrderCount).toBe(0);

      // Verify status is restored to first-order
      const rules = await getRequiredMinQty(dummyMerchantId);
      expect(rules.isFirstOrder).toBe(true);
      expect(rules.requiredMinQty).toBe(50);
    });
  });

  describe("Rule 4: Tampered Requests & Edge Cases", () => {
    it("should strictly reject a tampered API request with qty=1", async () => {
      mockMerchant.completedOrderCount = 0;

      const tamperedLines = [{ productId: "single-lens", quantity: 1 }];

      await expect(validateOrderQuantity(dummyMerchantId, tamperedLines)).rejects.toThrow(
        MinQuantityError
      );

      try {
        await validateOrderQuantity(dummyMerchantId, tamperedLines);
      } catch (err: unknown) {
        const error = err as MinQuantityError;
        expect(error.code).toBe("MIN_QTY_NOT_MET");
        expect(error.current).toBe(1);
        expect(error.required).toBe(50);
      }
    });

    it("should reject empty cart lines", async () => {
      await expect(validateOrderQuantity(dummyMerchantId, [])).rejects.toThrow(MinQuantityError);
    });

    it("should prevent concurrent first-orders from bypassing the minimum quantity", async () => {
      mockMerchant.completedOrderCount = 0;

      // Two concurrent calls attempting below-threshold quantities
      const orderA = [{ productId: "p1", quantity: 45 }];
      const orderB = [{ productId: "p2", quantity: 48 }];

      const results = await Promise.allSettled([
        validateOrderQuantity(dummyMerchantId, orderA),
        validateOrderQuantity(dummyMerchantId, orderB),
      ]);

      // Both must be rejected
      expect(results[0].status).toBe("rejected");
      expect(results[1].status).toBe("rejected");
    });
  });

  describe("Rule 5: Dynamic Admin Configuration & Immediate Effect", () => {
    it("should apply admin settings change immediately without server restart", async () => {
      // Admin updates firstOrderMinQty from 50 to 60 and repeat from 100 to 150
      await updatePlatformSettings({
        adminId: dummyAdminId,
        firstOrderMinQty: 60,
        repeatOrderMinQty: 150,
        reason: "Diwali festival wholesale volume policy update",
      });

      mockSettings.firstOrderMinQty = 60;
      mockSettings.repeatOrderMinQty = 150;

      // Merchant with completedCount=0 now requires 60
      mockMerchant.completedOrderCount = 0;
      const firstRules = await getRequiredMinQty(dummyMerchantId);
      expect(firstRules.requiredMinQty).toBe(60);

      // 55 units (which would have passed previously) is now rejected
      await expect(
        validateOrderQuantity(dummyMerchantId, [{ quantity: 55 }])
      ).rejects.toThrow(MinQuantityError);

      // 60 units is accepted
      const validFirst = await validateOrderQuantity(dummyMerchantId, [{ quantity: 60 }]);
      expect(validFirst.valid).toBe(true);

      // Repeat merchant now requires 150
      mockMerchant.completedOrderCount = 2;
      const repeatRules = await getRequiredMinQty(dummyMerchantId);
      expect(repeatRules.requiredMinQty).toBe(150);
    });

    it("should require a non-empty reason when admin updates settings", async () => {
      await expect(
        updatePlatformSettings({
          adminId: dummyAdminId,
          firstOrderMinQty: 75,
          reason: "", // invalid empty reason
        })
      ).rejects.toThrow(/justification reason is required/i);
    });
  });

  describe("Rule 6: Scope 'per_product' Enforcement", () => {
    it("should enforce minimum on every individual product line when scope is per_product", async () => {
      mockSettings.firstOrderMinQty = 50;
      mockSettings.minQtyScope = "per_product";
      mockMerchant.completedOrderCount = 0;

      // Total quantity is 100, but Product 1 has only 40 (< 50)
      const lines = [
        { productId: "lens-a", quantity: 40 },
        { productId: "lens-b", quantity: 60 },
      ];

      await expect(validateOrderQuantity(dummyMerchantId, lines)).rejects.toThrow(MinQuantityError);

      try {
        await validateOrderQuantity(dummyMerchantId, lines);
      } catch (err: unknown) {
        const error = err as MinQuantityError;
        expect(error.code).toBe("MIN_QTY_NOT_MET");
        expect(error.scope).toBe("per_product");
        expect(error.productId).toBe("lens-a");
        expect(error.current).toBe(40);
        expect(error.required).toBe(50);
      }

      // When both products have >= 50, it passes
      const validLines = [
        { productId: "lens-a", quantity: 50 },
        { productId: "lens-b", quantity: 50 },
      ];
      const result = await validateOrderQuantity(dummyMerchantId, validLines);
      expect(result.valid).toBe(true);
      expect(result.minQtyScope).toBe("per_product");
    });
  });
});
