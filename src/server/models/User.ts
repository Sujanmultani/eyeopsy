import mongoose, { Schema, Document, Model } from "mongoose";

export type UserRole = "merchant" | "admin" | "consumer";
export type AdminRole = "super_admin" | "operations" | "accounts" | "support";
export type UserStatus = "active" | "suspended" | "locked";

export interface IUser extends Document {
  email: string;
  mobile?: string;
  passwordHash: string;
  role: UserRole;
  adminRole?: AdminRole;
  status: UserStatus;
  forcePasswordReset?: boolean;
  failedLoginCount: number;
  hourlyFailedCount?: number;
  hourlyFailedResetAt?: Date | null;
  lockUntil?: Date | null;
  lastLoginAt?: Date | null;
  lastLoginIpUaHash?: string | null;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    mobile: {
      type: String,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["merchant", "admin", "consumer"],
      default: "merchant",
      index: true,
    },
    adminRole: {
      type: String,
      enum: ["super_admin", "operations", "accounts", "support"],
      default: "super_admin",
      index: true,
    },
    forcePasswordReset: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["active", "suspended", "locked"],
      default: "active",
      index: true,
    },
    failedLoginCount: {
      type: Number,
      default: 0,
    },
    hourlyFailedCount: {
      type: Number,
      default: 0,
    },
    hourlyFailedResetAt: {
      type: Date,
      default: null,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    lastLoginIpUaHash: {
      type: String,
      default: null,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
