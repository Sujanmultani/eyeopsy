import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { queryAuditLogsService } from "@/server/services/admin.service";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "audit.read");

  const ip = getClientIp(req);
  const { searchParams } = req.nextUrl;
  const actorId = searchParams.get("actorId") || undefined;
  const action = searchParams.get("action") || undefined;
  const entityType = searchParams.get("entityType") || undefined;
  const entityId = searchParams.get("entityId") || undefined;
  const search = searchParams.get("search") || undefined;
  const startDate = searchParams.get("startDate") || undefined;
  const endDate = searchParams.get("endDate") || undefined;

  // Retrieve up to 1000 logs for export
  const result = await queryAuditLogsService({
    actorId,
    action,
    entityType,
    entityId,
    search,
    startDate,
    endDate,
    limit: 1000,
  });

  // Audit this export action
  await logAudit({
    actorId: session!.userId,
    actorRole: "admin",
    action: "AUDIT_LOG_EXPORTED",
    entityType: "AuditLog",
    entityId: "bulk_export",
    reason: `Audit logs exported to CSV by admin ${session!.email}`,
    ip,
  });

  const headers = ["Timestamp", "Actor ID", "Actor Role", "Action", "Entity Type", "Entity ID", "Reason", "IP"];
  const rows = result.logs.map((l) => [
    `"${new Date(l.createdAt).toISOString()}"`,
    `"${l.actorId || "System"}"`,
    `"${l.actorRole || "N/A"}"`,
    `"${l.action}"`,
    `"${l.entityType}"`,
    `"${l.entityId}"`,
    `"${(l.reason || "").replace(/"/g, '""')}"`,
    `"${l.ip || ""}"`,
  ]);

  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="audit_logs_${Date.now()}.csv"`,
    },
  });
});
