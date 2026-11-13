import mongoose, { Schema, Document, Model } from "mongoose";

export type PaymentType = "charge" | "refund" | "manual";
export type PaymentStatus = "created" | "captured" | "failed" | "refunded";

export interface IPayment extends Document {
  orderId: mongoose.Types.ObjectId;
  merchantId?: mongoose.Types.ObjectId;
  provider: "razorpay";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  amountPaise: number;
  currency: string;
  type: PaymentType;
  status: PaymentStatus;
  method?: string;
  utr?: string;
  failureReason?: string;
  eventId?: string;
  actorId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: false,
      index: true,
    },
    provider: {
      type: String,
      default: "razorpay",
      required: true,
    },
    razorpayOrderId: {
      type: String,
      index: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      index: true,
      trim: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "INR",
      required: true,
    },
    type: {
      type: String,
      enum: ["charge", "refund", "manual"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["created", "captured", "failed", "refunded"],
      required: true,
      index: true,
    },
    method: {
      type: String,
      trim: true,
    },
    utr: {
      type: String,
      trim: true,
      index: true,
    },
    failureReason: {
      type: String,
      trim: true,
    },
    eventId: {
      type: String,
      index: true,
      trim: true,
    },
    actorId: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

PaymentSchema.index({ orderId: 1, createdAt: -1 });
PaymentSchema.index({ merchantId: 1, createdAt: -1 });

// Ensure unique UTR for manual payments to prevent reuse
PaymentSchema.index(
  { utr: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: {
      type: "manual",
      utr: { $type: "string" },
    },
  }
);

// Second guard: unique partial index on Payment.razorpayPaymentId for captured charges
PaymentSchema.index(
  { razorpayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: "charge",
      status: "captured",
      razorpayPaymentId: { $type: "string" },
    },
  }
);

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>("Payment", PaymentSchema);
