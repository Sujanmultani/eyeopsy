import mongoose, { Schema, Document, Model } from "mongoose";

export type MerchantStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "needs_info"
  | "suspended";

export interface IMerchantAddress {
  line1: string;
  city: string;
  state: string;
  pin: string;
}

export interface IAuthorizedPerson {
  fullName: string;
  dob?: Date;
  role: string;
  isOwner: boolean;
}

export interface IMerchant extends Document {
  userId: mongoose.Types.ObjectId;
  applicationId: string;
  merchantCode?: string;
  businessName: string;
  businessType: string;
  businessEmail: string;
  mobile: string;
  address: IMerchantAddress;
  gstin?: string;
  pan?: string;
  authorizedPerson: IAuthorizedPerson;
  status: MerchantStatus;
  reviewNote?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  trialUsed: boolean;
  completedOrderCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const MerchantSchema = new Schema<IMerchant>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    applicationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    merchantCode: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
    },
    businessType: {
      type: String,
      required: true,
      trim: true,
    },
    businessEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      line1: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pin: { type: String, required: true },
    },
    gstin: {
      type: String,
      uppercase: true,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },
    pan: {
      type: String,
      uppercase: true,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },
    authorizedPerson: {
      fullName: { type: String, required: true },
      dob: { type: Date },
      role: { type: String, required: true },
      isOwner: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: [
        "draft",
        "submitted",
        "under_review",
        "approved",
        "rejected",
        "needs_info",
        "suspended",
      ],
      default: "submitted",
      index: true,
    },
    reviewNote: {
      type: String,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
    },
    trialUsed: {
      type: Boolean,
      default: false,
    },
    completedOrderCount: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Merchant: Model<IMerchant> =
  mongoose.models.Merchant || mongoose.model<IMerchant>("Merchant", MerchantSchema);
