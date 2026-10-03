import { AuditLog } from "@/server/models/AuditLog";

export interface LogAuditParams {
  actorId?: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  reason?: string;
  ip?: string;
}

export async function logAudit(params: LogAuditParams): Promise<void> {
  try {
    await AuditLog.create({
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      before: params.before || null,
      after: params.after || null,
      reason: params.reason,
      ip: params.ip,
    });
  } catch (err) {
    console.error("[AuditLog Error]: Failed to record audit log", err);
    // Never fail the main business transaction because of an audit log write failure
  }
}
