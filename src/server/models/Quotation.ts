import mongoose, { Schema, Document, Model } from "mongoose";

export type QuotationStatus =
  | "draft"
  | "requested"
  | "under_review"
  | "quotation_prepared"
  | "sent"
  | "accepted"
  | "rejected"
  | "expired"
  | "converted"
  | "completed";

export interface IQuotationLine {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  name: string;
  sku: string;
  hsn: string;
  qty: number;
  quotedUnitPricePaise: number;
  gstRatePercent: number;
  lineSubtotalPaise?: number;
  lineGstPaise?: number;
  lineTotalPaise?: number;
}

export interface IQuotationVersion {
  version: number;
  snapshot: Record<string, unknown>;
  by: string;
  at: Date;
  reason?: string;
}

export interface IQuotation extends Document {
  quotationNo: string;
  merchantId: mongoose.Types.ObjectId;
  status: QuotationStatus;
  lines: IQuotationLine[];
  subtotalPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  remarks?: string;
  validTill: Date;
  terms?: string[];
  versions: IQuotationVersion[];
  convertedOrderId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const QuotationLineSchema = new Schema<IQuotationLine>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantSku: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      required: true,
      trim: true,
    },
    hsn: {
      type: String,
      required: true,
      trim: true,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
    },
    quotedUnitPricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    gstRatePercent: {
      type: Number,
      required: true,
      min: 0,
      default: 18,
    },
    lineSubtotalPaise: {
      type: Number,
      min: 0,
    },
    lineGstPaise: {
      type: Number,
      min: 0,
    },
    lineTotalPaise: {
      type: Number,
      min: 0,
    },
  },
  { _id: false }
);

const QuotationVersionSchema = new Schema<IQuotationVersion>(
  {
    version: { type: Number, required: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    by: { type: String, required: true },
    at: { type: Date, default: Date.now },
    reason: { type: String },
  },
  { _id: false }
);

const QuotationSchema = new Schema<IQuotation>(
  {
    quotationNo: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        "draft",
        "requested",
        "under_review",
        "quotation_prepared",
        "sent",
        "accepted",
        "rejected",
        "expired",
        "converted",
        "completed",
      ],
      default: "requested",
      index: true,
    },
    lines: {
      type: [QuotationLineSchema],
      required: true,
    },
    subtotalPaise: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    gstPaise: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    shippingPaise: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    grandTotalPaise: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    remarks: {
      type: String,
      trim: true,
    },
    validTill: {
      type: Date,
      required: true,
      index: true,
    },
    terms: {
      type: [String],
      default: [],
    },
    versions: {
      type: [QuotationVersionSchema],
      default: [],
    },
    convertedOrderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

QuotationSchema.index({ merchantId: 1, createdAt: -1 });

export const Quotation: Model<IQuotation> =
  mongoose.models.Quotation || mongoose.model<IQuotation>("Quotation", QuotationSchema);
