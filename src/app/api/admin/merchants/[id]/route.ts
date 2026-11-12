import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { getAdminMerchantDetailService } from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "merchants.read");

    const { id } = await params;
    const detail = await getAdminMerchantDetailService(id);

    // Support role cannot view sensitive KYC documents / download URLs
    if (session?.adminRole === "support") {
      detail.documents = detail.documents.map((d) => ({
        ...d,
        signedUrl: "",
        cloudinaryPublicId: undefined,
      }));
    }

    return NextResponse.json(detail);
  }
);
