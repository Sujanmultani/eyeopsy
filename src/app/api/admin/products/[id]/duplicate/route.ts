import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { duplicateProductService } from "@/server/services/product.service";

export const POST = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "catalogue.write");

    const { id } = await params;
    await connectToDatabase();

    const { product } = await duplicateProductService(id, session!.userId);

    return NextResponse.json({ success: true, product }, { status: 201 });
  }
);
