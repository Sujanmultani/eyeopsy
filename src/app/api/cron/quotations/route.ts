import { NextRequest, NextResponse } from "next/server";
import { expireQuotationsCron } from "@/server/services/quotations";
import { verifyCronAuthorization } from "@/server/lib/cronAuth";

async function handleCron(req: NextRequest) {
  try {
    if (!verifyCronAuthorization(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const expiredQuotationsCount = await expireQuotationsCron();

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      expiredQuotationsCount,
    });
  } catch (error: unknown) {
    console.error("[CRON_QUOTATIONS_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to execute quotation expiry cron" },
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
