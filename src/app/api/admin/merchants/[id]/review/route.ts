import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { reviewMerchantSchema } from "@/server/validators/merchant";
import { reviewMerchantActionService } from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";

export const POST = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "merchants.review");

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const { id } = await params;
    const body = await req.json();
    const validated = reviewMerchantSchema.parse(body);

    const result = await reviewMerchantActionService({
      merchantId: id,
      action: validated.action,
      reason: validated.reason,
      adminId: session!.userId,
      ip,
    });

    return NextResponse.json(result);
  }
);
