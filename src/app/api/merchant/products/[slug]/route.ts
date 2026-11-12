import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Product } from "@/server/models/Product";
import { Category } from "@/server/models/Category";
import { Merchant } from "@/server/models/Merchant";
import { StockSummary } from "@/server/models/StockSummary";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await params;
    await connectToDatabase();

    const merchant = await Merchant.findOne({ userId: session.userId });
    const isApprovedMerchant = merchant?.status === "approved";

    const product = await Product.findOne({ slug, status: "active" }).lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const category = await Category.findById(product.categoryId).lean();

    // Fetch stock for all variants
    const variantSkus = product.variants.map((v) => v.variantSku);
    const summaries = await StockSummary.find({ variantSku: { $in: variantSkus } }).lean();
    const stockMap = new Map<string, number>();
    for (const s of summaries) {
      stockMap.set(s.variantSku, s.available);
    }

    const variants = product.variants.map((v) => ({
      variantSku: v.variantSku,
      label: v.label,
      pack: v.pack,
      retailPricePaise: v.retailPricePaise,
      mrpPaise: v.mrpPaise,
      merchantPricePaise: isApprovedMerchant ? v.merchantPricePaise : null,
      availableStock: stockMap.get(v.variantSku) ?? 0,
      stockTracked: v.stockTracked,
    }));

    return NextResponse.json({
      product: {
        id: product._id.toString(),
        sku: product.sku,
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        category: category ? { id: category._id.toString(), name: category.name, slug: category.slug } : null,
        tagline: product.tagline,
        description: product.description,
        features: product.features,
        images: product.images,
        variants,
        hsn: product.hsn,
        gstRatePercent: product.gstRatePercent,
        trialEligible: product.trialEligible,
      },
      isApprovedMerchant,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to load product" },
      { status: 500 }
    );
  }
}
