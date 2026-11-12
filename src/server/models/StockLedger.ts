import mongoose, { Schema, Document, Model } from "mongoose";

export type StockLedgerType =
  | "receipt"
  | "reserve"
  | "release"
  | "sale"
  | "return"
  | "adjustment";

export type LedgerEntryType = StockLedgerType;

export interface IStockLedger extends Document {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  type: StockLedgerType;
  qty: number; // Signed integer (+ for receipt/return/release, - for reserve/sale/adjustment)
  qtyChange?: number;
  balanceAfter?: number;
  refType?: string; // "order", "admin_adjustment", "purchase_receipt", etc.
  refId?: string; // Order ID or transaction reference
  reason?: string;
  actorId?: mongoose.Types.ObjectId | string;
  actorRole?: string;
  createdAt: Date;
}

const StockLedgerSchema = new Schema<IStockLedger>(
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
      index: true,
    },
    type: {
      type: String,
      enum: ["receipt", "reserve", "release", "sale", "return", "adjustment"],
      required: true,
      index: true,
      immutable: true,
    },
    qty: {
      type: Number,
      required: true,
      immutable: true,
    },
    qtyChange: {
      type: Number,
      immutable: true,
    },
    balanceAfter: {
      type: Number,
      immutable: true,
    },
    refType: {
      type: String,
      index: true,
      immutable: true,
    },
    refId: {
      type: String,
      index: true,
      immutable: true,
    },
    reason: {
      type: String,
      immutable: true,
    },
    actorId: {
      type: Schema.Types.Mixed,
      immutable: true,
    },
    actorRole: {
      type: String,
      immutable: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Strict append-only protection: block update and delete queries
StockLedgerSchema.pre("updateOne", function () {
  throw new Error("IMMUTABLE_ERROR: StockLedger entries cannot be updated. Use reversing adjustments.");
});

StockLedgerSchema.pre("updateMany", function () {
  throw new Error("IMMUTABLE_ERROR: StockLedger entries cannot be updated. Use reversing adjustments.");
});

StockLedgerSchema.pre("deleteOne", function () {
  throw new Error("IMMUTABLE_ERROR: StockLedger entries cannot be deleted.");
});

StockLedgerSchema.pre("deleteMany", function () {
  throw new Error("IMMUTABLE_ERROR: StockLedger entries cannot be deleted.");
});

export const StockLedger: Model<IStockLedger> =
  mongoose.models.StockLedger || mongoose.model<IStockLedger>("StockLedger", StockLedgerSchema);
