import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProductVersion extends Document {
  productId: mongoose.Types.ObjectId;
  versionNumber: number;
  snapshot: Record<string, unknown>;
  diff?: Record<string, { before: unknown; after: unknown }>;
  changedBy?: string;
  changedByEmail?: string;
  reason?: string;
  createdAt: Date;
}

const ProductVersionSchema = new Schema<IProductVersion>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    versionNumber: {
      type: Number,
      required: true,
      index: true,
    },
    snapshot: {
      type: Schema.Types.Mixed,
      required: true,
    },
    diff: {
      type: Schema.Types.Mixed,
    },
    changedBy: {
      type: String,
    },
    changedByEmail: {
      type: String,
    },
    reason: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

ProductVersionSchema.index({ productId: 1, versionNumber: -1 });

export const ProductVersion: Model<IProductVersion> =
  mongoose.models.ProductVersion ||
  mongoose.model<IProductVersion>("ProductVersion", ProductVersionSchema);
