import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Category } from "@/server/models/Category";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";
import mongoose from "mongoose";

const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  slug: z.string().trim().min(2, "Slug must be at least 2 characters").toLowerCase(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().default(0),
  status: z.enum(["active", "inactive"]).default("active"),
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

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.read");

  await connectToDatabase();
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  return NextResponse.json({ categories });
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.write");

  const ip = getClientIp(req);
  const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
  if (!rateLimit.success) {
    return createRateLimitResponse(rateLimit.reset);
  }

  const body = await req.json();
  const validated = createCategorySchema.parse(body);

  await connectToDatabase();

  const existing = await Category.findOne({ slug: validated.slug });
  if (existing) {
    throw new AppError("Category slug already exists", 409);
  }

  const parentObjectId = validated.parentId && mongoose.Types.ObjectId.isValid(validated.parentId)
    ? new mongoose.Types.ObjectId(validated.parentId)
    : undefined;

  const category = await Category.create({
    name: validated.name,
    slug: validated.slug,
    parentId: parentObjectId,
    sortOrder: validated.sortOrder,
    status: validated.status,
    hsnDefault: validated.hsnDefault,
    attributeDefinitions: validated.attributeDefinitions || [],
  });

  await logAudit({
    actorId: session!.userId,
    actorRole: "admin",
    action: "CATEGORY_CREATED",
    entityType: "Category",
    entityId: category._id.toString(),
    after: category.toObject() as unknown as Record<string, unknown>,
    reason: "New category created by admin",
    ip,
  });

  return NextResponse.json({ success: true, category }, { status: 201 });
});
