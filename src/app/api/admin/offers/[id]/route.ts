import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Offer } from "@/server/models/Offer";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";
import mongoose from "mongoose";

const updateOfferSchema = z.object({
  title: z.string().trim().min(2).optional(),
  type: z.enum(["percent", "flat", "free_shipping"]).optional(),
  value: z.number().min(0).optional(),
  minOrderPaise: z.number().int().min(0).optional(),
  categoryId: z.string().nullable().optional(),
  productId: z.string().nullable().optional(),
  validFrom: z.string().optional(),
  validTo: z.string().optional(),
  usageLimitPerMerchant: z.number().int().min(1).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "offers.read");

    const { id } = await params;
    await connectToDatabase();
    const offer = await Offer.findById(id);
    if (!offer) {
      throw new AppError("Offer not found", 404);
    }

    return NextResponse.json({ offer });
  }
);

export const PUT = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "offers.write");

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const { id } = await params;
    const body = await req.json();
    const validated = updateOfferSchema.parse(body);

    await connectToDatabase();
    const offer = await Offer.findById(id);
    if (!offer) {
      throw new AppError("Offer not found", 404);
    }

    const before = offer.toObject();

    if (validated.title !== undefined) offer.title = validated.title;
    if (validated.type !== undefined) offer.type = validated.type;
    if (validated.value !== undefined) offer.value = validated.value;
    if (validated.minOrderPaise !== undefined) offer.minOrderPaise = validated.minOrderPaise;
    if (validated.status !== undefined) offer.status = validated.status;
    if (validated.usageLimitPerMerchant !== undefined) offer.usageLimitPerMerchant = validated.usageLimitPerMerchant;

    if (validated.categoryId !== undefined) {
      offer.categoryId = validated.categoryId && mongoose.Types.ObjectId.isValid(validated.categoryId)
        ? new mongoose.Types.ObjectId(validated.categoryId)
        : undefined;
    }

    if (validated.productId !== undefined) {
      offer.productId = validated.productId && mongoose.Types.ObjectId.isValid(validated.productId)
        ? new mongoose.Types.ObjectId(validated.productId)
        : undefined;
    }

    if (validated.validFrom !== undefined) {
      offer.validFrom = validated.validFrom ? new Date(validated.validFrom) : offer.validFrom;
    }

    if (validated.validTo !== undefined) {
      offer.validTo = validated.validTo ? new Date(validated.validTo) : undefined;
    }

    const updated = await offer.save();

    await logAudit({
      actorId: session!.userId,
      actorRole: "admin",
      action: "OFFER_UPDATED",
      entityType: "Offer",
      entityId: offer._id.toString(),
      before: before as unknown as Record<string, unknown>,
      after: updated.toObject() as unknown as Record<string, unknown>,
      reason: "Offer updated by admin",
      ip,
    });

    return NextResponse.json({ success: true, offer: updated });
  }
);

export const DELETE = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "offers.write");

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const { id } = await params;
    await connectToDatabase();
    const offer = await Offer.findById(id);
    if (!offer) {
      throw new AppError("Offer not found", 404);
    }

    await Offer.findByIdAndDelete(id);

    await logAudit({
      actorId: session!.userId,
      actorRole: "admin",
      action: "OFFER_DELETED",
      entityType: "Offer",
      entityId: id,
      reason: "Offer deleted by admin",
      ip,
    });

    return NextResponse.json({ success: true, message: "Offer deleted" });
  }
);
