import mongoose, { Schema, Document, Model } from "mongoose";

export type InvoiceType = "invoice" | "credit_note" | "external_bill";

export interface IInvoiceParty {
  name: string;
  companyName?: string;
  gstin?: string;
  address: string;
  state: string;
  stateCode?: string;
}

export interface IInvoiceLineSnapshot {
  productId?: mongoose.Types.ObjectId;
  variantSku: string;
  name: string;
  hsn: string;
  qty: number;
  ratePaise: number;
  taxableValuePaise: number;
  gstRatePercent: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalPaise: number;
}

export interface IInvoiceSnapshot {
  seller: {
    name: string;
    gstin: string;
    address: string;
    state: string;
    stateCode: string;
  };
  buyer: IInvoiceParty;
  placeOfSupply: string;
  lines: IInvoiceLineSnapshot[];
  subtotalPaise: number;
  discountPaise: number;
  cgstTotalPaise: number;
  sgstTotalPaise: number;
  igstTotalPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  amountInWords: string;
  notes?: string;
  terms?: string[];
}

export interface IExternalBill {
  billNo: string;
  billDate: Date;
  reference?: string;
  fileId: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}

export interface IInvoice extends Document {
  invoiceNo: string;
  type: InvoiceType;
  orderId?: mongoose.Types.ObjectId;
  merchantId?: mongoose.Types.ObjectId;
  originalInvoiceId?: mongoose.Types.ObjectId;
  immutableSnapshot?: IInvoiceSnapshot;
  externalBill?: IExternalBill;
  createdAt: Date;
  updatedAt: Date;
}

const InvoicePartySchema = new Schema<IInvoiceParty>(
  {
    name: { type: String, required: true },
    companyName: { type: String },
    gstin: { type: String, uppercase: true, trim: true },
    address: { type: String, required: true },
    state: { type: String, required: true },
    stateCode: { type: String },
  },
  { _id: false }
);

const InvoiceLineSnapshotSchema = new Schema<IInvoiceLineSnapshot>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    variantSku: { type: String, required: true },
    name: { type: String, required: true },
    hsn: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    ratePaise: { type: Number, required: true, min: 0 },
    taxableValuePaise: { type: Number, required: true, min: 0 },
    gstRatePercent: { type: Number, required: true, min: 0 },
    cgstPaise: { type: Number, required: true, default: 0 },
    sgstPaise: { type: Number, required: true, default: 0 },
    igstPaise: { type: Number, required: true, default: 0 },
    totalPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const InvoiceSnapshotSchema = new Schema<IInvoiceSnapshot>(
  {
    seller: {
      name: { type: String, required: true },
      gstin: { type: String, required: true, uppercase: true },
      address: { type: String, required: true },
      state: { type: String, required: true },
      stateCode: { type: String, required: true },
    },
    buyer: {
      type: InvoicePartySchema,
      required: true,
    },
    placeOfSupply: { type: String, required: true },
    lines: {
      type: [InvoiceLineSnapshotSchema],
      required: true,
    },
    subtotalPaise: { type: Number, required: true, min: 0 },
    discountPaise: { type: Number, required: true, default: 0 },
    cgstTotalPaise: { type: Number, required: true, default: 0 },
    sgstTotalPaise: { type: Number, required: true, default: 0 },
    igstTotalPaise: { type: Number, required: true, default: 0 },
    roundOffPaise: { type: Number, required: true, default: 0 },
    grandTotalPaise: { type: Number, required: true, min: 0 },
    amountInWords: { type: String, required: true },
    notes: { type: String },
    terms: { type: [String], default: [] },
  },
  { _id: false }
);

const ExternalBillSchema = new Schema<IExternalBill>(
  {
    billNo: { type: String, required: true },
    billDate: { type: Date, required: true },
    reference: { type: String },
    fileId: { type: String, required: true },
    fileUrl: { type: String },
    fileName: { type: String },
    fileSize: { type: Number },
  },
  { _id: false }
);

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNo: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["invoice", "credit_note", "external_bill"],
      required: true,
      index: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      index: true,
    },
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: false,
      index: true,
    },
    originalInvoiceId: {
      type: Schema.Types.ObjectId,
      ref: "Invoice",
      index: true,
    },
    immutableSnapshot: {
      type: InvoiceSnapshotSchema,
    },
    externalBill: {
      type: ExternalBillSchema,
    },
  },
  {
    timestamps: true,
  }
);

InvoiceSchema.index({ merchantId: 1, createdAt: -1 });
InvoiceSchema.index({ orderId: 1, type: 1 });

export const Invoice: Model<IInvoice> =
  mongoose.models.Invoice || mongoose.model<IInvoice>("Invoice", InvoiceSchema);
