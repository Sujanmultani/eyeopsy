import mongoose from "mongoose";
import { Product, IProduct, IProductVariant, ProductStatus } from "@/server/models/Product";
import { ProductVersion } from "@/server/models/ProductVersion";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { Order } from "@/server/models/Order";
import { Quotation } from "@/server/models/Quotation";
import "@/server/models/Category";
import { Brand } from "@/server/models/Brand";
import { Counter } from "@/server/models/Counter";
import { logAudit } from "@/server/lib/audit";
import { AppError } from "@/server/lib/errors";
import { escapeRegex } from "@/server/lib/search";
import {
  CreateProductSchema,
  UpdateProductSchema,
  ProductListQuerySchema,
} from "@/server/validators/product";

export const ALLOWED_STATUS_TRANSITIONS: Record<ProductStatus, ProductStatus[]> = {
  draft: ["in_review", "discontinued"],
  in_review: ["draft", "approved", "discontinued"],
  approved: ["active", "draft", "discontinued"],
  active: ["paused", "discontinued"],
  paused: ["active", "discontinued"],
  discontinued: ["draft"],
};

export function validateProductPayload(data: unknown) {
  return CreateProductSchema.parse(data);
}

export function productPublishChecks(product: Partial<IProduct>): { valid: true } {
  const errors: string[] = [];

  if (!product.images || product.images.length === 0) {
    errors.push("At least one product image is required before publishing.");
  }

  if (!product.categoryId) {
    errors.push("Category must be assigned before publishing.");
  }

  if (!product.hsn || !/^\d{4}(\d{2})?(\d{2})?$/.test(product.hsn)) {
    errors.push("Valid 4, 6, or 8 digit HSN code is required before publishing.");
  }

  if (product.gstRatePercent === undefined || ![0, 5, 12, 18, 28].includes(product.gstRatePercent)) {
    errors.push("Valid statutory GST rate (0, 5, 12, 18, 28%) is required.");
  }

  if (!product.variants || product.variants.length === 0) {
    errors.push("At least one product variant is required before publishing.");
  } else {
    const hasTracked = product.variants.some((v) => v.stockTracked !== false);
    if (!hasTracked) {
      errors.push("At least one variant must have stock tracked before publishing.");
    }

    for (const v of product.variants) {
      if (v.merchantPricePaise === undefined || v.merchantPricePaise < 0) {
        errors.push(`Variant ${v.variantSku || v.label}: Valid merchant price is required.`);
      }
      if (v.retailPricePaise === undefined || v.retailPricePaise < 0) {
        errors.push(`Variant ${v.variantSku || v.label}: Valid retail price is required.`);
      }
      if (v.mrpPaise === undefined || v.mrpPaise < 0) {
        errors.push(`Variant ${v.variantSku || v.label}: Valid MRP is required.`);
      }
      if (v.merchantPricePaise > v.retailPricePaise) {
        errors.push(
          `Variant ${v.variantSku || v.label}: Wholesale merchant price (₹${v.merchantPricePaise / 100}) must be less than or equal to retail price (₹${v.retailPricePaise / 100}).`
        );
      }
      if (v.retailPricePaise > v.mrpPaise) {
        errors.push(
          `Variant ${v.variantSku || v.label}: Retail price (₹${v.retailPricePaise / 100}) cannot exceed MRP (₹${v.mrpPaise / 100}).`
        );
      }
    }
  }

  if (errors.length > 0) {
    throw new AppError(`Product publish validation failed: ${errors.join(" ")}`, 400);
  }

  return { valid: true };
}

export async function createProductService({
  data,
  adminId,
  ip,
}: {
  data: unknown;
  adminId: string;
  ip?: string;
}): Promise<{ product: IProduct }> {
  const validated = CreateProductSchema.parse(data);

  // Check unique SKU and Slug
  const existing = await Product.findOne({
    $or: [{ sku: validated.sku }, { slug: validated.slug }],
  }).lean();

  if (existing) {
    if (existing.sku === validated.sku) {
      throw new AppError(`A product with SKU '${validated.sku}' already exists.`, 409);
    }
    if (existing.slug === validated.slug) {
      throw new AppError(`A product with slug '${validated.slug}' already exists.`, 409);
    }
  }

  // Check duplicate variant SKUs inside payload
  const variantSkus = new Set<string>();
  for (const v of validated.variants) {
    if (variantSkus.has(v.variantSku)) {
      throw new AppError(`Duplicate variant SKU '${v.variantSku}' in request payload.`, 400);
    }
    variantSkus.add(v.variantSku);
  }

  // If status is active, run publish checks
  if (validated.status === "active") {
    productPublishChecks(validated as unknown as Partial<IProduct>);
  }

  const { minQtyOverride, ...restValidated } = validated;
  const productDoc = await Product.create({
    ...restValidated,
    minQtyOverride: minQtyOverride || undefined,
    categoryId: new mongoose.Types.ObjectId(validated.categoryId),
    subcategoryId: validated.subcategoryId ? new mongoose.Types.ObjectId(validated.subcategoryId) : undefined,
    version: 1,
  });
  const product = productDoc as unknown as IProduct;

  // Initialize stock summaries & opening stock ledger
  for (const v of validated.variants) {
    await StockSummary.findOneAndUpdate(
      { variantSku: v.variantSku },
      {
        $setOnInsert: {
          productId: product._id,
          variantSku: v.variantSku,
          available: v.openingStock || 0,
          reserved: 0,
          damaged: 0,
          reorderLevel: 10,
        },
      },
      { upsert: true }
    );

    if (v.openingStock && v.openingStock > 0) {
      await StockLedger.create({
        productId: product._id,
        variantSku: v.variantSku,
        type: "receipt",
        qty: v.openingStock,
        qtyChange: v.openingStock,
        balanceAfter: v.openingStock,
        reason: "Opening stock",
        refType: "manual",
        refId: product._id.toString(),
        actorId: adminId,
        actorRole: "admin",
      });
    }
  }

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: product._id.toString(),
    after: (typeof (product as unknown as { toObject?: () => Record<string, unknown> }).toObject === "function"
      ? (product as unknown as { toObject: () => Record<string, unknown> }).toObject()
      : (product as unknown as Record<string, unknown>)),
    reason: `Created product ${product.sku} (${product.name})`,
    ip,
  });

  return { product };
}

export async function updateProductService({
  id,
  data,
  adminId,
  adminEmail,
  ip,
}: {
  id: string;
  data: unknown;
  adminId: string;
  adminEmail?: string;
  ip?: string;
}): Promise<{ product: IProduct }> {
  const validated = UpdateProductSchema.parse(data);

  const product = await Product.findById(id);
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  // 1. Optimistic Locking (409)
  if (validated.expectedUpdatedAt) {
    const expectedTime = new Date(validated.expectedUpdatedAt).getTime();
    const actualTime = new Date(product.updatedAt).getTime();
    if (Math.abs(actualTime - expectedTime) > 1000) {
      throw new AppError("This record was changed by someone else, reload.", 409);
    }
  }

  const beforeSnapshot = product.toObject();

  // 2. Lifecycle Status Transitions
  if (validated.status && validated.status !== product.status) {
    const allowed = ALLOWED_STATUS_TRANSITIONS[product.status];
    if (!allowed || !allowed.includes(validated.status)) {
      // Allow super_admin or direct transition if going through valid workflow
      throw new AppError(
        `Invalid status transition from '${product.status}' to '${validated.status}'. Allowed: ${allowed ? allowed.join(", ") : "none"}`,
        400
      );
    }

    if (validated.status === "active") {
      const mergedCandidate = {
        ...product.toObject(),
        ...validated,
      };
      productPublishChecks(mergedCandidate as unknown as Partial<IProduct>);
    }
  }

  // 3. Variant Safe Merging (NEVER drop referenced variants)
  if (validated.variants) {
    const existingVariants = product.variants || [];
    const incomingMap = new Map(validated.variants.map((v) => [v.variantSku, v]));

    // Check existing variants that are missing from incoming
    for (const existingVar of existingVariants) {
      if (!incomingMap.has(existingVar.variantSku)) {
        // Variant is omitted in incoming payload. Check if referenced!
        const [orderRef, quoteRef, stockDoc] = await Promise.all([
          Order.findOne({ "items.variantSku": existingVar.variantSku }).lean(),
          Quotation.findOne({ "items.variantSku": existingVar.variantSku }).lean(),
          StockSummary.findOne({ variantSku: existingVar.variantSku }).lean(),
        ]);

        const hasStock = stockDoc && (stockDoc.available > 0 || stockDoc.reserved > 0);

        if (orderRef || quoteRef || hasStock) {
          throw new AppError(
            `Cannot remove variant '${existingVar.variantSku}' because it has existing stock, orders, or quotation records. Use 'Discontinue variant' instead.`,
            400
          );
        }
      }
    }

    // Merge variants: update existing matching variantSku, append new
    const mergedVariants: IProductVariant[] = [];
    const processedSkus = new Set<string>();

    for (const incomingVar of validated.variants) {
      const existingMatch = existingVariants.find((v) => v.variantSku === incomingVar.variantSku);
      if (existingMatch) {
        mergedVariants.push({
          ...existingMatch,
          ...incomingVar,
        });
      } else {
        mergedVariants.push(incomingVar as IProductVariant);
      }
      processedSkus.add(incomingVar.variantSku);
    }

    // Ensure any variants that were not in incoming are preserved if not explicitly allowed to remove
    for (const existingVar of existingVariants) {
      if (!processedSkus.has(existingVar.variantSku)) {
        mergedVariants.push(existingVar);
      }
    }

    product.variants = mergedVariants;
  }

  // 4. Update core fields
  const { expectedUpdatedAt: _, reason, variants: _unusedVariants, ...updateFields } = validated;
  void _;
  void _unusedVariants;
  Object.assign(product, updateFields);

  if (updateFields.categoryId) {
    product.categoryId = new mongoose.Types.ObjectId(updateFields.categoryId);
  }
  if (updateFields.subcategoryId !== undefined) {
    product.subcategoryId = updateFields.subcategoryId
      ? new mongoose.Types.ObjectId(updateFields.subcategoryId)
      : undefined;
  }

  product.version = (product.version || 1) + 1;
  const updatedProduct = await product.save();
  const afterSnapshot = updatedProduct.toObject();

  // 5. Version History Snapshot for active products or price/tax/status changes
  const isPriceOrTaxOrStatusChange =
    beforeSnapshot.status !== afterSnapshot.status ||
    beforeSnapshot.gstRatePercent !== afterSnapshot.gstRatePercent ||
    JSON.stringify(beforeSnapshot.variants) !== JSON.stringify(afterSnapshot.variants);

  if (beforeSnapshot.status === "active" || isPriceOrTaxOrStatusChange) {
    await ProductVersion.create({
      productId: updatedProduct._id,
      versionNumber: updatedProduct.version,
      snapshot: afterSnapshot as unknown as Record<string, unknown>,
      changedBy: adminId,
      changedByEmail: adminEmail,
      reason: reason || "Administrative update to product catalogue specifications",
    });
  }

  // 6. Audit Trail
  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: updatedProduct._id.toString(),
    before: beforeSnapshot as unknown as Record<string, unknown>,
    after: afterSnapshot as unknown as Record<string, unknown>,
    reason: reason || "Product catalogue specifications updated",
    ip,
  });

  return { product: updatedProduct };
}

export async function discontinueProductService(
  id: string,
  adminId: string,
  ip?: string
): Promise<{ success: true }> {
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  product.status = "discontinued";
  await product.save();

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "PRODUCT_DISCONTINUED",
    entityType: "Product",
    entityId: product._id.toString(),
    reason: "Product discontinued (soft delete)",
    ip,
  });

  return { success: true };
}

export async function hardDeleteProductService(
  id: string,
  adminId: string,
  ip?: string
): Promise<{ success: true }> {
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const variantSkus = product.variants.map((v) => v.variantSku);

  // Check references in Orders or Quotations
  const [orderRef, quoteRef] = await Promise.all([
    Order.findOne({ "items.variantSku": { $in: variantSkus } }).lean(),
    Quotation.findOne({ "items.variantSku": { $in: variantSkus } }).lean(),
  ]);

  if (orderRef || quoteRef) {
    throw new AppError(
      "Cannot delete product because it is referenced in orders or quotations. Discontinue instead.",
      400
    );
  }

  // Delete associated stock summaries
  await StockSummary.deleteMany({ variantSku: { $in: variantSkus } });
  await Product.findByIdAndDelete(id);

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "PRODUCT_DELETED",
    entityType: "Product",
    entityId: id,
    reason: "Hard delete of unreferenced product",
    ip,
  });

  return { success: true };
}

export async function duplicateProductService(
  id: string,
  adminId: string
): Promise<{ product: IProduct }> {
  const source = await Product.findById(id).lean();
  if (!source) {
    throw new AppError("Source product not found", 404);
  }

  const timestamp = Date.now().toString().slice(-4);
  const newSku = `${source.sku}-COPY-${timestamp}`;
  const newSlug = `${source.slug}-copy-${timestamp}`;

  const duplicatedVariants = source.variants.map((v, idx) => ({
    ...v,
    variantSku: `${newSku}-V${idx + 1}`,
    openingStock: 0,
  }));

  const duplicated = await Product.create({
    ...source,
    _id: new mongoose.Types.ObjectId(),
    sku: newSku,
    name: `${source.name} (Copy)`,
    slug: newSlug,
    variants: duplicatedVariants,
    images: [],
    status: "draft",
    version: 1,
  });

  for (const v of duplicated.variants) {
    await StockSummary.create({
      productId: duplicated._id,
      variantSku: v.variantSku,
      available: 0,
      reserved: 0,
      damaged: 0,
      reorderLevel: 10,
    });
  }

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "PRODUCT_DUPLICATED",
    entityType: "Product",
    entityId: duplicated._id.toString(),
    reason: `Duplicated from product ${source.sku}`,
  });

  return { product: duplicated };
}

export async function generateSuggestedSku(brandName?: string, categorySlug?: string): Promise<string> {
  let prefix = "EYE";
  if (brandName) {
    const brandDoc = await Brand.findOne({ name: brandName }).lean();
    if (brandDoc?.prefix) {
      prefix = brandDoc.prefix;
    } else {
      prefix = brandName.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "EYE";
    }
  }

  const catCode = categorySlug ? categorySlug.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() : "GEN";

  const counterKey = `sku_${prefix}_${catCode}`;
  const counter = await Counter.findOneAndUpdate(
    { key: counterKey },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );

  const seqStr = String(counter.seq).padStart(4, "0");
  return `${prefix}-${catCode}-${seqStr}`;
}

export interface CsvParseResult {
  row: number;
  sku: string;
  variantSku: string;
  isValid: boolean;
  errors: string[];
  parsedData?: {
    sku: string;
    name: string;
    brand: string;
    category: string;
    variantSku: string;
    variantLabel: string;
    merchantPricePaise: number;
    retailPricePaise: number;
    mrpPaise: number;
    hsn: string;
    gstRatePercent: number;
    openingStock: number;
    imageUrl?: string;
  };
}

export function parseProductCsvRow(row: Record<string, string>, rowNumber: number): CsvParseResult {
  const errors: string[] = [];

  const sku = (row.sku || row.SKU || "").trim();
  const name = (row.name || row.Name || "").trim();
  const brand = (row.brand || row.Brand || "").trim();
  const category = (row.category || row.Category || "").trim();
  const variant = (row.variant || row.Variant || "Standard").trim();
  const variantSku = (row.variantSku || row.VariantSku || `${sku}-V1`).trim();
  const hsn = (row.hsn || row.HSN || "").trim();
  const gst = Number(row.gst || row.GST || 18);

  const merchantPrice = Number(row.merchantPrice || row.MerchantPrice || 0);
  const retailPrice = Number(row.retailPrice || row.RetailPrice || 0);
  const mrp = Number(row.mrp || row.MRP || 0);
  const openingStock = Math.max(0, parseInt(row.openingStock || row.OpeningStock || "0", 10));
  const imageUrl = (row.imageUrl || row.ImageUrl || "").trim();

  if (!sku) errors.push("SKU is required.");
  if (!name) errors.push("Product name is required.");
  if (!brand) errors.push("Brand is required.");
  if (!category) errors.push("Category is required.");
  if (!hsn || !/^\d{4}(\d{2})?(\d{2})?$/.test(hsn)) errors.push("Valid 4, 6, or 8 digit HSN is required.");

  const merchantPaise = Math.round(merchantPrice * 100);
  const retailPaise = Math.round(retailPrice * 100);
  const mrpPaise = Math.round(mrp * 100);

  if (merchantPaise < 0) errors.push("Merchant price must be >= 0.");
  if (retailPaise < 0) errors.push("Retail price must be >= 0.");
  if (mrpPaise < 0) errors.push("MRP must be >= 0.");

  if (merchantPaise > retailPaise) {
    errors.push("Merchant price must be less than or equal to Retail price.");
  }
  if (retailPaise > mrpPaise) {
    errors.push("Retail price must be less than or equal to MRP.");
  }

  return {
    row: rowNumber,
    sku,
    variantSku,
    isValid: errors.length === 0,
    errors,
    parsedData:
      errors.length === 0
        ? {
            sku,
            name,
            brand,
            category,
            variantSku,
            variantLabel: variant,
            merchantPricePaise: merchantPaise,
            retailPricePaise: retailPaise,
            mrpPaise: mrpPaise,
            hsn,
            gstRatePercent: gst,
            openingStock,
            imageUrl: imageUrl || undefined,
          }
        : undefined,
  };
}

export async function listProductsService(query: unknown) {
  const parsed = ProductListQuerySchema.parse(query);

  const filter: Record<string, unknown> = {};

  if (parsed.search && parsed.search.trim()) {
    const escaped = escapeRegex(parsed.search.trim(), 100);
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { sku: regex }, { brand: regex }, { tagline: regex }];
  }

  if (parsed.status && parsed.status !== "all") {
    filter.status = parsed.status;
  }

  if (parsed.categoryId && mongoose.Types.ObjectId.isValid(parsed.categoryId)) {
    filter.categoryId = new mongoose.Types.ObjectId(parsed.categoryId);
  }

  if (parsed.brand && parsed.brand !== "all") {
    filter.brand = parsed.brand;
  }

  if (parsed.missingImage === "true") {
    filter.images = { $size: 0 };
  }

  const sort: Record<string, 1 | -1> = {};
  sort[parsed.sortBy] = parsed.sortOrder === "asc" ? 1 : -1;

  const skip = (parsed.page - 1) * parsed.limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .populate("subcategoryId", "name slug")
      .sort(sort)
      .skip(skip)
      .limit(parsed.limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  // Fetch stock summaries for variants
  const allVariantSkus = products.flatMap((p) => p.variants.map((v) => v.variantSku));
  const stockSummaries = await StockSummary.find({ variantSku: { $in: allVariantSkus } }).lean();
  const stockMap = new Map<string, { available: number; reserved: number }>();
  for (const s of stockSummaries) {
    stockMap.set(s.variantSku, { available: s.available, reserved: s.reserved });
  }

  const enrichedProducts = products.map((p) => {
    let totalAvailable = 0;
    let totalReserved = 0;
    for (const v of p.variants) {
      const stock = stockMap.get(v.variantSku);
      if (stock) {
        totalAvailable += stock.available;
        totalReserved += stock.reserved;
      }
    }
    return {
      ...p,
      totalAvailable,
      totalReserved,
    };
  });

  return {
    products: enrichedProducts,
    total,
    page: parsed.page,
    limit: parsed.limit,
    totalPages: Math.ceil(total / parsed.limit),
  };
}

export async function getProductVersionsService(productId: string) {
  return ProductVersion.find({ productId: new mongoose.Types.ObjectId(productId) })
    .sort({ versionNumber: -1 })
    .limit(20)
    .lean();
}

export async function restoreProductVersionService({
  productId,
  versionNumber,
  adminId,
  adminEmail,
  ip,
}: {
  productId: string;
  versionNumber: number;
  adminId: string;
  adminEmail?: string;
  ip?: string;
}) {
  const versionDoc = await ProductVersion.findOne({
    productId: new mongoose.Types.ObjectId(productId),
    versionNumber,
  }).lean();

  if (!versionDoc || !versionDoc.snapshot) {
    throw new AppError("Specified product version not found.", 404);
  }

  const { _id, createdAt, updatedAt, version, ...restorableFields } =
    (versionDoc.snapshot as Record<string, unknown>) || {};
  void _id;
  void createdAt;
  void updatedAt;
  void version;

  return updateProductService({
    id: productId,
    data: {
      ...restorableFields,
      reason: `Restored to version ${versionNumber}`,
    },
    adminId,
    adminEmail,
    ip,
  });
}
