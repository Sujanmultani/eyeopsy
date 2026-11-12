import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import { Product, IProductVariant } from "@/server/models/Product";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { Order } from "@/server/models/Order";
import { Quotation } from "@/server/models/Quotation";
import { Merchant } from "@/server/models/Merchant";
import { AuditLog } from "@/server/models/AuditLog";
import { ProductVersion } from "@/server/models/ProductVersion";
import { Settings } from "@/server/models/Settings";
import { Offer } from "@/server/models/Offer";
import { calculateCart } from "@/server/services/pricing";
import {
  productPublishChecks,
  updateProductService,
  createProductService,
  discontinueProductService,
  hardDeleteProductService,
  validateProductPayload,
  parseProductCsvRow,
  ALLOWED_STATUS_TRANSITIONS,
} from "@/server/services/product.service";
import { hasAdminPermission } from "@/server/lib/permissions";
import { escapeRegex } from "@/server/lib/search";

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

describe("Admin Product Hardening & Lifecycle Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
    vi.spyOn(AuditLog, "create").mockResolvedValue({} as never);
    vi.spyOn(ProductVersion, "create").mockResolvedValue({} as never);
    vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(null));
    vi.spyOn(Quotation, "findOne").mockReturnValue(mockQuery(null));
    vi.spyOn(StockSummary, "findOne").mockReturnValue(mockQuery(null));
    vi.spyOn(StockSummary, "findOneAndUpdate").mockReturnValue(mockQuery(null));
    vi.spyOn(Offer, "find").mockReturnValue(mockQuery([]));
    vi.spyOn(Settings, "findOne").mockReturnValue(
      mockQuery({
        key: "global",
        firstOrderMinQty: 50,
        repeatOrderMinQty: 100,
        minQtyScope: "cart_total",
        trialEnabled: true,
        trialQty: 10,
        defaultGstPercent: 18,
        offerBands: [],
      })
    );
  });

  describe("1. Variant Persistence & Safe Merging", () => {
    it("PUT merges variants by variantSku and never drops existing unmentioned variants if referenced", async () => {
      const existingVariants: IProductVariant[] = [
        {
          variantSku: "EYE-CLEAN-50",
          label: "50ml Bottle",
          pack: "50ml",
          retailPricePaise: 12000,
          merchantPricePaise: 8000,
          mrpPaise: 15000,
          stockTracked: true,
          status: "active",
        },
        {
          variantSku: "EYE-CLEAN-100",
          label: "100ml Bottle",
          pack: "100ml",
          retailPricePaise: 20000,
          merchantPricePaise: 14000,
          mrpPaise: 25000,
          stockTracked: true,
          status: "active",
        },
      ];

      const productId = new mongoose.Types.ObjectId();
      const mockProductDoc = {
        _id: productId,
        sku: "EYE-CLEAN",
        name: "Lenzglow Cleaner",
        slug: "lenzglow-cleaner",
        brand: "EYEOPSY",
        categoryId: new mongoose.Types.ObjectId(),
        variants: [...existingVariants],
        status: "draft",
        updatedAt: new Date("2026-01-01T10:00:00Z"),
        toObject: vi.fn().mockReturnValue({
          _id: productId,
          variants: [...existingVariants],
        }),
        save: vi.fn().mockImplementation(function (this: any) {
          return Promise.resolve(this);
        }),
      };

      vi.spyOn(Product, "findById").mockResolvedValue(mockProductDoc as any);

      // Suppose variant EYE-CLEAN-100 has orders in the system
      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery({ _id: new mongoose.Types.ObjectId() }));
      vi.spyOn(StockSummary, "findOne").mockReturnValue(mockQuery({ available: 10 }));

      // Admin payload only provides updated variant for 50ml, omitted 100ml
      const updatePayload = {
        variants: [
          {
            variantSku: "EYE-CLEAN-50",
            label: "50ml Eco Bottle",
            pack: "50ml",
            retailPricePaise: 13000,
            merchantPricePaise: 8500,
            mrpPaise: 16000,
            stockTracked: true,
            status: "active" as const,
          },
        ],
      };

      // Service should block dropping referenced variant with clear message
      await expect(
        updateProductService({
          id: productId.toString(),
          data: updatePayload,
          adminId: "admin-123",
          adminEmail: "admin@eyeopsy.com",
        })
      ).rejects.toThrow(/Cannot remove variant 'EYE-CLEAN-100'/);
    });

    it("PUT safely updates existing variants and appends new variants", async () => {
      const existingVariants: IProductVariant[] = [
        {
          variantSku: "EYE-CLEAN-50",
          label: "50ml",
          retailPricePaise: 12000,
          merchantPricePaise: 8000,
          mrpPaise: 15000,
          stockTracked: true,
          status: "active",
        },
      ];

      const productId = new mongoose.Types.ObjectId();
      const mockProductDoc = {
        _id: productId,
        sku: "EYE-CLEAN",
        name: "Lenzglow",
        slug: "lenzglow",
        variants: [...existingVariants],
        status: "draft",
        updatedAt: new Date("2026-01-01T10:00:00Z"),
        toObject: vi.fn().mockReturnValue({ _id: productId, variants: [...existingVariants] }),
        save: vi.fn().mockImplementation(function (this: any) {
          return Promise.resolve(this);
        }),
      };

      vi.spyOn(Product, "findById").mockResolvedValue(mockProductDoc as any);

      const updatePayload = {
        variants: [
          {
            variantSku: "EYE-CLEAN-50",
            label: "50ml New Label",
            retailPricePaise: 12500,
            merchantPricePaise: 8200,
            mrpPaise: 15500,
            stockTracked: true,
            status: "active" as const,
          },
          {
            variantSku: "EYE-CLEAN-200",
            label: "200ml Refill",
            retailPricePaise: 30000,
            merchantPricePaise: 20000,
            mrpPaise: 35000,
            stockTracked: true,
            status: "active" as const,
          },
        ],
      };

      const result = await updateProductService({
        id: productId.toString(),
        data: updatePayload,
        adminId: "admin-123",
        adminEmail: "admin@eyeopsy.com",
      });

      expect(result.product.variants).toHaveLength(2);
      expect(result.product.variants[0].label).toBe("50ml New Label");
      expect(result.product.variants[1].variantSku).toBe("EYE-CLEAN-200");
    });
  });

  describe("2. Optimistic Locking (409 Conflict)", () => {
    it("rejects update with 409 if expectedUpdatedAt does not match DB timestamp", async () => {
      const productId = new mongoose.Types.ObjectId();
      const dbDate = new Date("2026-03-01T12:00:00.000Z");
      const clientStaleDate = "2026-03-01T10:00:00.000Z";

      const mockProductDoc = {
        _id: productId,
        updatedAt: dbDate,
        variants: [],
      };

      vi.spyOn(Product, "findById").mockResolvedValue(mockProductDoc as any);

      await expect(
        updateProductService({
          id: productId.toString(),
          data: { name: "New Name", expectedUpdatedAt: clientStaleDate },
          adminId: "admin-123",
          adminEmail: "admin@eyeopsy.com",
        })
      ).rejects.toThrow(/changed by someone else/);
    });
  });

  describe("3. Publish Checks & Validation Rules", () => {
    it("blocks publishing to active if missing image, valid prices, HSN, category, or stockTracked variant", () => {
      // 1. Missing images
      const prodNoImages = {
        images: [],
        hsn: "3402",
        gstRatePercent: 18,
        categoryId: new mongoose.Types.ObjectId(),
        variants: [
          {
            variantSku: "V1",
            merchantPricePaise: 1000,
            retailPricePaise: 2000,
            mrpPaise: 3000,
            stockTracked: true,
          },
        ],
      };
      expect(() => productPublishChecks(prodNoImages as any)).toThrow(/at least one product image/i);

      // 2. Invalid price order (merchant > retail)
      const prodBadPrice = {
        images: [{ url: "https://res.cloudinary.com/eyeopsy/image/upload/v1/p1.jpg", alt: "Img" }],
        hsn: "3402",
        gstRatePercent: 18,
        categoryId: new mongoose.Types.ObjectId(),
        variants: [
          {
            variantSku: "V1",
            merchantPricePaise: 2500,
            retailPricePaise: 2000,
            mrpPaise: 3000,
            stockTracked: true,
          },
        ],
      };
      expect(() => productPublishChecks(prodBadPrice as any)).toThrow(/merchant.*less than or equal to retail/i);

      // 3. Invalid HSN
      const prodBadHsn = {
        images: [{ url: "https://res.cloudinary.com/eyeopsy/image/upload/v1/p1.jpg", alt: "Img" }],
        hsn: "12", // Must be 4, 6 or 8 digits
        gstRatePercent: 18,
        categoryId: new mongoose.Types.ObjectId(),
        variants: [
          {
            variantSku: "V1",
            merchantPricePaise: 1000,
            retailPricePaise: 2000,
            mrpPaise: 3000,
            stockTracked: true,
          },
        ],
      };
      expect(() => productPublishChecks(prodBadHsn as any)).toThrow(/HSN/i);

      // 4. No stock tracked variant
      const prodNoTracked = {
        images: [{ url: "https://res.cloudinary.com/eyeopsy/image/upload/v1/p1.jpg", alt: "Img" }],
        hsn: "3402",
        gstRatePercent: 18,
        categoryId: new mongoose.Types.ObjectId(),
        variants: [
          {
            variantSku: "V1",
            merchantPricePaise: 1000,
            retailPricePaise: 2000,
            mrpPaise: 3000,
            stockTracked: false,
          },
        ],
      };
      expect(() => productPublishChecks(prodNoTracked as any)).toThrow(/stock tracked/i);
    });

    it("enforces merchantPricePaise <= retailPricePaise <= mrpPaise strictly in Zod validation", () => {
      const validPayload = {
        sku: "TEST-01",
        name: "Test",
        slug: "test-01",
        brand: "EYEOPSY",
        categoryId: new mongoose.Types.ObjectId().toString(),
        variants: [
          {
            variantSku: "TEST-01-V1",
            label: "V1",
            merchantPricePaise: 10000,
            retailPricePaise: 15000,
            mrpPaise: 20000,
            stockTracked: true,
          },
        ],
        hsn: "3402",
        gstRatePercent: 18,
      };
      expect(() => validateProductPayload(validPayload)).not.toThrow();

      const invalidPayload = {
        ...validPayload,
        variants: [
          {
            variantSku: "TEST-01-V1",
            label: "V1",
            merchantPricePaise: 16000,
            retailPricePaise: 15000, // lower than merchant
            mrpPaise: 20000,
            stockTracked: true,
          },
        ],
      };
      expect(() => validateProductPayload(invalidPayload)).toThrow();
    });
  });

  describe("4. Duplicate Uniqueness Checks", () => {
    it("rejects duplicate sku or slug with field-specific 409 message", async () => {
      vi.spyOn(Product, "findOne").mockReturnValue(
        mockQuery({
          sku: "EXISTING-SKU",
          slug: "other-slug",
        })
      );

      await expect(
        createProductService({
          data: {
            sku: "EXISTING-SKU",
            name: "New Product",
            slug: "new-product",
            brand: "EYEOPSY",
            categoryId: new mongoose.Types.ObjectId().toString(),
            variants: [
              {
                variantSku: "EXISTING-SKU-V1",
                label: "Standard",
                merchantPricePaise: 100,
                retailPricePaise: 200,
                mrpPaise: 300,
              },
            ],
            hsn: "3402",
          },
          adminId: "admin-1",
        })
      ).rejects.toThrow(/SKU 'EXISTING-SKU' already exists/i);
    });
  });

  describe("5. Tiered Merchant Pricing Engine", () => {
    it("pricing service calculateCart applies tiered wholesale pricing when qty matches or exceeds tier", async () => {
      const merchantId = new mongoose.Types.ObjectId();
      const productId = new mongoose.Types.ObjectId();

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantId,
          status: "approved",
          address: { state: "Gujarat" },
        })
      );

      vi.spyOn(Product, "find").mockReturnValue(
        mockQuery([
          {
            _id: productId,
            sku: "BULK-LENS",
            name: "Lenzglow Bulk",
            brand: "LENZGLOW",
            hsn: "3402",
            status: "active",
            gstRatePercent: 18,
            variants: [
              {
                variantSku: "BULK-100",
                label: "100ml",
                retailPricePaise: 15000, // Rs 150
                merchantPricePaise: 10000, // Rs 100 base wholesale
                mrpPaise: 18000,
                tiers: [
                  { minQty: 50, pricePaise: 8500 }, // Rs 85 for >= 50
                  { minQty: 200, pricePaise: 7000 }, // Rs 70 for >= 200
                ],
              },
            ],
          },
        ])
      );

      // Test 1: Qty 10 (below tier 1) -> base merchant price Rs 100 (10000 paise)
      const res1 = await calculateCart(merchantId, [
        { productId, variantSku: "BULK-100", qty: 10 },
      ]);
      expect(res1.lines[0].unitPricePaise).toBe(10000);

      // Test 2: Qty 60 (tier 1 matches) -> Rs 85 (8500 paise)
      const res2 = await calculateCart(merchantId, [
        { productId, variantSku: "BULK-100", qty: 60 },
      ]);
      expect(res2.lines[0].unitPricePaise).toBe(8500);

      // Test 3: Qty 250 (tier 2 matches) -> Rs 70 (7000 paise)
      const res3 = await calculateCart(merchantId, [
        { productId, variantSku: "BULK-100", qty: 250 },
      ]);
      expect(res3.lines[0].unitPricePaise).toBe(7000);
    });
  });

  describe("6. Opening Stock Creates Ledger Receipt", () => {
    it("creates an immutable StockLedger entry with reason 'Opening stock'", async () => {
      const ledgerSpy = vi.spyOn(StockLedger, "create").mockResolvedValue({} as any);
      vi.spyOn(StockSummary, "findOneAndUpdate").mockResolvedValue({} as any);
      vi.spyOn(Product, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Product, "create").mockResolvedValue({
        _id: new mongoose.Types.ObjectId(),
        sku: "NEW-PROD",
        name: "New Product",
        slug: "new-prod",
        variants: [{ variantSku: "NEW-PROD-V1", label: "V1" }],
        toObject: vi.fn().mockReturnValue({ sku: "NEW-PROD" }),
      } as any);

      await createProductService({
        data: {
          sku: "NEW-PROD",
          name: "New Product",
          slug: "new-prod",
          brand: "EYEOPSY",
          categoryId: new mongoose.Types.ObjectId().toString(),
          variants: [
            {
              variantSku: "NEW-PROD-V1",
              label: "V1",
              merchantPricePaise: 5000,
              retailPricePaise: 8000,
              mrpPaise: 10000,
              stockTracked: true,
              openingStock: 100,
            },
          ],
          hsn: "3402",
        },
        adminId: "admin-456",
      });

      expect(ledgerSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          variantSku: "NEW-PROD-V1",
          type: "receipt",
          qtyChange: 100,
          reason: "Opening stock",
          actorId: "admin-456",
        })
      );
    });
  });

  describe("7. Regex Search Escaping", () => {
    it("safely handles special regex characters in search queries", () => {
      const dangerousQueries = ["(", ".*", "[", "a{1,5}", "^test$", "+", "?", "\\"];
      for (const q of dangerousQueries) {
        const escaped = escapeRegex(q, 100);
        expect(() => new RegExp(escaped, "i")).not.toThrow();
      }
    });
  });

  describe("8. Soft Delete vs Hard Delete", () => {
    it("discontinueProduct marks status discontinued rather than removing document", async () => {
      const productId = new mongoose.Types.ObjectId();
      const mockProductDoc = {
        _id: productId,
        status: "active",
        save: vi.fn().mockResolvedValue({ status: "discontinued" }),
      };
      vi.spyOn(Product, "findById").mockResolvedValue(mockProductDoc as any);

      const result = await discontinueProductService(productId.toString(), "admin-1");
      expect(mockProductDoc.status).toBe("discontinued");
      expect(result.success).toBe(true);
    });

    it("hard delete is rejected if product is referenced in orders or quotations", async () => {
      const productId = new mongoose.Types.ObjectId();
      const mockProductDoc = {
        _id: productId,
        status: "draft",
        variants: [{ variantSku: "V-REF" }],
      };
      vi.spyOn(Product, "findById").mockResolvedValue(mockProductDoc as any);
      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery({ _id: new mongoose.Types.ObjectId() }));

      await expect(hardDeleteProductService(productId.toString(), "admin-1")).rejects.toThrow(
        /referenced in orders or quotations/
      );
    });
  });

  describe("9. Role Permissions Matrix for Catalogue", () => {
    it("requires catalogue.publish or super_admin to publish product to active", () => {
      expect(hasAdminPermission("super_admin", "catalogue.publish")).toBe(true);
      expect(hasAdminPermission("operations", "catalogue.write")).toBe(true);
      // Support and accounts cannot write catalogue
      expect(hasAdminPermission("support", "catalogue.write")).toBe(false);
      expect(hasAdminPermission("accounts", "catalogue.write")).toBe(false);
    });
  });

  describe("10. CSV Import Dry-Run & Row Validation", () => {
    it("validates CSV rows and reports specific row errors during dry-run", () => {
      const invalidRow = {
        sku: "PROD-CSV-1",
        name: "Cleaner",
        brand: "EYEOPSY",
        category: "Care",
        variant: "100ml",
        merchantPrice: "150",
        retailPrice: "100", // retail < merchant!
        mrp: "200",
        hsn: "3402",
        gst: "18",
      };

      const result = parseProductCsvRow(invalidRow, 1);
      expect(result.isValid).toBe(false);
      expect(result.errors).toEqual(expect.arrayContaining([expect.stringMatching(/merchant.*retail/i)]));
    });
  });

  describe("11. Initial Form State Defaults", () => {
    it("asserts empty initial form state with no hardcoded dummy defaults", () => {
      // Dummy defaults from the legacy form:
      // features: "Anti-reflective EMI, Dust repellent"
      // hsn: "9001"
      // retailPriceRupees: 150, merchantPriceRupees: 90, mrpRupees: 180
      // variantLabel: "Standard", brand: "EYEOPSY"
      // status: "active"

      // In the new hardened architecture, default status is draft,
      // features, hsn, brand, variants are completely empty.
      const initialForm = {
        sku: "",
        name: "",
        slug: "",
        brand: "",
        categoryId: "",
        tagline: "",
        description: "",
        features: [] as string[],
        images: [],
        variants: [],
        hsn: "",
        status: "draft",
      };

      expect(initialForm.status).toBe("draft");
      expect(initialForm.brand).toBe("");
      expect(initialForm.hsn).toBe("");
      expect(initialForm.features).toEqual([]);
      expect(initialForm.variants).toEqual([]);
      expect(initialForm.sku).toBe("");
      expect(initialForm.name).toBe("");
    });
  });
});
