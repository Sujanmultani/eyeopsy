import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import {
  getProductVersionsService,
  restoreProductVersionService,
} from "@/server/services/product.service";

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "catalogue.read");

    const { id } = await params;
    await connectToDatabase();

    const versions = await getProductVersionsService(id);
    return NextResponse.json({ versions });
  }
);

export const POST = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "catalogue.write");

    const { id } = await params;
    const body = await req.json();
    const versionNumber = Number(body.versionNumber);

    if (!versionNumber || isNaN(versionNumber)) {
      throw new AppError("Valid versionNumber is required to restore.", 400);
    }

    const ip = getClientIp(req);
    await connectToDatabase();

    const { product } = await restoreProductVersionService({
      productId: id,
      versionNumber,
      adminId: session!.userId,
      adminEmail: session!.email,
      ip,
    });

    return NextResponse.json({ success: true, product });
  }
);
