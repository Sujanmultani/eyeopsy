import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Category } from "@/server/models/Category";
import { Product } from "@/server/models/Product";
import { Merchant } from "@/server/models/Merchant";
import { StockSummary } from "@/server/models/StockSummary";
import { escapeRegex } from "@/server/lib/search";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized: Merchant access required" }, { status: 401 });
    }

    await connectToDatabase();

    const merchant = await Merchant.findOne({ userId: session.userId });
    const isApprovedMerchant = merchant?.status === "approved";

    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category");
    const brand = searchParams.get("brand");
    const search = searchParams.get("search");

    // Fetch active categories
    const categories = await Category.find({ status: "active" }).sort({ sortOrder: 1 }).lean();

    // Build product filter: only active products
    const productQuery: Record<string, unknown> = { status: "active" };

    // Visibility filter: if merchant is not verified, do not show verified_merchants_only products
    if (!isApprovedMerchant) {
      productQuery.visibility = { $ne: "verified_merchants_only" };
    }

    if (categorySlug) {
      const cat = categories.find((c) => c.slug === categorySlug);
      if (cat) {
        productQuery.categoryId = cat._id;
      }
    }

    if (brand && brand !== "all") {
      productQuery.brand = brand;
    }

    if (search && search.trim()) {
      const escaped = escapeRegex(search.trim(), 100);
      const regex = new RegExp(escaped, "i");
      productQuery.$or = [
        { name: regex },
        { brand: regex },
        { sku: regex },
        { tagline: regex },
      ];
    }

    const rawProducts = await Product.find(productQuery).sort({ createdAt: -1 }).lean();

    // Fetch live stock summaries for all variant SKUs
    const allVariantSkus = rawProducts.flatMap((p) => p.variants.map((v) => v.variantSku));
    const stockSummaries = await StockSummary.find({ variantSku: { $in: allVariantSkus } }).lean();
    const stockMap = new Map<string, number>();
    for (const s of stockSummaries) {
      stockMap.set(s.variantSku, s.available);
    }

    // Sanitize prices: unapproved/unverified merchants NEVER receive wholesale prices or tier prices
    const sanitizedProducts = rawProducts.map((p) => {
      const variants = p.variants.map((v) => ({
        variantSku: v.variantSku,
        label: v.label,
        pack: v.pack,
        color: v.color,
        barcode: v.barcode,
        weightGrams: v.weightGrams,
        retailPricePaise: v.retailPricePaise,
        mrpPaise: v.mrpPaise,
        merchantPricePaise: isApprovedMerchant ? v.merchantPricePaise : null,
        tiers: isApprovedMerchant && v.tiers ? v.tiers : [],
        availableStock: stockMap.get(v.variantSku) ?? 0,
        stockTracked: v.stockTracked,
        status: v.status || "active",
      }));

      return {
        id: p._id.toString(),
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        categoryId: p.categoryId.toString(),
        subcategoryId: p.subcategoryId?.toString(),
        tagline: p.tagline,
        description: p.description,
        features: p.features || [],
        attributes: p.attributes || {},
        images: (p.images || []).map((img) => ({
          url: img.url,
          publicId: img.publicId,
          alt: img.alt || p.name,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder,
        })),
        variants,
        hsn: p.hsn,
        gstRatePercent: p.gstRatePercent,
        trialEligible: p.trialEligible,
        minQtyOverride: p.minQtyOverride,
        quotationRequired: p.quotationRequired,
        visibility: p.visibility || "public",
      };
    });

    // Available brands for filter
    const brands = Array.from(new Set(rawProducts.map((p) => p.brand).filter(Boolean)));

    return NextResponse.json({
      categories: categories.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        slug: c.slug,
        attributeDefinitions: c.attributeDefinitions || [],
      })),
      products: sanitizedProducts,
      brands,
      totalCount: sanitizedProducts.length,
      isVerifiedMerchant: isApprovedMerchant,
    });
  } catch (error) {
    console.error("Error in merchant catalogue route:", error);
    return NextResponse.json({ error: "Failed to fetch merchant catalogue" }, { status: 500 });
  }
}
