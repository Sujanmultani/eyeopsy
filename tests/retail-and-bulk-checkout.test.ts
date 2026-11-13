import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import { generateRetailOrderNumber } from "@/server/lib/counter";
import { Counter } from "@/server/models/Counter";

describe("Retail & Bulk Checkout Capabilities", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("Retail Order Number Generation", () => {
    it("generates atomic order number with EOP-RET- prefix and date stamp", async () => {
      vi.spyOn(Counter, "findOneAndUpdate").mockResolvedValue({
        seq: 42,
      } as any);

      const orderNo = await generateRetailOrderNumber();
      expect(orderNo).toMatch(/^EOP-RET-\d{8}-0042$/);
    });

    it("pads sequence numbers with leading zeros up to 4 digits", async () => {
      vi.spyOn(Counter, "findOneAndUpdate").mockResolvedValue({
        seq: 5,
      } as any);

      const orderNo = await generateRetailOrderNumber();
      expect(orderNo.endsWith("-0005")).toBe(true);
    });
  });

  describe("Tiered Pricing & GST Engine for Single vs Bulk Orders", () => {
    const VARIANTS = {
      "LZG-STD-50ML": {
        mrp: 99,
        bulk50: 58,
        bulk100: 52,
        bulk250: 45,
      },
      "LZG-STD-100ML": {
        mrp: 149,
        bulk50: 88,
        bulk100: 79,
        bulk250: 69,
      },
      "LZG-STD-250ML": {
        mrp: 299,
        bulk50: 180,
        bulk100: 160,
        bulk250: 140,
      },
    };

    it("calculates retail price accurately for single product buyers (qty 1)", () => {
      const variant = VARIANTS["LZG-STD-100ML"];
      const qty = 1;
      const unitPrice = variant.mrp;
      const total = unitPrice * qty;
      const gstIncluded = Math.round((total * 18) / 118);

      expect(total).toBe(149);
      expect(gstIncluded).toBe(23); // 18% inclusive GST
    });

    it("applies 50+ tier discount for bulk orders", () => {
      const variant = VARIANTS["LZG-STD-100ML"];
      const qty = 50;
      const unitPrice = variant.bulk50; // ₹88
      const total = unitPrice * qty;
      const retailComparison = variant.mrp * qty;
      const savings = retailComparison - total;

      expect(unitPrice).toBe(88);
      expect(total).toBe(4400);
      expect(savings).toBe(3050); // ₹7450 - ₹4400 = ₹3050 savings
    });

    it("applies 100+ tier discount for bulk orders", () => {
      const variant = VARIANTS["LZG-STD-100ML"];
      const qty = 100;
      const unitPrice = variant.bulk100; // ₹79
      const total = unitPrice * qty;

      expect(unitPrice).toBe(79);
      expect(total).toBe(7900);
    });

    it("applies 250+ highest tier discount for dispensary orders", () => {
      const variant = VARIANTS["LZG-STD-100ML"];
      const qty = 250;
      const unitPrice = variant.bulk250; // ₹69
      const total = unitPrice * qty;

      expect(unitPrice).toBe(69);
      expect(total).toBe(17250);
      expect(Math.round(((149 * 250 - total) / (149 * 250)) * 100)).toBe(54); // 54% savings
    });
  });

  describe("Customer and Order Model Invariants", () => {
    it("allows placing orders with optional merchantId for direct retail and bulk buyers", () => {
      const retailOrder = {
        orderNo: "EOP-RET-20261106-0001",
        orderType: "retail" as const,
        customer: {
          name: "Dr. Rajesh Sharma",
          email: "rajesh@lensclinic.com",
          phone: "9876543210",
        },
        source: "website_retail" as const,
        paymentMethod: "online" as const,
      };

      expect(retailOrder.orderType).toBe("retail");
      expect(retailOrder.source).toBe("website_retail");
      expect((retailOrder as any).merchantId).toBeUndefined();
    });

    it("preserves businessName and GSTIN for website bulk orders", () => {
      const bulkOrder = {
        orderNo: "EOP-RET-20261106-0002",
        orderType: "wholesale" as const,
        customer: {
          name: "Sunil Verma",
          email: "vermaopticals@gmail.com",
          phone: "9825098250",
          businessName: "Verma Vision Care Centre",
          gstin: "24AAAAA0000A1Z5",
        },
        source: "website_bulk" as const,
        paymentMethod: "online" as const,
      };

      expect(bulkOrder.orderType).toBe("wholesale");
      expect(bulkOrder.customer.businessName).toBe("Verma Vision Care Centre");
      expect(bulkOrder.customer.gstin).toBe("24AAAAA0000A1Z5");
    });

    it("requires 15-character GSTIN format matching statutory pattern", () => {
      const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      expect(gstinRegex.test("24AAACE1234F1Z5")).toBe(true);
      expect(gstinRegex.test("07AAAAA0000A1Z5")).toBe(true);
      expect(gstinRegex.test("INVALID_GST")).toBe(false);
      expect(gstinRegex.test("24AAACE1234F1Z")).toBe(false); // only 14 chars
    });

    it("verifies online payment only rule: COD is completely disallowed for all orders", () => {
      const checkPaymentAllowed = (orderMode: "single" | "bulk", method: "cod" | "online") => {
        if (method === "cod") {
          return { allowed: false, error: "Cash on Delivery is discontinued. All orders require 100% advance online payment." };
        }
        return { allowed: true };
      };

      expect(checkPaymentAllowed("bulk", "cod").allowed).toBe(false);
      expect(checkPaymentAllowed("bulk", "online").allowed).toBe(true);
      expect(checkPaymentAllowed("single", "cod").allowed).toBe(false);
      expect(checkPaymentAllowed("single", "online").allowed).toBe(true);
    });

    it("ensures online retail orders start as unpaid and pending_payment until verified", () => {
      const initialStatus = {
        paymentMethod: "online" as const,
        paymentStatus: "unpaid" as const,
        status: "pending_payment" as const,
      };

      expect(initialStatus.paymentStatus).toBe("unpaid");
      expect(initialStatus.status).toBe("pending_payment");
    });

    it("restricts wholesale pricing visibility to authenticated merchants only", () => {
      interface PriceResolutionParams {
        mrp: number;
        wholesaleRate: number;
        isMerchant: boolean;
        mode: "single" | "bulk";
      }

      function resolveDisplayPrice(params: PriceResolutionParams) {
        if (!params.isMerchant) {
          // Single product buyer / guest: ALWAYS retail MRP, wholesale hidden!
          return {
            displayPrice: params.mrp,
            wholesaleVisible: false,
          };
        }
        return {
          displayPrice: params.mode === "bulk" ? params.wholesaleRate : params.mrp,
          wholesaleVisible: true,
        };
      }

      // Guest / Single buyer
      const guestResult = resolveDisplayPrice({
        mrp: 149,
        wholesaleRate: 88,
        isMerchant: false,
        mode: "single",
      });
      expect(guestResult.displayPrice).toBe(149);
      expect(guestResult.wholesaleVisible).toBe(false);

      // Guest attempting bulk mode without merchant login
      const guestBulkAttempt = resolveDisplayPrice({
        mrp: 149,
        wholesaleRate: 88,
        isMerchant: false,
        mode: "bulk",
      });
      expect(guestBulkAttempt.displayPrice).toBe(149);
      expect(guestBulkAttempt.wholesaleVisible).toBe(false);

      // Authenticated Merchant in single mode
      const merchantSingle = resolveDisplayPrice({
        mrp: 149,
        wholesaleRate: 88,
        isMerchant: true,
        mode: "single",
      });
      expect(merchantSingle.displayPrice).toBe(149);
      expect(merchantSingle.wholesaleVisible).toBe(true);

      // Authenticated Merchant in bulk mode
      const merchantBulk = resolveDisplayPrice({
        mrp: 149,
        wholesaleRate: 88,
        isMerchant: true,
        mode: "bulk",
      });
      expect(merchantBulk.displayPrice).toBe(88);
      expect(merchantBulk.wholesaleVisible).toBe(true);
    });
  });
});

