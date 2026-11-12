import mongoose, { Schema, Document, Model } from "mongoose";

export type DocumentType =
  | "gst_certificate"
  | "business_pan"
  | "shop_license"
  | "udyam"
  | "identity_pan";

export type DocumentStatus = "submitted" | "verified" | "rejected";

export interface IMerchantDocument extends Document {
  merchantId?: mongoose.Types.ObjectId;
  type: DocumentType;
  cloudinaryPublicId: string;
  mimeType: string;
  size: number;
  status: DocumentStatus;
  reviewNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const MerchantDocumentSchema = new Schema<IMerchantDocument>(
  {
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: false,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "gst_certificate",
        "business_pan",
        "shop_license",
        "udyam",
        "identity_pan",
      ],
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["submitted", "verified", "rejected"],
      default: "submitted",
      index: true,
    },
    reviewNote: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export const MerchantDocument: Model<IMerchantDocument> =
  mongoose.models.MerchantDocument ||
  mongoose.model<IMerchantDocument>("MerchantDocument", MerchantDocumentSchema);
