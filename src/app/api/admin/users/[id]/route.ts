import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import {
  updateAdminUserRoleService,
  toggleAdminUserStatusService,
} from "@/server/services/admin.service";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { AdminRole } from "@/server/models/User";

export const PATCH = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "admins.manage");

    const { id } = await params;
    const body = await req.json();
    const ip = getClientIp(req);

    if (body.adminRole) {
      const allowedRoles = ["super_admin", "operations", "accounts", "support"];
      if (!allowedRoles.includes(body.adminRole)) {
        throw new AppError("Invalid admin role", 400);
      }

      const res = await updateAdminUserRoleService({
        targetUserId: id,
        newRole: body.adminRole as AdminRole,
        updatedByAdminId: session!.userId,
        ip,
      });

      return NextResponse.json(res);
    }

    if (body.status) {
      if (!["active", "suspended"].includes(body.status)) {
        throw new AppError("Status must be 'active' or 'suspended'", 400);
      }

      const res = await toggleAdminUserStatusService({
        targetUserId: id,
        status: body.status as "active" | "suspended",
        updatedByAdminId: session!.userId,
        ip,
      });

      return NextResponse.json(res);
    }

    throw new AppError("Either adminRole or status must be provided", 400);
  }
);
