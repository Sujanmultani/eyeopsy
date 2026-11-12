import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import {
  listAdminUsersService,
  createAdminUserService,
} from "@/server/services/admin.service";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { AdminUserCreateSchema } from "@/server/validators/admin";

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  requireAdminPermission(session, "admins.manage");

  const admins = await listAdminUsersService();
  return NextResponse.json({ admins });
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "admins.manage");

  const ip = getClientIp(req);
  const body = await req.json();
  const validated = AdminUserCreateSchema.parse(body);

  const newUser = await createAdminUserService({
    email: validated.email,
    adminRole: validated.adminRole,
    tempPassword: validated.tempPassword,
    createdByAdminId: session!.userId,
    ip,
  });

  return NextResponse.json({ success: true, user: newUser }, { status: 201 });
});
