import mongoose, { Schema, Document, Model } from "mongoose";

export type TicketSource = "contact_form" | "merchant_portal";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface ISupportTicket extends Document {
  ticketNo: string;
  source: TicketSource;
  merchantId?: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  contactName?: string;
  businessName?: string;
  contactEmail: string;
  contactPhone?: string;
  category: string;
  subject: string;
  orderNo?: string;
  message: string;
  status: TicketStatus;
  lastReply: string;
  repliedBy?: mongoose.Types.ObjectId;
  repliedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNo: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    source: {
      type: String,
      enum: ["contact_form", "merchant_portal"],
      required: true,
      default: "merchant_portal",
      index: true,
    },
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    contactName: { type: String, trim: true },
    businessName: { type: String, trim: true },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    contactPhone: { type: String, trim: true },
    category: {
      type: String,
      required: true,
      trim: true,
      default: "General Inquiry",
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    orderNo: { type: String, trim: true },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    status: {
      type: String,
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"],
      default: "OPEN",
      index: true,
    },
    lastReply: {
      type: String,
      default:
        "Your request has been logged and assigned to the EYEOPSY support team.",
    },
    repliedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    repliedAt: { type: Date },
  },
  { timestamps: true }
);

SupportTicketSchema.index({ merchantId: 1, createdAt: -1 });
SupportTicketSchema.index({ status: 1, createdAt: -1 });

export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", SupportTicketSchema);
