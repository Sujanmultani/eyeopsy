import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Order } from "@/server/models/Order";
import { releaseStock } from "@/server/services/inventory";
import { logAudit } from "@/server/lib/audit";

/**
 * Sweeps the database for orders in `pending_payment` whose reservation timer has expired.
 * Cancels each order and releases reserved inventory back to available stock.
 * Idempotent: Can safely run repeatedly.
 */
export async function expireUnpaidOrders(): Promise<{
  expiredCount: number;
  orderIds: string[];
}> {
  await connectToDatabase();

  const now = new Date();

  // Find all unpaid orders past their reservation expiry date
  const expiredOrders = await Order.find({
    status: "pending_payment",
    reservationExpiresAt: { $lt: now },
  });

  if (!expiredOrders || expiredOrders.length === 0) {
    return { expiredCount: 0, orderIds: [] };
  }

  const processedIds: string[] = [];

  for (const order of expiredOrders) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 1. Release the reserved stock
      await releaseStock(order._id, session);

      // 2. Mark order as cancelled
      order.status = "cancelled";
      order.statusHistory.push({
        status: "cancelled",
        at: new Date(),
        by: "system_cron",
        note: `Reservation timeout expired after ${order.reservationExpiresAt?.toISOString()}`,
      });

      await order.save({ session });

      // 3. Log audit event
      await logAudit(
        {
          actorId: "system_cron",
          actorRole: "system",
          action: "ORDER_RESERVATION_EXPIRED",
          entityType: "Order",
          entityId: order._id.toString(),
          before: { status: "pending_payment" },
          after: { status: "cancelled" },
          reason: "Automatic cancellation due to unpaid stock reservation expiry",
        },
        session
      );

      await session.commitTransaction();
      processedIds.push(order._id.toString());
    } catch (err) {
      await session.abortTransaction();
      console.error(`Failed to expire order ${order._id}:`, err);
    } finally {
      session.endSession();
    }
  }

  return {
    expiredCount: processedIds.length,
    orderIds: processedIds,
  };
}
