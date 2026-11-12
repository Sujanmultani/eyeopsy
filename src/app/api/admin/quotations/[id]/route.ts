import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { getQuotationById, adminUpdateQuotation } from "@/server/services/quotations";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { Quotation } from "@/server/models/Quotation";

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "quotations.read");

    const { id } = await params;
    const quotation = await getQuotationById(id);
    if (!quotation) {
      throw new AppError("Quotation not found", 404);
    }

    return NextResponse.json({ quotation });
  }
);

export const PATCH = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "quotations.write");

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const { id } = await params;
    const body = await req.json();
    const { action, lines, shippingPaise, validTill, terms, remarks, reason, expectedUpdatedAt } = body;

    if (!reason || typeof reason !== "string" || reason.trim().length === 0) {
      throw new AppError("A reason is mandatory for any quotation update", 400);
    }

    // Optimistic concurrency control
    const existingQuotation = await Quotation.findById(id);
    if (!existingQuotation) {
      throw new AppError("Quotation not found", 404);
    }

    if (expectedUpdatedAt) {
      const expectedTime = new Date(expectedUpdatedAt).getTime();
      const actualTime = new Date(existingQuotation.updatedAt).getTime();
      if (Math.abs(actualTime - expectedTime) > 1000) {
        throw new AppError("This record was changed by someone else, reload.", 409);
      }
    }

    const quotation = await adminUpdateQuotation({
      quotationId: id,
      adminId: session!.userId,
      action,
      lines,
      shippingPaise,
      validTill: validTill ? new Date(validTill) : undefined,
      terms,
      remarks,
      reason: reason.trim(),
      ip,
    });

    return NextResponse.json({
      success: true,
      quotation,
    });
  }
);
