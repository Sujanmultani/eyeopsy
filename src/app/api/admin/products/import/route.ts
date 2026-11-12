import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Product } from "@/server/models/Product";
import { Category } from "@/server/models/Category";
import { Brand } from "@/server/models/Brand";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { parseProductCsvRow, CsvParseResult } from "@/server/services/product.service";
import { IProductVariant } from "@/server/models/Product";

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.write");

  const ip = getClientIp(req);
  const body = await req.json();
  const { csvData, dryRun = true } = body;

  if (!csvData || typeof csvData !== "string") {
    throw new AppError("csvData string is required", 400);
  }

  await connectToDatabase();

  const rawLines = csvData
    .split(/\r?\n/)
    .map((l: string) => l.trim())
    .filter((l: string) => l.length > 0);

  if (rawLines.length <= 1) {
    throw new AppError("CSV must contain a header row and at least one data row", 400);
  }

  // Parse header
  const headers = rawLines[0].split(",").map((h: string) => h.trim().replace(/^"|"$/g, ""));
  const parseResults: CsvParseResult[] = [];

  for (let i = 1; i < rawLines.length; i++) {
    // Simple CSV row parser handling basic quotes
    const regex = /(?:^|,)(?:"([^"]*(?:""[^"]*)*)"|([^,]*))/g;
    const values: string[] = [];
    let match;
    while ((match = regex.exec(rawLines[i])) !== null) {
      if (match.index === regex.lastIndex) regex.lastIndex++;
      const val = match[1] !== undefined ? match[1].replace(/""/g, '"') : match[2];
      values.push(val.trim());
    }

    const rowObj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rowObj[h] = values[idx] || "";
    });

    const parsed = parseProductCsvRow(rowObj, i + 1);
    parseResults.push(parsed);
  }

  const errors = parseResults
    .filter((r) => !r.isValid)
    .map((r) => ({ row: r.row, sku: r.sku, errors: r.errors }));

  const validRows = parseResults.filter((r) => r.isValid && r.parsedData);

  if (dryRun || errors.length > 0) {
    return NextResponse.json({
      dryRun: true,
      hasErrors: errors.length > 0,
      totalRows: rawLines.length - 1,
      validCount: validRows.length,
      errorCount: errors.length,
      errors,
      preview: validRows.slice(0, 50).map((r) => r.parsedData),
    });
  }

  // Execute bulk import
  let importedCount = 0;
  for (const item of validRows) {
    const data = item.parsedData!;

    // Resolve Category
    let category = await Category.findOne({
      $or: [{ slug: data.category.toLowerCase() }, { name: data.category }],
    });
    if (!category) {
      category = await Category.create({
        name: data.category,
        slug: data.category.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      });
    }

    // Resolve Brand
    const existingBrand = await Brand.findOne({ name: data.brand });
    if (!existingBrand) {
      await Brand.create({
        name: data.brand,
        slug: data.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        prefix: data.brand.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "BRD",
      });
    }

    let product = await Product.findOne({ sku: data.sku });
    const variantPayload = {
      variantSku: data.variantSku,
      label: data.variantLabel,
      retailPricePaise: data.retailPricePaise,
      merchantPricePaise: data.merchantPricePaise,
      mrpPaise: data.mrpPaise,
      openingStock: data.openingStock,
      stockTracked: true,
      status: "active" as const,
    };

    if (product) {
      // Merge variant into existing product
      const existingIdx = product.variants.findIndex((v) => v.variantSku === data.variantSku);
      if (existingIdx >= 0) {
        product.variants[existingIdx] = {
          ...product.variants[existingIdx],
          ...variantPayload,
        };
      } else {
        product.variants.push(variantPayload as unknown as IProductVariant);
      }
      product.hsn = data.hsn;
      product.gstRatePercent = data.gstRatePercent;
      await product.save();
    } else {
      // Create new product in draft
      product = await Product.create({
        sku: data.sku,
        name: data.name,
        slug: `${data.sku.toLowerCase()}-${Date.now().toString().slice(-4)}`,
        brand: data.brand,
        categoryId: category._id,
        variants: [variantPayload],
        images: data.imageUrl
          ? [{ url: data.imageUrl, publicId: `csv_${Date.now()}`, isPrimary: true, alt: data.name }]
          : [],
        hsn: data.hsn,
        gstRatePercent: data.gstRatePercent,
        status: "draft",
      });
    }

    // Upsert stock summary & log opening stock if greater than 0
    await StockSummary.findOneAndUpdate(
      { variantSku: data.variantSku },
      {
        $setOnInsert: {
          productId: product._id,
          variantSku: data.variantSku,
          available: data.openingStock,
          reserved: 0,
          damaged: 0,
          reorderLevel: 10,
        },
      },
      { upsert: true }
    );

    if (data.openingStock > 0) {
      await StockLedger.create({
        productId: product._id,
        variantSku: data.variantSku,
        type: "receipt",
        qty: data.openingStock,
        qtyChange: data.openingStock,
        balanceAfter: data.openingStock,
        reason: "Opening stock",
        refType: "manual",
        refId: product._id.toString(),
        actorId: session!.userId,
        actorRole: "admin",
      });
    }

    importedCount++;
  }

  await logAudit({
    actorId: session!.userId,
    actorRole: "admin",
    action: "BULK_CATALOGUE_CSV_IMPORT",
    entityType: "Product",
    entityId: "bulk_csv",
    after: { count: importedCount },
    reason: `CSV import applied for ${importedCount} items`,
    ip,
  });

  return NextResponse.json({
    success: true,
    dryRun: false,
    appliedCount: importedCount,
  });
});
