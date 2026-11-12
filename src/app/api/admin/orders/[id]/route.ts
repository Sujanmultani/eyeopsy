import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Order, OrderStatus } from "@/server/models/Order";
import { updateOrderStatusByAdmin, ALLOWED_STATUS_TRANSITIONS } from "@/server/services/orders";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { z } from "zod";

const patchStatusSchema = z.object({
  status: z.enum([
    "pending_payment",
    "confirmed",
    "processing",
    "packed",
    "shipped",
    "in_transit",
    "out_for_delivery",
    "delivered",
    "completed",
    "cancelled",
    "returned",
    "on_hold",
  ]),
  note: z.string().optional(),
  expectedUpdatedAt: z.string().optional(),
});

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "orders.read");

    const { id } = await params;
    await connectToDatabase();
    const order = await Order.findById(id).populate("merchantId").lean();
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    return NextResponse.json({
      order,
      allowedNextStatuses: ALLOWED_STATUS_TRANSITIONS[order.status as OrderStatus] || [],
    });
  }
);

export const PATCH = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "orders.update");

    const ip = getClientIp(req);
    const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const { id } = await params;
    const body = await req.json();
    const validated = patchStatusSchema.parse(body);

    await connectToDatabase();
    const existingOrder = await Order.findById(id);
    if (!existingOrder) {
      throw new AppError("Order not found", 404);
    }

    // Optimistic concurrency check
    if (validated.expectedUpdatedAt) {
      const expectedTime = new Date(validated.expectedUpdatedAt).getTime();
      const actualTime = new Date(existingOrder.updatedAt).getTime();
      if (Math.abs(actualTime - expectedTime) > 1000) {
        throw new AppError("This record was changed by someone else, reload.", 409);
      }
    }

    const updated = await updateOrderStatusByAdmin({
      orderId: id,
      newStatus: validated.status,
      adminId: session!.userId,
      note: validated.note,
      ip,
    });

    return NextResponse.json({
      success: true,
      message: `Order status transitioned to ${validated.status}`,
      order: updated,
    });
  }
);
