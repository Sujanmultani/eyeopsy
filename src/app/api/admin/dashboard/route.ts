import { NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { getAdminDashboardService } from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  requireAdminPermission(session, "orders.read");

  const data = await getAdminDashboardService();
  return NextResponse.json(data);
});
