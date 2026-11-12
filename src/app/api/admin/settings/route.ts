import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { getPlatformSettings, updatePlatformSettings } from "@/server/services/orderRules";
import { Settings } from "@/server/models/Settings";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";

const updateSettingsSchema = z.object({
  firstOrderMinQty: z.number().int().min(1, "First order min quantity must be at least 1").optional(),
  repeatOrderMinQty: z.number().int().min(1, "Repeat order min quantity must be at least 1").optional(),
  minQtyScope: z.enum(["cart_total", "per_product"]).optional(),
  trialEnabled: z.boolean().optional(),
  trialQty: z.number().int().min(1).optional(),
  reservationMinutes: z.number().int().min(5).optional(),
  defaultGstPercent: z.number().min(0).max(28).optional(),
  paymentApprovalThresholdPaise: z.number().int().min(0).optional(),
  refundApprovalThresholdPaise: z.number().int().min(0).optional(),
  stockAdjustmentApprovalThresholdQty: z.number().int().min(1).optional(),
  offerBands: z.array(
    z.object({
      minPaise: z.number().int().min(0),
      maxPaise: z.number().int().nullable(),
      offerIds: z.array(z.string()),
    })
  ).optional(),
  reason: z.string().trim().min(3, "Reason is required to update settings (minimum 3 characters)"),
  expectedUpdatedAt: z.string().optional(),
});

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  requireAdminPermission(session, "settings.read");

  const settings = await getPlatformSettings();
  return NextResponse.json({
    firstOrderMinQty: settings.firstOrderMinQty,
    repeatOrderMinQty: settings.repeatOrderMinQty,
    minQtyScope: settings.minQtyScope,
    trialEnabled: settings.trialEnabled,
    trialQty: settings.trialQty,
    reservationMinutes: settings.reservationMinutes,
    defaultGstPercent: settings.defaultGstPercent,
    paymentApprovalThresholdPaise: settings.paymentApprovalThresholdPaise ?? 500000,
    refundApprovalThresholdPaise: settings.refundApprovalThresholdPaise ?? 500000,
    stockAdjustmentApprovalThresholdQty: settings.stockAdjustmentApprovalThresholdQty ?? 100,
    offerBands: settings.offerBands,
    updatedAt: settings.updatedAt,
  });
});

export const PUT = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "settings.write");

  const ip = getClientIp(req);
  const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
  if (!rateLimit.success) {
    return createRateLimitResponse(rateLimit.reset);
  }

  const body = await req.json();
  const validated = updateSettingsSchema.parse(body);

  const currentSettings = await Settings.findOne({ key: "global" });
  if (currentSettings && validated.expectedUpdatedAt) {
    const expectedTime = new Date(validated.expectedUpdatedAt).getTime();
    const actualTime = new Date(currentSettings.updatedAt).getTime();
    if (Math.abs(actualTime - expectedTime) > 1000) {
      throw new AppError("This record was changed by someone else, reload.", 409);
    }
  }

  // Update base settings through updatePlatformSettings
  const updated = await updatePlatformSettings({
    adminId: session!.userId,
    firstOrderMinQty: validated.firstOrderMinQty,
    repeatOrderMinQty: validated.repeatOrderMinQty,
    minQtyScope: validated.minQtyScope,
    trialEnabled: validated.trialEnabled,
    trialQty: validated.trialQty,
    reservationMinutes: validated.reservationMinutes,
    defaultGstPercent: validated.defaultGstPercent,
    reason: validated.reason,
    ip,
  });

  // Update threshold fields if specified
  if (
    validated.paymentApprovalThresholdPaise !== undefined ||
    validated.refundApprovalThresholdPaise !== undefined ||
    validated.stockAdjustmentApprovalThresholdQty !== undefined
  ) {
    if (validated.paymentApprovalThresholdPaise !== undefined) {
      updated.paymentApprovalThresholdPaise = validated.paymentApprovalThresholdPaise;
    }
    if (validated.refundApprovalThresholdPaise !== undefined) {
      updated.refundApprovalThresholdPaise = validated.refundApprovalThresholdPaise;
    }
    if (validated.stockAdjustmentApprovalThresholdQty !== undefined) {
      updated.stockAdjustmentApprovalThresholdQty = validated.stockAdjustmentApprovalThresholdQty;
    }
    await updated.save();
  }

  return NextResponse.json({
    success: true,
    message: "Platform settings updated successfully",
    settings: {
      firstOrderMinQty: updated.firstOrderMinQty,
      repeatOrderMinQty: updated.repeatOrderMinQty,
      minQtyScope: updated.minQtyScope,
      trialEnabled: updated.trialEnabled,
      trialQty: updated.trialQty,
      reservationMinutes: updated.reservationMinutes,
      defaultGstPercent: updated.defaultGstPercent,
      paymentApprovalThresholdPaise: updated.paymentApprovalThresholdPaise,
      refundApprovalThresholdPaise: updated.refundApprovalThresholdPaise,
      stockAdjustmentApprovalThresholdQty: updated.stockAdjustmentApprovalThresholdQty,
      offerBands: updated.offerBands,
      updatedAt: updated.updatedAt,
    },
  });
});
