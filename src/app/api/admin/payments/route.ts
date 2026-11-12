import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getServerSession } from "@/server/lib/auth";
import { listPayments } from "@/server/services/payments";
import { createApprovalRequestService } from "@/server/services/admin.service";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { ManualPaymentSchema, PaginationQuerySchema } from "@/server/validators/admin";
import { Order } from "@/server/models/Order";
import { formatPaise } from "@/server/lib/indianCurrency";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "payments.read");

  const { searchParams } = req.nextUrl;
  const parsed = PaginationQuerySchema.parse({
    page: searchParams.get("page") || "1",
    limit: searchParams.get("limit") || "20",
    status: searchParams.get("status") || undefined,
  });

  const type = searchParams.get("type") || undefined;
  const merchantId = searchParams.get("merchantId") || undefined;
  const needsRefundOnly = searchParams.get("needsRefund") === "true";

  const result = await listPayments({
    merchantId,
    type,
    status: parsed.status,
    needsRefundOnly,
    page: parsed.page,
    limit: parsed.limit,
  });

  return NextResponse.json(result);
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "payments.manual");

  const ip = getClientIp(req);
  const rateLimitRes = await checkRateLimit(`admin_manual_payment:${session!.userId}`, 20, 60);
  if (!rateLimitRes.success) {
    return createRateLimitResponse(rateLimitRes.reset);
  }

  const body = await req.json();
  const validated = ManualPaymentSchema.parse(body);
  const orderId = body.orderId;

  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw new AppError("Invalid or missing orderId", 400);
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  // Hard validation: manual payment amount must equal the outstanding order amount
  if (validated.amountPaise !== order.grandTotalPaise) {
    throw new AppError(
      `Manual payment amount (${formatPaise(validated.amountPaise)}) must exactly equal the order total amount (${formatPaise(order.grandTotalPaise)}).`,
      422
    );
  }

  if (order.paymentStatus === "paid") {
    throw new AppError("Order has already been paid in full.", 400);
  }

  // Dual-control: ALL manual payments create an ApprovalRequest
  const approvalRequest = await createApprovalRequestService({
    type: "manual_payment",
    payload: {
      orderId: order._id.toString(),
      orderNo: order.orderNo,
      amountPaise: validated.amountPaise,
      method: validated.method,
      utr: validated.utr,
      reason: validated.reason,
    },
    requestedBy: session!.userId,
    ip,
  });

  return NextResponse.json({
    success: true,
    pendingApproval: true,
    message: "Manual payment submitted for dual-control approval. Another administrator must review and approve before it takes effect.",
    requestId: approvalRequest._id.toString(),
  });
});
