import mongoose, { Schema, Document, Model } from "mongoose";

export type UserRole = "merchant" | "admin" | "consumer";
export type UserStatus = "active" | "suspended" | "locked";

export interface IUser extends Document {
  email: string;
  mobile?: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  failedLoginCount: number;
  lockUntil?: Date | null;
  lastLoginAt?: Date | null;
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
    lockUntil: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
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
