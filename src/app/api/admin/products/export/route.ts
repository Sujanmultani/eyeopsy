import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Product } from "@/server/models/Product";
import { StockSummary } from "@/server/models/StockSummary";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.read");

  const { searchParams } = req.nextUrl;
  const isTemplate = searchParams.get("template") === "true";

  const headers = [
    "sku",
    "name",
    "brand",
    "category",
    "variant",
    "variantSku",
    "merchantPrice",
    "retailPrice",
    "mrp",
    "hsn",
    "gst",
    "openingStock",
    "imageUrl",
  ];

  if (isTemplate) {
    const sampleRow = [
      "LENS-PREM-0001",
      "Clarity HD Single Vision Lens",
      "OptiClear",
      "Single Vision",
      "Standard 1.56 Anti-Glare",
      "LENS-PREM-0001-V1",
      "450.00",
      "750.00",
      "1200.00",
      "9001",
      "18",
      "50",
      "https://res.cloudinary.com/eyeopsy/image/upload/sample.webp",
    ];
    const csvContent = `${headers.join(",")}\n${sampleRow.map((v) => `"${v}"`).join(",")}\n`;
    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="product_import_template.csv"',
      },
    });
  }

  await connectToDatabase();
  const products = await Product.find({ status: { $ne: "discontinued" } })
    .populate("categoryId", "name slug")
    .lean();

  const allVariantSkus = products.flatMap((p) => p.variants.map((v) => v.variantSku));
  const summaries = await StockSummary.find({ variantSku: { $in: allVariantSkus } }).lean();
  const stockMap = new Map<string, number>();
  for (const s of summaries) {
    stockMap.set(s.variantSku, s.available);
  }

  const rows: string[] = [headers.join(",")];

  for (const p of products) {
    const catName = (p.categoryId as { name?: string } | null)?.name || "General";
    for (const v of p.variants) {
      const stock = stockMap.get(v.variantSku) ?? 0;
      const primaryImage = p.images?.find((img) => img.isPrimary)?.url || p.images?.[0]?.url || "";
      const row = [
        p.sku,
        p.name,
        p.brand,
        catName,
        v.label,
        v.variantSku,
        (v.merchantPricePaise / 100).toFixed(2),
        (v.retailPricePaise / 100).toFixed(2),
        (v.mrpPaise / 100).toFixed(2),
        p.hsn || "",
        String(p.gstRatePercent || 18),
        String(stock),
        primaryImage,
      ];
      rows.push(row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","));
    }
  }

  return new NextResponse(rows.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="catalogue_export_${new Date().toISOString().split("T")[0]}.csv"`,
    },
  });
});
