import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Order, IOrder, OrderStatus } from "@/server/models/Order";
import { Merchant } from "@/server/models/Merchant";
import { Cart } from "@/server/models/Cart";
import { Quotation } from "@/server/models/Quotation";
import { calculateCart, InputCartLine } from "@/server/services/pricing";
import { validateOrderQuantity, getPlatformSettings } from "@/server/services/orderRules";
import { reserveStock, releaseStock, recordSaleStock, recordReturnStock } from "@/server/services/inventory";
import { generateOrderNumber } from "@/server/lib/counter";
import { logAudit } from "@/server/lib/audit";

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled", "on_hold"],
  processing: ["packed", "cancelled", "on_hold"],
  packed: ["shipped", "on_hold"],
  shipped: ["in_transit", "on_hold"],
  in_transit: ["out_for_delivery", "on_hold"],
  out_for_delivery: ["delivered", "on_hold"],
  delivered: ["completed", "returned"],
  on_hold: ["confirmed", "processing", "packed", "shipped", "cancelled"],
  completed: ["returned"],
  cancelled: [],
  returned: [],
};

/**
 * Creates an order in ONE transaction:
 * 1. Validates merchant status
 * 2. Recalculates pricing server-side
 * 3. Validates order quantities & trial rules
 * 4. Generates atomic order number
 * 5. Creates Order document with reservation timer
 * 6. Reserves inventory atomically
 * 7. Clears merchant cart
 * 8. Writes audit log
 */
export async function createOrder(params: {
  merchantId: string | mongoose.Types.ObjectId;
  cartLines?: InputCartLine[];
  shippingAddress?: {
    line1: string;
    city: string;
    state: string;
    pin: string;
  };
  source?: "direct" | "quotation";
  isTrial?: boolean;
  quotationId?: string;
}): Promise<IOrder> {
  await connectToDatabase();

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { merchantId, cartLines = [], shippingAddress, source = "direct", isTrial, quotationId } = params;

    // 1. Validate Merchant Status
    const merchant = await Merchant.findById(merchantId).session(session);
    if (!merchant) {
      throw new Error("Merchant account not found");
    }

    if (merchant.status !== "approved") {
      throw new Error("Only approved merchants can place wholesale orders");
    }

    let orderLines: Array<{
      productId: mongoose.Types.ObjectId;
      variantSku: string;
      name: string;
      sku: string;
      hsn: string;
      qty: number;
      unitPricePaise: number;
      gstRatePercent: number;
      lineSubtotalPaise: number;
      lineGstPaise: number;
      lineTotalPaise: number;
    }> = [];
    let subtotalPaise = 0;
    let discountPaise = 0;
    let gstPaise = 0;
    let shippingPaise = 0;
    let grandTotalPaise = 0;
    let appliedOffers: Array<{ offerId: mongoose.Types.ObjectId; title: string; discountPaise: number; code?: string }> = [];
    let requiredMinQty = 50;
    let isTrialCalculated = Boolean(isTrial);

    // 2. Either Quotation Path or Direct Cart Path
    if (quotationId) {
      const quotation = await Quotation.findOne({
        _id: new mongoose.Types.ObjectId(quotationId),
        merchantId: merchant._id,
      }).session(session);

      if (!quotation) {
        throw new Error("Quotation not found or unauthorized");
      }

      if (!["sent", "quotation_prepared"].includes(quotation.status)) {
        throw new Error(`Quotation cannot be accepted in status '${quotation.status}'`);
      }

      if (new Date() > quotation.validTill) {
        quotation.status = "expired";
        await quotation.save({ session });
        throw new Error("Quotation has expired and cannot be accepted.");
      }

      // Validate quantities against MOQ rules
      const quantityValidation = await validateOrderQuantity(
        merchant._id,
        quotation.lines.map((l) => ({ productId: l.productId, quantity: l.qty })),
        session,
        { isTrialOrder: false }
      );
      requiredMinQty = quantityValidation.requiredMinQty;
      isTrialCalculated = false;

      orderLines = quotation.lines.map((l) => {
        const lineSubtotal = l.qty * l.quotedUnitPricePaise;
        const lineGst = Math.round((lineSubtotal * l.gstRatePercent) / 100);
        return {
          productId: l.productId,
          variantSku: l.variantSku,
          name: l.name,
          sku: l.sku,
          hsn: l.hsn,
          qty: l.qty,
          unitPricePaise: l.quotedUnitPricePaise,
          gstRatePercent: l.gstRatePercent,
          lineSubtotalPaise: lineSubtotal,
          lineGstPaise: lineGst,
          lineTotalPaise: lineSubtotal + lineGst,
        };
      });

      subtotalPaise = quotation.subtotalPaise;
      discountPaise = 0;
      gstPaise = quotation.gstPaise;
      shippingPaise = quotation.shippingPaise || 0;
      grandTotalPaise = quotation.grandTotalPaise;
    } else {
      // Direct Cart Pricing & Validation
      const priceCalculation = await calculateCart(merchant._id, cartLines, session);

      const quantityValidation = await validateOrderQuantity(
        merchant._id,
        cartLines.map((l) => ({ productId: l.productId, quantity: l.qty })),
        session,
        { isTrialOrder: Boolean(isTrial) }
      );

      requiredMinQty = quantityValidation.requiredMinQty;
      isTrialCalculated = quantityValidation.isTrial;

      orderLines = priceCalculation.lines.map((l) => ({
        productId: l.productId,
        variantSku: l.variantSku,
        name: l.name,
        sku: l.sku,
        hsn: l.hsn,
        qty: l.qty,
        unitPricePaise: l.unitPricePaise,
        gstRatePercent: l.gstRatePercent,
        lineSubtotalPaise: l.lineSubtotalPaise,
        lineGstPaise: l.lineGstPaise,
        lineTotalPaise: l.lineTotalPaise,
      }));

      subtotalPaise = priceCalculation.subtotalPaise;
      discountPaise = priceCalculation.discountPaise;
      gstPaise = priceCalculation.gstPaise;
      shippingPaise = priceCalculation.shippingPaise;
      grandTotalPaise = priceCalculation.grandTotalPaise;
      appliedOffers = priceCalculation.appliedOffers;
    }

    // 4. Fetch settings for reservation timeout
    const settings = await getPlatformSettings(session);
    const reservationMinutes = settings.reservationMinutes || 30;
    const reservationExpiresAt = new Date(Date.now() + reservationMinutes * 60 * 1000);

    // 5. Generate Atomic Order Number
    const orderNo = await generateOrderNumber(session);

    // Default shipping address from merchant profile if not provided
    const addressSnapshot = shippingAddress || {
      line1: merchant.address.line1,
      city: merchant.address.city,
      state: merchant.address.state,
      pin: merchant.address.pin,
    };

    // 6. Create Order Document
    const orderDocs = await Order.create(
      [
        {
          orderNo,
          merchantId: merchant._id,
          source: quotationId ? "quotation" : source,
          lines: orderLines,
          subtotalPaise,
          discountPaise,
          gstPaise,
          shippingPaise,
          grandTotalPaise,
          appliedOffers,
          isTrial: isTrialCalculated,
          minQtyRequired: requiredMinQty,
          status: "pending_payment",
          paymentStatus: "unpaid",
          reservationExpiresAt,
          statusHistory: [
            {
              status: "pending_payment",
              at: new Date(),
              by: merchant._id.toString(),
              note: quotationId
                ? `Order created from quotation ${quotationId}. Stock reserved for 30 minutes pending payment.`
                : "Order created. Stock reserved for 30 minutes pending payment.",
            },
          ],
          shippingAddress: addressSnapshot,
        },
      ],
      { session }
    );

    const order = orderDocs[0];

    // 7. Atomically Reserve Stock
    await reserveStock(
      order._id,
      orderLines.map((l) => ({ productId: l.productId, variantSku: l.variantSku, qty: l.qty })),
      session
    );

    // 8. If quotation, mark converted; else clear cart
    if (quotationId) {
      await Quotation.findByIdAndUpdate(
        quotationId,
        {
          $set: {
            status: "converted",
            convertedOrderId: order._id,
          },
        },
        { session }
      );
    } else {
      await Cart.findOneAndUpdate(
        { merchantId: merchant._id },
        { $set: { lines: [] } },
        { session }
      );
    }

    // 9. Write Immutable Audit Log
    await logAudit(
      {
        actorId: merchant.userId.toString(),
        actorRole: "merchant",
        action: "ORDER_CREATED",
        entityType: "Order",
        entityId: order._id.toString(),
        after: {
          orderNo: order.orderNo,
          grandTotalPaise: order.grandTotalPaise,
          itemCount: order.lines.length,
          status: order.status,
        },
        reason: `New ${isTrialCalculated ? "Trial" : "Wholesale"} Order created by merchant`,
      },
      session
    );

    await session.commitTransaction();
    return order;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Merchant: List orders belonging strictly to the requesting merchant.
 */
export async function getMerchantOrders(
  merchantId: string | mongoose.Types.ObjectId,
  options?: { status?: string; page?: number; limit?: number }
) {
  await connectToDatabase();

  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(50, Math.max(1, options?.limit || 20));
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {
    merchantId: new mongoose.Types.ObjectId(merchantId),
  };

  if (options?.status && options.status !== "all") {
    query.status = options.status;
  }

  const [orders, total] = await Promise.all([
    Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(query),
  ]);

  return {
    orders,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Merchant: Get single order with strict tenant ownership check.
 * Returns 404/null if not owned by this merchant.
 */
export async function getMerchantOrderById(
  merchantId: string | mongoose.Types.ObjectId,
  orderId: string
): Promise<IOrder | null> {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return null;
  }

  const order = await Order.findOne({
    _id: new mongoose.Types.ObjectId(orderId),
    merchantId: new mongoose.Types.ObjectId(merchantId),
  });

  return order;
}

/**
 * Admin: Update order status with strict allowed status transition verification.
 */
export async function updateOrderStatusByAdmin(params: {
  orderId: string;
  newStatus: OrderStatus;
  adminId: string;
  note?: string;
  ip?: string;
  session?: mongoose.ClientSession;
}): Promise<IOrder> {
  await connectToDatabase();

  let session = params.session;
  let ownsSession = false;

  if (!session && mongoose.connection.readyState === 1 && typeof mongoose.startSession === "function") {
    try {
      session = await mongoose.startSession();
      session.startTransaction();
      ownsSession = true;
    } catch {
      session = undefined;
    }
  }

  try {
    const orderQuery = Order.findById(params.orderId);
    if (session) orderQuery.session(session);
    const order = await orderQuery;
    if (!order) {
      throw new Error("Order not found");
    }

    const currentStatus = order.status;
    const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];

    if (!allowed.includes(params.newStatus)) {
      throw new Error(
        `Invalid status transition: Cannot change order from '${currentStatus}' to '${params.newStatus}'. Allowed: ${allowed.join(", ") || "none"}`
      );
    }

    // Stock ledger updates based on status transitions:
    // 1. Cancel before shipping releases reserved inventory
    if (
      params.newStatus === "cancelled" &&
      ["pending_payment", "confirmed", "on_hold"].includes(currentStatus)
    ) {
      await releaseStock(order._id, session);
    }

    // 2. Shipped moves reserved inventory to actual sale
    if (params.newStatus === "shipped") {
      await recordSaleStock(order._id, session);
    }

    // 3. Return after delivery restores returned stock to available pool
    if (params.newStatus === "returned") {
      await recordReturnStock(order._id, session);
    }

    order.status = params.newStatus;
    order.statusHistory.push({
      status: params.newStatus,
      at: new Date(),
      by: params.adminId,
      note: params.note || `Status updated to ${params.newStatus} by admin`,
    });

    const updated = await order.save({ session });

    await logAudit(
      {
        actorId: params.adminId,
        actorRole: "admin",
        action: "ORDER_STATUS_UPDATED",
        entityType: "Order",
        entityId: order._id.toString(),
        before: { status: currentStatus },
        after: { status: params.newStatus },
        reason: params.note || `Admin status update to ${params.newStatus}`,
        ip: params.ip,
      },
      session
    );

    if (session && ownsSession) {
      await session.commitTransaction();
    }
    return updated;
  } catch (error) {
    if (session && ownsSession) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    if (session && ownsSession) {
      session.endSession();
    }
  }
}
