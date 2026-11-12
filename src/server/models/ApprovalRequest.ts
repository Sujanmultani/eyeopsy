import mongoose, { Schema, Document, Model } from "mongoose";

export type ApprovalRequestType =
  | "manual_payment"
  | "refund"
  | "stock_adjustment";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface IApprovalRequest extends Document {
  type: ApprovalRequestType;
  payload: Record<string, unknown>;
  requestedBy: mongoose.Types.ObjectId;
  status: ApprovalStatus;
  decidedBy?: mongoose.Types.ObjectId;
  decisionReason?: string;
  decidedAt?: Date;
  executionError?: string;
  executionResult?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const ApprovalRequestSchema = new Schema<IApprovalRequest>(
  {
    type: {
      type: String,
      enum: ["manual_payment", "refund", "stock_adjustment"],
      required: true,
      index: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      required: true,
    },
    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    decidedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    decisionReason: {
      type: String,
      default: null,
    },
    decidedAt: {
      type: Date,
      default: null,
    },
    executionError: {
      type: String,
      default: null,
    },
    executionResult: {
      type: Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ApprovalRequestSchema.index({ status: 1, createdAt: -1 });
ApprovalRequestSchema.index({ type: 1, createdAt: -1 });

// Ensure unique UTR for manual payments that are pending or approved
ApprovalRequestSchema.index(
  { "payload.utr": 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: {
      type: "manual_payment",
      status: { $in: ["pending", "approved"] },
      "payload.utr": { $type: "string" },
    },
  }
);

export const ApprovalRequest: Model<IApprovalRequest> =
  mongoose.models.ApprovalRequest ||
  mongoose.model<IApprovalRequest>("ApprovalRequest", ApprovalRequestSchema);
