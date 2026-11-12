import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICartLine {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  qty: number;
}

export interface ICart extends Document {
  merchantId: mongoose.Types.ObjectId;
  lines: ICartLine[];
  createdAt: Date;
  updatedAt: Date;
}

const CartLineSchema = new Schema<ICartLine>(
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
    qty: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer",
      },
    },
  },
  { _id: false }
);

const CartSchema = new Schema<ICart>(
  {
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: true,
      unique: true,
      index: true,
    },
    lines: {
      type: [CartLineSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Cart: Model<ICart> =
  mongoose.models.Cart || mongoose.model<ICart>("Cart", CartSchema);
