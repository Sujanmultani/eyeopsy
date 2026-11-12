import mongoose, { Schema, Document, Model } from "mongoose";

export interface IStockSummary extends Document {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  available: number;
  reserved: number;
  damaged: number;
  reorderLevel: number;
  updatedAt: Date;
}

const StockSummarySchema = new Schema<IStockSummary>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    variantSku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    available: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    reserved: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    damaged: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
    reorderLevel: {
      type: Number,
      default: 10,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const StockSummary: Model<IStockSummary> =
  mongoose.models.StockSummary || mongoose.model<IStockSummary>("StockSummary", StockSummarySchema);
