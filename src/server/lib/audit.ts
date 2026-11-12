import mongoose from "mongoose";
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
  userAgent?: string;
}

export async function logAudit(
  params: LogAuditParams,
  session?: mongoose.ClientSession
): Promise<void> {
  const auditData = {
    actorId: params.actorId,
    actorRole: params.actorRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    before: params.before || null,
    after: params.after || null,
    reason: params.reason,
    ip: params.ip,
  };

  if (session) {
    // Inside transactions: write with session and do NOT swallow errors.
    // The transaction must fail if the audit write fails.
    await AuditLog.create([auditData], { session });
  } else {
    // Outside transactions: safe try/catch so secondary analytics do not crash non-transactional flows
    try {
      await AuditLog.create(auditData);
    } catch (err) {
      console.error("[AuditLog Error]: Failed to record audit log", err);
    }
  }
}
