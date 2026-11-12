import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { listMerchantsService } from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { PaginationQuerySchema } from "@/server/validators/admin";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "merchants.read");

  const { searchParams } = req.nextUrl;
  const parsed = PaginationQuerySchema.parse({
    page: searchParams.get("page") || "1",
    limit: searchParams.get("limit") || "20",
    search: searchParams.get("search") || undefined,
    status: searchParams.get("status") || undefined,
  });

  const result = await listMerchantsService({
    status: parsed.status,
    search: parsed.search,
    page: parsed.page,
    limit: parsed.limit,
  });

  return NextResponse.json(result);
});
