import { z } from "zod";

export const PriceTierSchema = z
  .object({
    minQty: z.number().int().min(1, "Minimum quantity must be at least 1"),
    pricePaise: z.number().int().min(0, "Tier price must be non-negative"),
  })
  .strict();

export const ProductVariantSchema = z
  .object({
    variantSku: z
      .string()
      .trim()
      .min(1, "Variant SKU is required")
      .max(60, "Variant SKU cannot exceed 60 characters"),
    label: z
      .string()
      .trim()
      .min(1, "Variant label is required")
      .max(100, "Variant label cannot exceed 100 characters"),
    pack: z.string().trim().max(50).optional(),
    color: z.string().trim().max(50).optional(),
    barcode: z.string().trim().max(50).optional(),
    weightGrams: z.number().min(0).max(50000).optional(),
    dimensions: z.string().trim().max(100).optional(),
    status: z.enum(["active", "paused", "discontinued"]).default("active"),
    retailPricePaise: z
      .number()
      .int()
      .min(0, "Retail price must be at least 0")
      .max(100000000, "Retail price exceeds maximum limit"),
    merchantPricePaise: z
      .number()
      .int()
      .min(0, "Merchant price must be at least 0")
      .max(100000000, "Merchant price exceeds maximum limit"),
    mrpPaise: z
      .number()
      .int()
      .min(0, "MRP must be at least 0")
      .max(100000000, "MRP exceeds maximum limit"),
    stockTracked: z.boolean().default(true),
    tiers: z.array(PriceTierSchema).default([]),
    openingStock: z.number().int().min(0).optional(),
  })
  .strict()
  .refine(
    (v) => v.merchantPricePaise <= v.retailPricePaise,
    {
      message: "Merchant price must be less than or equal to Retail price.",
      path: ["merchantPricePaise"],
    }
  )
  .refine(
    (v) => v.retailPricePaise <= v.mrpPaise,
    {
      message: "Retail price must be less than or equal to MRP.",
      path: ["retailPricePaise"],
    }
  )
  .refine(
    (v) => {
      if (!v.tiers || v.tiers.length <= 1) return true;
      for (let i = 1; i < v.tiers.length; i++) {
        if (v.tiers[i].minQty <= v.tiers[i - 1].minQty) return false;
        if (v.tiers[i].pricePaise >= v.tiers[i - 1].pricePaise) return false;
      }
      return true;
    },
    {
      message: "Wholesale tiers must be sorted by quantity with strictly decreasing prices.",
      path: ["tiers"],
    }
  );

export const ProductImageSchema = z
  .object({
    url: z.string().trim().min(1, "Image URL is required"),
    publicId: z.string().trim().optional(),
    isPrimary: z.boolean().default(false),
    alt: z.string().trim().max(150, "Alt text cannot exceed 150 characters").default(""),
    sortOrder: z.number().int().default(0),
  })
  .strict();

export const CreateProductSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .min(1, "Product SKU is required")
      .max(50, "SKU cannot exceed 50 characters")
      .toUpperCase(),
    name: z
      .string()
      .trim()
      .min(1, "Product name is required")
      .max(200, "Product name cannot exceed 200 characters"),
    slug: z
      .string()
      .trim()
      .min(1, "Product slug is required")
      .max(200, "Slug cannot exceed 200 characters")
      .toLowerCase(),
    brand: z
      .string()
      .trim()
      .min(1, "Brand is required")
      .max(100, "Brand cannot exceed 100 characters"),
    categoryId: z.string().trim().min(1, "Category is required"),
    subcategoryId: z.string().trim().nullable().optional(),
    collectionNames: z.array(z.string().trim().max(100)).default([]),
    tagline: z.string().trim().max(200, "Tagline cannot exceed 200 characters").optional(),
    shortDescription: z.string().trim().max(500, "Short description cannot exceed 500 characters").optional(),
    description: z.string().trim().max(10000, "Description cannot exceed 10000 characters").default(""),
    features: z
      .array(z.string().trim().max(120, "Feature item cannot exceed 120 characters"))
      .max(10, "Maximum of 10 key features allowed")
      .default([]),
    attributes: z.record(z.string(), z.string()).default({}),
    tags: z.array(z.string().trim().max(50)).default([]),
    usageInstructions: z.string().trim().max(2000).optional(),
    seoTitle: z.string().trim().max(100).optional(),
    seoDescription: z.string().trim().max(200).optional(),
    images: z.array(ProductImageSchema).default([]),
    videoUrl: z.string().trim().url().optional().or(z.literal("")),
    model3dUrl: z.string().trim().url().optional().or(z.literal("")),
    variants: z.array(ProductVariantSchema).min(1, "At least one variant is required"),
    hsn: z
      .string()
      .trim()
      .regex(/^\d{4}(\d{2})?(\d{2})?$/, "HSN must be 4, 6, or 8 digits"),
    gstRatePercent: z.union([
      z.literal(0),
      z.literal(5),
      z.literal(12),
      z.literal(18),
      z.literal(28),
    ]).default(18),
    taxCategory: z.string().trim().max(50).optional(),
    minQtyOverride: z.number().int().min(1, "MOQ override must be at least 1").nullable().optional(),
    trialEligible: z.boolean().default(false),
    quotationRequired: z.boolean().default(false),
    visibility: z.enum(["public", "merchants_only", "verified_only"]).default("verified_only"),
    status: z.enum(["draft", "in_review", "approved", "active", "paused", "discontinued"]).default("draft"),
  })
  .strict();

export const UpdateProductSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    brand: z.string().trim().min(1).max(100).optional(),
    categoryId: z.string().trim().min(1).optional(),
    subcategoryId: z.string().trim().nullable().optional(),
    collectionNames: z.array(z.string().trim().max(100)).optional(),
    tagline: z.string().trim().max(200).optional(),
    shortDescription: z.string().trim().max(500).optional(),
    description: z.string().trim().max(10000).optional(),
    features: z
      .array(z.string().trim().max(120))
      .max(10)
      .optional(),
    attributes: z.record(z.string(), z.string()).optional(),
    tags: z.array(z.string().trim().max(50)).optional(),
    usageInstructions: z.string().trim().max(2000).optional(),
    seoTitle: z.string().trim().max(100).optional(),
    seoDescription: z.string().trim().max(200).optional(),
    images: z.array(ProductImageSchema).optional(),
    videoUrl: z.string().trim().url().optional().or(z.literal("")),
    model3dUrl: z.string().trim().url().optional().or(z.literal("")),
    variants: z.array(ProductVariantSchema).optional(),
    hsn: z
      .string()
      .trim()
      .regex(/^\d{4}(\d{2})?(\d{2})?$/, "HSN must be 4, 6, or 8 digits")
      .optional(),
    gstRatePercent: z
      .union([
        z.literal(0),
        z.literal(5),
        z.literal(12),
        z.literal(18),
        z.literal(28),
      ])
      .optional(),
    taxCategory: z.string().trim().max(50).optional(),
    minQtyOverride: z.number().int().min(1).nullable().optional(),
    trialEligible: z.boolean().optional(),
    quotationRequired: z.boolean().optional(),
    visibility: z.enum(["public", "merchants_only", "verified_only"]).optional(),
    status: z.enum(["draft", "in_review", "approved", "active", "paused", "discontinued"]).optional(),
    reason: z.string().trim().max(500).optional(),
    expectedUpdatedAt: z.string().optional(),
  })
  .strict();

export const ProductListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    search: z.string().trim().max(100).optional(),
    status: z.string().trim().optional(),
    categoryId: z.string().trim().optional(),
    brand: z.string().trim().optional(),
    lowStock: z.enum(["true", "false"]).optional(),
    missingImage: z.enum(["true", "false"]).optional(),
    sortBy: z.enum(["name", "sku", "createdAt", "status", "brand"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();
