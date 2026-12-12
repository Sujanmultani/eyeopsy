import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Order, IOrder } from "@/server/models/Order";
import { Invoice } from "@/server/models/Invoice";
import { Shipment } from "@/server/models/Shipment";
import { Merchant } from "@/server/models/Merchant";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { withApiErrors, AppError } from "@/server/lib/errors";

export const GET = withApiErrors(async (req: NextRequest) => {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  const ipLimit = await checkRateLimit(`order_track:ip:${ip}`, 40, 60);
  if (!ipLimit.success && !ipLimit.serviceUnavailable) {
    return createRateLimitResponse(ipLimit.reset);
  }

  const session = await getServerSession();
  const { searchParams } = req.nextUrl;
  const orderNoParam = searchParams.get("orderNo")?.trim().toUpperCase();
  const emailParam = searchParams.get("email")?.trim().toLowerCase();

  await connectToDatabase();

  let orders: IOrder[] = [];

  if (orderNoParam && emailParam) {
    // Public / guest lookup requires BOTH exact orderNo AND matching email
    orders = await Order.find({
      orderNo: orderNoParam,
      "customer.email": emailParam,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
  } else if (session) {
    if (session.role === "merchant") {
      const merchant = await Merchant.findOne({ userId: session.userId }).lean();
      if (merchant) {
        orders = await Order.find({
          $or: [
            { merchantId: merchant._id },
            { "customer.email": session.email.toLowerCase() },
          ],
        })
          .sort({ createdAt: -1 })
          .limit(25)
          .lean();
      }
    } else {
      orders = await Order.find({
        "customer.email": session.email.toLowerCase(),
      })
        .sort({ createdAt: -1 })
        .limit(25)
        .lean();
    }
  } else {
    throw new AppError(
      "Please enter both your Order Number and Email Address to track your order, or sign in to view your order history.",
      400
    );
  }

  const orderIds = orders.map((o) => o._id);
  const [invoices, shipments] = await Promise.all([
    Invoice.find({ orderId: { $in: orderIds }, type: "invoice" })
      .select("_id invoiceNo orderId")
      .lean(),
    Shipment.find({ orderId: { $in: orderIds } })
      .select("orderId courier awb trackingUrl status shippedAt deliveredAt")
      .lean(),
  ]);

  const invByOrder = new Map(
    invoices.map((i) => [
      i.orderId?.toString(),
      { id: i._id.toString(), invoiceNo: i.invoiceNo },
    ])
  );
  const shipByOrder = new Map(
    shipments.map((s) => [s.orderId.toString(), s])
  );

  return NextResponse.json({
    authenticated: Boolean(session),
    userEmail: session?.email || null,
    orders: orders.map((o) => {
      const idStr = o._id.toString();
      const inv = invByOrder.get(idStr) || null;
      const ship = shipByOrder.get(idStr) || null;
      return {
        id: idStr,
        orderNo: o.orderNo,
        orderType: o.orderType || "retail",
        status: o.status,
        paymentStatus: o.paymentStatus,
        grandTotalPaise: o.grandTotalPaise,
        lines: o.lines.map((l) => ({
          name: l.name,
          variantSku: l.variantSku,
          qty: l.qty,
          unitPricePaise: l.unitPricePaise,
          lineTotalPaise: l.lineTotalPaise,
        })),
        customer: o.customer
          ? {
              name: o.customer.name,
              email: o.customer.email,
              businessName: o.customer.businessName,
            }
          : null,
        shippingAddress: o.shippingAddress || null,
        statusHistory: o.statusHistory || [],
        invoice: inv,
        shipment: ship
          ? {
              courier: ship.courier,
              awb: ship.awb,
              trackingUrl: ship.trackingUrl,
              status: ship.status,
              shippedAt: ship.shippedAt,
              deliveredAt: ship.deliveredAt,
            }
          : null,
        createdAt: o.createdAt,
      };
    }),
  });
});
