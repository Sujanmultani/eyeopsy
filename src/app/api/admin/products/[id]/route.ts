import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Product } from "@/server/models/Product";
import { StockSummary } from "@/server/models/StockSummary";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import {
  updateProductService,
  discontinueProductService,
  hardDeleteProductService,
} from "@/server/services/product.service";

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "catalogue.read");

    const { id } = await params;
    await connectToDatabase();
    const product = await Product.findById(id)
      .populate("categoryId", "name slug")
      .populate("subcategoryId", "name slug");
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    const variantSkus = product.variants.map((v) => v.variantSku);
    const stockSummaries = await StockSummary.find({ variantSku: { $in: variantSkus } }).lean();

    return NextResponse.json({ product, stockSummaries });
  }
);

export const PUT = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    const { id } = await params;
    const body = await req.json();

    if (body.status === "active") {
      requireAdminPermission(session, "catalogue.publish");
    } else {
      requireAdminPermission(session, "catalogue.write");
    }

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    await connectToDatabase();

    const { product } = await updateProductService({
      id,
      data: body,
      adminId: session!.userId,
      adminEmail: session!.email,
      ip,
    });

    return NextResponse.json({ success: true, product });
  }
);

export const DELETE = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "catalogue.write");

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const { id } = await params;
    const { searchParams } = req.nextUrl;
    const hard = searchParams.get("hard") === "true";

    await connectToDatabase();

    if (hard) {
      // Hard delete only allowed for unreferenced drafts
      await hardDeleteProductService(id, session!.userId, ip);
      return NextResponse.json({ success: true, message: "Product deleted permanently" });
    }

    // Default: Soft delete only -> sets status to 'discontinued'
    await discontinueProductService(id, session!.userId, ip);
    return NextResponse.json({ success: true, message: "Product discontinued successfully" });
  }
);
