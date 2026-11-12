import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { Product } from "@/server/models/Product";
import { Settings } from "@/server/models/Settings";
import { addStockReceiptOrAdjustment } from "@/server/services/inventory";
import { createApprovalRequestService } from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { escapeRegex } from "@/server/lib/search";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";

const stockActionSchema = z.object({
  productId: z.string().min(1, "productId is required"),
  variantSku: z.string().min(1, "variantSku is required"),
  type: z.enum(["receipt", "adjustment"]),
  qty: z.number().int().refine((val) => val !== 0, "Quantity cannot be zero"),
  reason: z.string().trim().min(3, "Reason must be at least 3 characters"),
  refId: z.string().optional(),
});

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "stock.read");

  await connectToDatabase();
  const { searchParams } = req.nextUrl;
  const variantSku = searchParams.get("variantSku");
  const lowStockOnly = searchParams.get("lowStock") === "true";
  const search = searchParams.get("search");

  const summaryQuery: Record<string, unknown> = {};

  if (lowStockOnly) {
    summaryQuery.$expr = { $lte: ["$available", "$reorderLevel"] };
  }

  if (variantSku) {
    summaryQuery.variantSku = variantSku;
  } else if (search && search.trim()) {
    const escaped = escapeRegex(search, 100);
    summaryQuery.variantSku = new RegExp(escaped, "i");
  }

  const [summaries, ledger, products] = await Promise.all([
    StockSummary.find(summaryQuery).sort({ available: 1 }).lean(),
    StockLedger.find().sort({ createdAt: -1 }).limit(100).lean(),
    Product.find().select("name sku variants").lean(),
  ]);

  const productMap = new Map();
  for (const p of products) {
    for (const v of p.variants) {
      productMap.set(v.variantSku, {
        productName: p.name,
        productSku: p.sku,
        variantLabel: v.label,
        pricePaise: v.merchantPricePaise || v.retailPricePaise,
      });
    }
  }

  const enrichedSummaries = summaries.map((s) => {
    const pInfo = productMap.get(s.variantSku) || null;
    const isLow = s.available <= s.reorderLevel;
    const suggestedReorderQty = isLow ? Math.max(50, s.reorderLevel * 3 - s.available) : 0;

    return {
      ...s,
      productInfo: pInfo,
      isLowStock: isLow,
      suggestedReorderQty,
    };
  });

  const enrichedLedger = ledger.map((l) => ({
    ...l,
    productInfo: productMap.get(l.variantSku) || null,
  }));

  return NextResponse.json({
    summaries: enrichedSummaries,
    ledger: enrichedLedger,
  });
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "stock.adjust");

  const ip = getClientIp(req);
  const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
  if (!rateLimit.success) {
    return createRateLimitResponse(rateLimit.reset);
  }

  const body = await req.json();
  const validated = stockActionSchema.parse(body);

  await connectToDatabase();
  const settings = await Settings.findOne({ key: "global" }).lean();
  const thresholdQty = settings?.stockAdjustmentApprovalThresholdQty ?? 100;

  // If adjustment quantity strictly exceeds threshold, create dual-control ApprovalRequest
  if (Math.abs(validated.qty) > thresholdQty) {
    const approvalRequest = await createApprovalRequestService({
      type: "stock_adjustment",
      payload: {
        productId: validated.productId,
        variantSku: validated.variantSku,
        qty: validated.qty,
        type: validated.type,
        reason: validated.reason,
      },
      requestedBy: session!.userId,
      ip,
    });

    return NextResponse.json({
      success: true,
      pendingApproval: true,
      message: `Stock adjustment of ${Math.abs(validated.qty)} units exceeds the single-admin threshold of ${thresholdQty}. Approval request submitted for dual-control.`,
      requestId: approvalRequest._id.toString(),
    });
  }

  await addStockReceiptOrAdjustment({
    productId: validated.productId,
    variantSku: validated.variantSku,
    type: validated.type,
    qty: validated.qty,
    reason: validated.reason,
    actorId: session!.userId,
    refId: validated.refId,
  });

  return NextResponse.json({
    success: true,
    message: `Stock ${validated.type} of ${validated.qty} units recorded successfully`,
  });
});
