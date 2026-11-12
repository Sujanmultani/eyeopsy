import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Product } from "@/server/models/Product";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import mongoose from "mongoose";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.read");

  const { searchParams } = req.nextUrl;
  const sku = searchParams.get("sku");
  const slug = searchParams.get("slug");
  const excludeId = searchParams.get("excludeId");

  await connectToDatabase();

  const query: Record<string, unknown> = {};
  if (excludeId && mongoose.Types.ObjectId.isValid(excludeId)) {
    query._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
  }

  if (sku) {
    const existingSku = await Product.findOne({ ...query, sku: sku.trim() }).lean();
    return NextResponse.json({ field: "sku", isUnique: !existingSku });
  }

  if (slug) {
    const existingSlug = await Product.findOne({ ...query, slug: slug.trim().toLowerCase() }).lean();
    return NextResponse.json({ field: "slug", isUnique: !existingSlug });
  }

  return NextResponse.json({ isUnique: true });
});
