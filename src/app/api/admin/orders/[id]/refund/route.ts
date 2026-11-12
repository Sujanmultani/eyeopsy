import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getServerSession } from "@/server/lib/auth";
import { processOrderRefund } from "@/server/services/payments";
import { createApprovalRequestService } from "@/server/services/admin.service";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { RefundSchema } from "@/server/validators/admin";
import { Order } from "@/server/models/Order";
import { Payment } from "@/server/models/Payment";
import { Settings } from "@/server/models/Settings";
import { formatPaise } from "@/server/lib/indianCurrency";

export const POST = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "payments.refund");

    const ip = getClientIp(req);
    const rateLimitRes = await checkRateLimit(`admin_refund:${session!.userId}`, 20, 60);
    if (!rateLimitRes.success) {
      return createRateLimitResponse(rateLimitRes.reset);
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid order ID", 400);
    }

    const body = await req.json();
    const validated = RefundSchema.parse(body);

    const order = await Order.findById(id);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.paymentStatus !== "paid" && order.paymentStatus !== "partially_refunded") {
      throw new AppError(`Cannot refund order with payment status '${order.paymentStatus}'`, 400);
    }

    // Validate that refund amount does not exceed captured minus already refunded
    const [capturedPayments, refundedPayments] = await Promise.all([
      Payment.find({ orderId: order._id, type: "charge", status: "captured" }).select("amountPaise").lean(),
      Payment.find({ orderId: order._id, type: "refund", status: "refunded" }).select("amountPaise").lean(),
    ]);

    const totalCaptured = capturedPayments.reduce((s, p) => s + (p.amountPaise || 0), 0);
    const totalRefunded = refundedPayments.reduce((s, p) => s + (p.amountPaise || 0), 0);
    const remainingRefundable = totalCaptured - totalRefunded;

    if (validated.amountPaise > remainingRefundable) {
      throw new AppError(
        `Refund amount (${formatPaise(validated.amountPaise)}) exceeds remaining captured balance (${formatPaise(remainingRefundable)}).`,
        400
      );
    }

    // Check threshold from Settings
    const settings = await Settings.findOne({ key: "global" }).lean();
    const thresholdPaise = settings?.refundApprovalThresholdPaise ?? 500000; // 5,000 INR default

    if (validated.amountPaise > thresholdPaise) {
      // Exceeds threshold -> Create ApprovalRequest for dual-control
      const approvalRequest = await createApprovalRequestService({
        type: "refund",
        payload: {
          orderId: order._id.toString(),
          orderNo: order.orderNo,
          amountPaise: validated.amountPaise,
          reason: validated.reason,
        },
        requestedBy: session!.userId,
        ip,
      });

      return NextResponse.json({
        success: true,
        pendingApproval: true,
        message: `Refund of ${formatPaise(validated.amountPaise)} exceeds the approval threshold (${formatPaise(thresholdPaise)}). Approval request submitted for dual-control.`,
        requestId: approvalRequest._id.toString(),
      });
    }

    // Below or equal to threshold -> Execute refund immediately
    const result = await processOrderRefund({
      orderId: id,
      amountPaise: validated.amountPaise,
      reason: validated.reason,
      adminId: session!.userId,
      ip,
    });

    return NextResponse.json(result);
  }
);
