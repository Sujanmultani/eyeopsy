import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { decideApprovalRequestService } from "@/server/services/admin.service";
import { ApprovalRequest } from "@/server/models/ApprovalRequest";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { ApprovalDecisionSchema } from "@/server/validators/admin";

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "approvals.read");

    const { id } = await params;
    const request = await ApprovalRequest.findById(id)
      .populate("requestedBy", "email adminRole")
      .populate("decidedBy", "email adminRole")
      .lean();

    if (!request) {
      throw new AppError("Approval request not found", 404);
    }

    return NextResponse.json({ request });
  }
);

export const POST = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "approvals.decide");

    const { id } = await params;
    const body = await req.json();
    const validated = ApprovalDecisionSchema.parse(body);

    const ip = getClientIp(req);

    const result = await decideApprovalRequestService({
      requestId: id,
      action: validated.action,
      reason: validated.reason,
      decidedByAdminId: session!.userId,
      ip,
    });

    return NextResponse.json(result);
  }
);
