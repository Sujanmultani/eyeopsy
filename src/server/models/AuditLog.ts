import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAuditLog extends Document {
  actorId?: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  reason?: string;
  ip?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    actorId: {
      type: String,
      index: true,
    },
    actorRole: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      required: true,
      index: true,
    },
    entityId: {
      type: String,
      required: true,
      index: true,
    },
    before: {
      type: Schema.Types.Mixed,
      default: null,
    },
    after: {
      type: Schema.Types.Mixed,
      default: null,
    },
    reason: {
      type: String,
    },
    ip: {
      type: String,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable append-only
  }
);

// Prevent updates and deletions at schema level
AuditLogSchema.pre("updateOne", function () {
  throw new Error("AuditLog is append-only and cannot be updated");
});
AuditLogSchema.pre("updateMany", function () {
  throw new Error("AuditLog is append-only and cannot be updated");
});
AuditLogSchema.pre("findOneAndUpdate", function () {
  throw new Error("AuditLog is append-only and cannot be updated");
});
AuditLogSchema.pre("deleteOne", function () {
  throw new Error("AuditLog is append-only and cannot be deleted");
});
AuditLogSchema.pre("deleteMany", function () {
  throw new Error("AuditLog is append-only and cannot be deleted");
});
AuditLogSchema.pre("findOneAndDelete", function () {
  throw new Error("AuditLog is append-only and cannot be deleted");
});

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
