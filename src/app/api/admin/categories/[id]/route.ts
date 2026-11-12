import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Category } from "@/server/models/Category";
import { Product } from "@/server/models/Product";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";
import mongoose from "mongoose";

const updateCategorySchema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().min(2).toLowerCase().optional(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
  status: z.enum(["active", "inactive"]).optional(),
  hsnDefault: z.string().optional(),
  attributeDefinitions: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(1),
        type: z.enum(["text", "select", "number", "boolean"]),
        options: z.array(z.string()).optional(),
        required: z.boolean().optional(),
      })
    )
    .optional(),
});

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "catalogue.read");

    const { id } = await params;
    await connectToDatabase();
    const category = await Category.findById(id);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    return NextResponse.json({ category });
  }
);

export const PUT = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "catalogue.write");

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const { id } = await params;
    const body = await req.json();
    const validated = updateCategorySchema.parse(body);

    await connectToDatabase();
    const category = await Category.findById(id);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    const before = category.toObject();

    if (validated.slug && validated.slug !== category.slug) {
      const existing = await Category.findOne({ slug: validated.slug, _id: { $ne: id } });
      if (existing) {
        throw new AppError("Category slug already in use", 409);
      }
    }

    if (validated.name !== undefined) category.name = validated.name;
    if (validated.slug !== undefined) category.slug = validated.slug;
    if (validated.sortOrder !== undefined) category.sortOrder = validated.sortOrder;
    if (validated.status !== undefined) category.status = validated.status;
    if (validated.hsnDefault !== undefined) category.hsnDefault = validated.hsnDefault;
    if (validated.attributeDefinitions !== undefined) category.attributeDefinitions = validated.attributeDefinitions;
    if (validated.parentId !== undefined) {
      category.parentId = validated.parentId && mongoose.Types.ObjectId.isValid(validated.parentId)
        ? new mongoose.Types.ObjectId(validated.parentId)
        : undefined;
    }

    const updated = await category.save();

    await logAudit({
      actorId: session!.userId,
      actorRole: "admin",
      action: "CATEGORY_UPDATED",
      entityType: "Category",
      entityId: category._id.toString(),
      before: before as unknown as Record<string, unknown>,
      after: updated.toObject() as unknown as Record<string, unknown>,
      reason: "Category updated by admin",
      ip,
    });

    return NextResponse.json({ success: true, category: updated });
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
    await connectToDatabase();

    const category = await Category.findById(id);
    if (!category) {
      throw new AppError("Category not found", 404);
    }

    // Check if products exist in category
    const productCount = await Product.countDocuments({ categoryId: id });
    if (productCount > 0) {
      throw new AppError(`Cannot delete category: contains ${productCount} products. Move products first.`, 409);
    }

    await Category.findByIdAndDelete(id);

    await logAudit({
      actorId: session!.userId,
      actorRole: "admin",
      action: "CATEGORY_DELETED",
      entityType: "Category",
      entityId: id,
      reason: "Category deleted by admin",
      ip,
    });

    return NextResponse.json({ success: true, message: "Category deleted" });
  }
);
