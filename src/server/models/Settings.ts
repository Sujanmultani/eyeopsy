import mongoose, { Schema, Document, Model } from "mongoose";

export type MinQtyScope = "cart_total" | "per_product";

export interface IOfferBand {
  minPaise: number;
  maxPaise: number | null;
  offerIds: mongoose.Types.ObjectId[];
}

export interface ISettings extends Document {
  key: string;
  firstOrderMinQty: number;
  repeatOrderMinQty: number;
  minQtyScope: MinQtyScope;
  trialEnabled: boolean;
  trialQty: number;
  reservationMinutes: number;
  defaultGstPercent: number;
  paymentApprovalThresholdPaise: number;
  refundApprovalThresholdPaise: number;
  stockAdjustmentApprovalThresholdQty: number;
  offerBands: IOfferBand[];
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const OfferBandSchema = new Schema<IOfferBand>(
  {
    minPaise: { type: Number, required: true, min: 0 },
    maxPaise: { type: Number, default: null },
    offerIds: [{ type: Schema.Types.ObjectId, ref: "Offer" }],
  },
  { _id: false }
);

const SettingsSchema = new Schema<ISettings>(
  {
    key: {
      type: String,
      default: "global",
      unique: true,
      required: true,
      index: true,
    },
    firstOrderMinQty: {
      type: Number,
      default: 50,
      min: 1,
      required: true,
    },
    repeatOrderMinQty: {
      type: Number,
      default: 100,
      min: 1,
      required: true,
    },
    minQtyScope: {
      type: String,
      enum: ["cart_total", "per_product"],
      default: "cart_total",
      required: true,
    },
    trialEnabled: {
      type: Boolean,
      default: false,
    },
    trialQty: {
      type: Number,
      default: 10,
      min: 1,
    },
    reservationMinutes: {
      type: Number,
      default: 30,
      min: 5,
    },
    defaultGstPercent: {
      type: Number,
      default: 18,
      min: 0,
      max: 28,
    },
    paymentApprovalThresholdPaise: {
      type: Number,
      default: 500000, // 5,000 INR
      min: 0,
    },
    refundApprovalThresholdPaise: {
      type: Number,
      default: 500000, // 5,000 INR
      min: 0,
    },
    stockAdjustmentApprovalThresholdQty: {
      type: Number,
      default: 100,
      min: 1,
    },
    offerBands: {
      type: [OfferBandSchema],
      default: [
        { minPaise: 0, maxPaise: 2000000, offerIds: [] }, // 0 to Rs 20,000
        { minPaise: 2000000, maxPaise: 5000000, offerIds: [] }, // Rs 20,000 to Rs 50,000
        { minPaise: 5000000, maxPaise: null, offerIds: [] }, // Rs 50,000+
      ],
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

export const Settings: Model<ISettings> =
  mongoose.models.Settings || mongoose.model<ISettings>("Settings", SettingsSchema);
