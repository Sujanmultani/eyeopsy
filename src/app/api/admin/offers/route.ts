import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Offer } from "@/server/models/Offer";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";
import mongoose from "mongoose";

const createOfferSchema = z.object({
  title: z.string().trim().min(2, "Title is required"),
  type: z.enum(["percent", "flat", "free_shipping"]),
  value: z.number().min(0, "Value must be non-negative"),
  minOrderPaise: z.number().int().min(0).default(0),
  categoryId: z.string().nullable().optional(),
  productId: z.string().nullable().optional(),
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
  usageLimitPerMerchant: z.number().int().min(1).optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  requireAdminPermission(session, "offers.read");

  await connectToDatabase();
  const offers = await Offer.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ offers });
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "offers.write");

  const ip = getClientIp(req);
  const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
  if (!rateLimit.success) {
    return createRateLimitResponse(rateLimit.reset);
  }

  const body = await req.json();
  const validated = createOfferSchema.parse(body);

  await connectToDatabase();

  const offer = await Offer.create({
    title: validated.title,
    type: validated.type,
    value: validated.value,
    minOrderPaise: validated.minOrderPaise,
    categoryId: validated.categoryId && mongoose.Types.ObjectId.isValid(validated.categoryId)
      ? new mongoose.Types.ObjectId(validated.categoryId)
      : undefined,
    productId: validated.productId && mongoose.Types.ObjectId.isValid(validated.productId)
      ? new mongoose.Types.ObjectId(validated.productId)
      : undefined,
    validFrom: validated.validFrom ? new Date(validated.validFrom) : new Date(),
    validTo: validated.validTo ? new Date(validated.validTo) : undefined,
    usageLimitPerMerchant: validated.usageLimitPerMerchant,
    status: validated.status,
  });

  await logAudit({
    actorId: session!.userId,
    actorRole: "admin",
    action: "OFFER_CREATED",
    entityType: "Offer",
    entityId: offer._id.toString(),
    after: offer.toObject() as unknown as Record<string, unknown>,
    reason: "New offer created by admin",
    ip,
  });

  return NextResponse.json({ success: true, offer }, { status: 201 });
});
