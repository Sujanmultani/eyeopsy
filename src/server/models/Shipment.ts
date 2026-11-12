import mongoose, { Schema, Document, Model } from "mongoose";

export interface IShipmentEvent {
  status: string;
  at: Date;
  note?: string;
  by?: string;
}

export interface IShipment extends Document {
  orderId: mongoose.Types.ObjectId;
  merchantId: mongoose.Types.ObjectId;
  courier: string;
  awb: string;
  trackingUrl?: string;
  status: string;
  events: IShipmentEvent[];
  shippedAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ShipmentEventSchema = new Schema<IShipmentEvent>(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    note: { type: String },
    by: { type: String },
  },
  { _id: false }
);

const ShipmentSchema = new Schema<IShipment>(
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
      required: true,
      index: true,
    },
    courier: {
      type: String,
      required: true,
      trim: true,
    },
    awb: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    trackingUrl: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      default: "manifested",
      index: true,
    },
    events: {
      type: [ShipmentEventSchema],
      default: [],
    },
    shippedAt: {
      type: Date,
    },
    deliveredAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

ShipmentSchema.index({ orderId: 1, createdAt: -1 });
ShipmentSchema.index({ merchantId: 1, createdAt: -1 });

export const Shipment: Model<IShipment> =
  mongoose.models.Shipment || mongoose.model<IShipment>("Shipment", ShipmentSchema);
