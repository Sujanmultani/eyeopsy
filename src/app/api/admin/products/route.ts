import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import {
  createProductService,
  listProductsService,
} from "@/server/services/product.service";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.read");

  await connectToDatabase();
  const searchParams = Object.fromEntries(req.nextUrl.searchParams.entries());
  const result = await listProductsService(searchParams);

  return NextResponse.json(result);
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  const body = await req.json();

  if (body.status === "active") {
    requireAdminPermission(session, "catalogue.publish");
  } else {
    requireAdminPermission(session, "catalogue.write");
  }

  const ip = getClientIp(req);
  const rateLimit = await checkRateLimit(`admin_write:ip:${ip}`, 100, 60);
  if (!rateLimit.success) {
    return createRateLimitResponse(rateLimit.reset);
  }

  await connectToDatabase();

  const { product } = await createProductService({
    data: body,
    adminId: session!.userId,
    ip,
  });

  return NextResponse.json({ success: true, product }, { status: 201 });
});
