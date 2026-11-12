import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { generateAdminReportsService } from "@/server/services/admin.service";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "reports.read");

  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type") as
    | "sales_register"
    | "gst_summary"
    | "payments_refunds"
    | "outstanding"
    | "stock_valuation"
    | null;

  if (!type) {
    throw new AppError("Report type is required", 400);
  }

  const startDate = searchParams.get("startDate") || undefined;
  const endDate = searchParams.get("endDate") || undefined;

  const report = await generateAdminReportsService({
    type,
    startDate,
    endDate,
  });

  return NextResponse.json(report);
});
