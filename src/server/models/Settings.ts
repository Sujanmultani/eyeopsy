import mongoose, { Schema, Document, Model } from "mongoose";

export type MinQtyScope = "cart_total" | "per_product";

export interface ISettings extends Document {
  key: string;
  firstOrderMinQty: number;
  repeatOrderMinQty: number;
  minQtyScope: MinQtyScope;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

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
