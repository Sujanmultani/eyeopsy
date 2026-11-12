import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Order } from "@/server/models/Order";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { escapeRegex } from "@/server/lib/search";
import { PaginationQuerySchema } from "@/server/validators/admin";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "orders.read");

  await connectToDatabase();
  const { searchParams } = req.nextUrl;
  const parsed = PaginationQuerySchema.parse({
    page: searchParams.get("page") || "1",
    limit: searchParams.get("limit") || "20",
    search: searchParams.get("search") || undefined,
  });

  const statusParam = searchParams.get("status");
  const paymentStatus = searchParams.get("paymentStatus");
  const merchantId = searchParams.get("merchantId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const query: Record<string, unknown> = {};

  if (statusParam && statusParam !== "all") {
    const statuses = statusParam.split(",").map((s) => s.trim()).filter(Boolean);
    if (statuses.length === 1) {
      query.status = statuses[0];
    } else if (statuses.length > 1) {
      query.status = { $in: statuses };
    }
  }

  if (paymentStatus && paymentStatus !== "all") {
    query.paymentStatus = paymentStatus;
  }

  if (merchantId && mongoose.Types.ObjectId.isValid(merchantId)) {
    query.merchantId = new mongoose.Types.ObjectId(merchantId);
  }

  if (parsed.search) {
    const escaped = escapeRegex(parsed.search, 100);
    query.orderNo = new RegExp(escaped, "i");
  }

  if (startDate || endDate) {
    const dateQuery: Record<string, Date> = {};
    if (startDate) dateQuery.$gte = new Date(startDate);
    if (endDate) dateQuery.$lte = new Date(endDate);
    query.createdAt = dateQuery;
  }

  const skip = (parsed.page - 1) * parsed.limit;

  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate("merchantId", "businessName merchantCode applicationId contactPerson email mobile")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsed.limit)
      .lean(),
    Order.countDocuments(query),
  ]);

  return NextResponse.json({
    orders,
    pagination: {
      total,
      page: parsed.page,
      limit: parsed.limit,
      totalPages: Math.ceil(total / parsed.limit) || 1,
    },
  });
});
