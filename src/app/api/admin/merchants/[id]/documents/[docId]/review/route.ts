import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { reviewMerchantDocumentService } from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { z } from "zod";

const DocumentReviewSchema = z.object({
  status: z.enum(["verified", "rejected"]),
  reviewNote: z.string().trim().optional(),
});

export const POST = withApiErrors(
  async (
    req: NextRequest,
    { params }: { params: Promise<{ id: string; docId: string }> }
  ) => {
    const session = await getServerSession();
    requireAdminPermission(session, "merchants.review");

    const { docId } = await params;
    const body = await req.json();
    const validated = DocumentReviewSchema.parse(body);

    const ip = getClientIp(req);

    const result = await reviewMerchantDocumentService({
      documentId: docId,
      status: validated.status,
      reviewNote: validated.reviewNote,
      adminId: session!.userId,
      ip,
    });

    return NextResponse.json(result);
  }
);
