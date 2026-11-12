import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Shipment, IShipment } from "@/server/models/Shipment";
import { Order, OrderStatus } from "@/server/models/Order";
import { Merchant } from "@/server/models/Merchant";
import { User } from "@/server/models/User";
import { updateOrderStatusByAdmin } from "@/server/services/orders";
import { logAudit } from "@/server/lib/audit";
import { sendEmail, renderBrandedEmailHtml } from "@/server/lib/email";

// Map shipment statuses to Order statuses
const SHIPMENT_TO_ORDER_STATUS: Record<string, OrderStatus> = {
  manifested: "packed",
  shipped: "shipped",
  in_transit: "in_transit",
  out_for_delivery: "out_for_delivery",
  delivered: "delivered",
};

/**
 * Validates AWB number format: Alphanumeric with optional hyphens/underscores, 6 to 35 characters.
 */
export function validateAwb(awb: string): boolean {
  if (!awb || typeof awb !== "string") return false;
  return /^[A-Za-z0-9_-]{6,35}$/.test(awb.trim());
}

/**
 * Creates or updates shipment information for an order.
 * Updates order status strictly through updateOrderStatusByAdmin to respect ALLOWED_STATUS_TRANSITIONS.
 * Sends emails on 'shipped' and 'delivered'.
 */
export async function createOrUpdateShipment(params: {
  orderId: string;
  courier: string;
  awb: string;
  trackingUrl?: string;
  status: string;
  note?: string;
  adminId: string;
  ip?: string;
}): Promise<IShipment> {
  await connectToDatabase();

  const { orderId, courier, awb, trackingUrl, status, note, adminId, ip } = params;

  if (!validateAwb(awb)) {
    throw new Error("Invalid AWB format. Must be 6-35 alphanumeric characters.");
  }

  if (!courier || courier.trim().length === 0) {
    throw new Error("Courier name is required");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error("Order not found");
  }

  let shipment = await Shipment.findOne({ orderId: order._id });

  const now = new Date();
  const event = {
    status,
    at: now,
    note: note || `Shipment marked as ${status} with ${courier} (AWB: ${awb})`,
    by: adminId,
  };

  if (!shipment) {
    shipment = await Shipment.create({
      orderId: order._id,
      merchantId: order.merchantId,
      courier: courier.trim(),
      awb: awb.trim(),
      trackingUrl: trackingUrl?.trim(),
      status,
      events: [event],
      shippedAt: status === "shipped" ? now : undefined,
      deliveredAt: status === "delivered" ? now : undefined,
    });
  } else {
    shipment.courier = courier.trim();
    shipment.awb = awb.trim();
    if (trackingUrl) shipment.trackingUrl = trackingUrl.trim();
    shipment.status = status;
    shipment.events.push(event);
    if (status === "shipped" && !shipment.shippedAt) {
      shipment.shippedAt = now;
    }
    if (status === "delivered" && !shipment.deliveredAt) {
      shipment.deliveredAt = now;
    }
    await shipment.save();
  }

  // Update order status if mapped and different
  const targetOrderStatus = SHIPMENT_TO_ORDER_STATUS[status];
  if (targetOrderStatus && targetOrderStatus !== order.status) {
    await updateOrderStatusByAdmin({
      orderId: order._id.toString(),
      newStatus: targetOrderStatus,
      adminId,
      note: `Status synchronized from shipment update: ${status} (AWB: ${awb})`,
      ip,
    });
  }

  await logAudit({
    actorId: adminId,
    actorRole: "admin",
    action: "SHIPMENT_UPDATED",
    entityType: "Shipment",
    entityId: shipment._id.toString(),
    after: {
      orderId: order._id.toString(),
      courier,
      awb,
      status,
    },
    reason: note || `Shipment updated to ${status}`,
    ip,
  });

  // Send email notifications on 'shipped' and 'delivered'
  if (status === "shipped" || status === "delivered") {
    try {
      const merchant = await Merchant.findById(order.merchantId);
      if (merchant) {
        const user = await User.findById(merchant.userId);
        if (user?.email) {
          const isShipped = status === "shipped";
          const subject = isShipped
            ? `Your Order ${order.orderNo} Has Been Shipped | EYEOPSY`
            : `Your Order ${order.orderNo} Has Been Delivered | EYEOPSY`;

          const content = isShipped
            ? `
              <p>Great news! Your wholesale optical order <strong>${order.orderNo}</strong> has been shipped via <strong>${courier}</strong>.</p>
              <p><strong>AWB / Tracking Number:</strong> ${awb}</p>
              ${trackingUrl ? `<p><a href="${trackingUrl}" style="color: #F26A21; font-weight: bold;">Click here to track your package</a></p>` : ""}
            `
            : `
              <p>Your order <strong>${order.orderNo}</strong> has been delivered successfully.</p>
              <p>You can access your GST tax invoice anytime from your Merchant Portal.</p>
            `;

          await sendEmail({
            to: user.email,
            subject,
            html: renderBrandedEmailHtml({
              heading: isShipped ? "Order Shipped" : "Order Delivered",
              subheading: `Order ${order.orderNo}`,
              bodyHtml: content,
            }),
          });
        }
      }
    } catch (e) {
      console.error("[Email Error]: Failed to send shipment status email", e);
    }
  }

  return shipment;
}

/**
 * Gets shipment details for an order (with tenant ownership check).
 */
export async function getShipmentByOrderId(
  orderId: string,
  merchantId?: string
): Promise<IShipment | null> {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return null;
  }

  const query: Record<string, unknown> = {
    orderId: new mongoose.Types.ObjectId(orderId),
  };

  if (merchantId) {
    query.merchantId = new mongoose.Types.ObjectId(merchantId);
  }

  return Shipment.findOne(query);
}
