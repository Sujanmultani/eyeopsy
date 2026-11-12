import { NextRequest, NextResponse } from "next/server";
import { expireUnpaidOrders } from "@/server/services/reservationExpiry";
import { expireQuotationsCron } from "@/server/services/quotations";
import { reconcilePendingPayments } from "@/server/services/payments";
import { verifyCronAuthorization } from "@/server/lib/cronAuth";

async function handleCron(req: NextRequest) {
  try {
    if (!verifyCronAuthorization(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Critical: Run reconcilePendingPayments BEFORE expireUnpaidOrders
    // so any payment captured by Razorpay is confirmed before expiry logic cancels it
    const reconcileResult = await reconcilePendingPayments();
    const expireResult = await expireUnpaidOrders();
    const expiredQuotationsCount = await expireQuotationsCron();

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      reconcile: reconcileResult,
      ...expireResult,
      expiredQuotationsCount,
    });
  } catch (error: unknown) {
    console.error("[CRON_EXPIRE_ORDERS_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to execute cron job" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
