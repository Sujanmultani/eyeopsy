import mongoose, { Schema, Document, Model } from "mongoose";

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "completed"
  | "cancelled"
  | "returned"
  | "on_hold";

export type OrderPaymentStatus =
  | "unpaid"
  | "payment_pending"
  | "paid"
  | "failed"
  | "refunded"
  | "partially_refunded";

export interface IOrderLine {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  name: string;
  sku: string;
  hsn: string;
  qty: number;
  unitPricePaise: number;
  gstRatePercent: number;
  lineSubtotalPaise: number;
  lineGstPaise: number;
  lineTotalPaise: number;
}

export interface IAppliedOffer {
  offerId: mongoose.Types.ObjectId;
  title: string;
  discountPaise: number;
  code?: string;
}

export interface IOrderStatusHistory {
  status: OrderStatus;
  at: Date;
  by: string; // "system", "merchant", or admin user ID
  note?: string;
}

export interface IOrderCustomer {
  name: string;
  email: string;
  phone: string;
  businessName?: string;
  gstin?: string;
}

export interface IOrderShippingAddress {
  line1: string;
  landmark?: string;
  city: string;
  state: string;
  pin: string;
}

export interface IOrder extends Document {
  orderNo: string;
  orderType?: "wholesale" | "retail";
  merchantId?: mongoose.Types.ObjectId;
  customer?: IOrderCustomer;
  source: "direct" | "quotation" | "website_retail" | "website_bulk";
  lines: IOrderLine[];
  subtotalPaise: number;
  discountPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  appliedOffers: IAppliedOffer[];
  isTrial: boolean;
  minQtyRequired: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  paymentMethod?: "cod" | "online" | "upi" | "razorpay";
  paymentFlags?: {
    needsRefund: boolean;
    amountMismatch: boolean;
  };
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  reservationExpiresAt?: Date;
  statusHistory: IOrderStatusHistory[];
  shippingAddress?: IOrderShippingAddress;
  createdAt: Date;
  updatedAt: Date;
}

const OrderLineSchema = new Schema<IOrderLine>(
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
    },
    sku: {
      type: String,
      required: true,
    },
    hsn: {
      type: String,
      required: true,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    gstRatePercent: {
      type: Number,
      required: true,
      min: 0,
    },
    lineSubtotalPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    lineGstPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    lineTotalPaise: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const AppliedOfferSchema = new Schema<IAppliedOffer>(
  {
    offerId: {
      type: Schema.Types.ObjectId,
      ref: "Offer",
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    discountPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    code: {
      type: String,
    },
  },
  { _id: false }
);

const OrderStatusHistorySchema = new Schema<IOrderStatusHistory>(
  {
    status: {
      type: String,
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
    by: {
      type: String,
      required: true,
    },
    note: {
      type: String,
    },
  },
  { _id: false }
);

const OrderShippingAddressSchema = new Schema<IOrderShippingAddress>(
  {
    line1: { type: String, required: true },
    landmark: { type: String, required: false },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pin: { type: String, required: true },
  },
  { _id: false }
);

const OrderCustomerSchema = new Schema<IOrderCustomer>(
  {
    name: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    businessName: { type: String, trim: true },
    gstin: { type: String, trim: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNo: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    orderType: {
      type: String,
      enum: ["wholesale", "retail"],
      default: "wholesale",
      index: true,
    },
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: false,
      index: true,
    },
    customer: {
      type: OrderCustomerSchema,
    },
    paymentMethod: {
      type: String,
      enum: ["cod", "online", "upi", "razorpay"],
      default: "online",
    },
    source: {
      type: String,
      enum: ["direct", "quotation", "website_retail", "website_bulk"],
      default: "direct",
      index: true,
    },
    lines: {
      type: [OrderLineSchema],
      required: true,
      validate: {
        validator: (v: IOrderLine[]) => Array.isArray(v) && v.length > 0,
        message: "Order must contain at least one item line",
      },
    },
    subtotalPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    discountPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    gstPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    shippingPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    grandTotalPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    appliedOffers: {
      type: [AppliedOfferSchema],
      default: [],
    },
    isTrial: {
      type: Boolean,
      default: false,
      index: true,
    },
    minQtyRequired: {
      type: Number,
      required: true,
      default: 50,
    },
    status: {
      type: String,
      enum: [
        "pending_payment",
        "confirmed",
        "processing",
        "packed",
        "shipped",
        "in_transit",
        "out_for_delivery",
        "delivered",
        "completed",
        "cancelled",
        "returned",
        "on_hold",
      ],
      default: "pending_payment",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "payment_pending", "paid", "failed", "refunded", "partially_refunded"],
      default: "unpaid",
      index: true,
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
    paymentFlags: {
      needsRefund: {
        type: Boolean,
        default: false,
      },
      amountMismatch: {
        type: Boolean,
        default: false,
      },
    },
    reservationExpiresAt: {
      type: Date,
      index: true,
    },
    statusHistory: {
      type: [OrderStatusHistorySchema],
      default: [],
    },
    shippingAddress: {
      type: OrderShippingAddressSchema,
    },
  },
  {
    timestamps: true,
  }
);

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);
