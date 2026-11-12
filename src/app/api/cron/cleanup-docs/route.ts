import { NextRequest, NextResponse } from "next/server";
import { cleanupUnattachedDocumentsService } from "@/server/services/merchant.service";
import { verifyCronAuthorization } from "@/server/lib/cronAuth";

async function handleCron(req: NextRequest) {
  try {
    if (!verifyCronAuthorization(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await cleanupUnattachedDocumentsService();

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (error: unknown) {
    console.error("[CRON_CLEANUP_DOCS_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to execute document cleanup cron job" },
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
