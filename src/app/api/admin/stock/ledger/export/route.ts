import { NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { StockLedger } from "@/server/models/StockLedger";
import { Product } from "@/server/models/Product";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  requireAdminPermission(session, "stock.read");

  await connectToDatabase();
  const [ledger, products] = await Promise.all([
    StockLedger.find().sort({ createdAt: -1 }).limit(1000).lean(),
    Product.find().select("name sku variants").lean(),
  ]);

  const productMap = new Map();
  for (const p of products) {
    for (const v of p.variants) {
      productMap.set(v.variantSku, p.name);
    }
  }

  const headers = [
    "Date",
    "Variant SKU",
    "Product Name",
    "Transaction Type",
    "Quantity",
    "Ref Type",
    "Ref ID",
    "Reason",
    "Actor ID",
  ];

  const rows = ledger.map((l) => [
    `"${new Date(l.createdAt).toISOString()}"`,
    `"${l.variantSku}"`,
    `"${(productMap.get(l.variantSku) || "").replace(/"/g, '""')}"`,
    `"${l.type}"`,
    l.qty,
    `"${l.refType || ""}"`,
    `"${l.refId || ""}"`,
    `"${(l.reason || "").replace(/"/g, '""')}"`,
    `"${l.actorId || "System"}"`,
  ]);

  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="stock_ledger_${Date.now()}.csv"`,
    },
  });
});
