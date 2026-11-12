import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { listQuotations } from "@/server/services/quotations";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { PaginationQuerySchema } from "@/server/validators/admin";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "quotations.read");

  const { searchParams } = req.nextUrl;
  const parsed = PaginationQuerySchema.parse({
    page: searchParams.get("page") || "1",
    limit: searchParams.get("limit") || "20",
    status: searchParams.get("status") || undefined,
  });

  const merchantId = searchParams.get("merchantId") || undefined;

  const result = await listQuotations({
    merchantId,
    status: parsed.status,
    page: parsed.page,
    limit: parsed.limit,
  });

  return NextResponse.json(result);
});
