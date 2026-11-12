import mongoose, { Schema, Document, Model } from "mongoose";

export type OtpPurpose = "login" | "signup_email" | "password_reset";

export interface IOtp extends Document {
  userId?: mongoose.Types.ObjectId;
  identifier: string; // email or user id
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  verifiedAt?: Date;
  challengeId?: string;
  ipHash?: string;
  resendCount?: number;
  lastResentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OtpSchema = new Schema<IOtp>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    identifier: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ["login", "signup_email", "password_reset"],
      required: true,
      index: true,
    },
    codeHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: "30m" }, // MongoDB TTL auto-cleanup after 30 min
    },
    attempts: {
      type: Number,
      default: 0,
    },
    verifiedAt: {
      type: Date,
      default: null,
      index: true,
    },
    challengeId: {
      type: String,
      index: true,
      sparse: true,
    },
    ipHash: {
      type: String,
    },
    resendCount: {
      type: Number,
      default: 0,
    },
    lastResentAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export const Otp: Model<IOtp> =
  mongoose.models.Otp || mongoose.model<IOtp>("Otp", OtpSchema);
