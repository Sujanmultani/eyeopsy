import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { retryWebhookEventService } from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";

const RetrySchema = z.object({
  eventId: z.string().trim().min(1, "eventId is required"),
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "webhooks.retry");

  const ip = getClientIp(req);
  const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 30, 60);
  if (!rateLimit.success) {
    return createRateLimitResponse(rateLimit.reset);
  }

  const body = await req.json();
  const validated = RetrySchema.parse(body);

  const result = await retryWebhookEventService({
    eventId: validated.eventId,
    adminId: session!.userId,
    ip,
  });

  return NextResponse.json(result);
});
