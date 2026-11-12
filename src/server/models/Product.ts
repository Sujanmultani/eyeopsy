import mongoose, { Schema, Document, Model } from "mongoose";
import "./Category";

export interface IPriceTier {
  minQty: number;
  pricePaise: number;
}

export interface IProductVariant {
  variantSku: string;
  label: string;
  pack?: string;
  color?: string;
  barcode?: string;
  weightGrams?: number;
  dimensions?: string;
  status?: "active" | "paused" | "discontinued";
  retailPricePaise: number;
  merchantPricePaise: number;
  mrpPaise: number;
  stockTracked: boolean;
  tiers?: IPriceTier[];
}

export interface IProductImage {
  url: string;
  publicId?: string;
  isPrimary?: boolean;
  alt: string;
  sortOrder?: number;
}

export type ProductStatus =
  | "draft"
  | "in_review"
  | "approved"
  | "active"
  | "paused"
  | "discontinued";

export type ProductVisibility =
  | "public"
  | "merchants_only"
  | "verified_merchants_only"
  | "verified_only";

export interface IProduct extends Document {
  sku: string;
  name: string;
  slug: string;
  brand: string;
  categoryId: mongoose.Types.ObjectId;
  subcategoryId?: mongoose.Types.ObjectId;
  collectionNames: string[];
  tagline?: string;
  shortDescription?: string;
  description: string;
  features: string[];
  attributes: Record<string, unknown>;
  tags: string[];
  usageInstructions?: string;
  seoTitle?: string;
  seoDescription?: string;
  images: IProductImage[];
  videoUrl?: string;
  model3dUrl?: string;
  variants: IProductVariant[];
  hsn: string;
  gstRatePercent: number;
  taxCategory?: string;
  minQtyOverride?: number;
  trialEligible: boolean;
  quotationRequired: boolean;
  visibility: ProductVisibility;
  status: ProductStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const PriceTierSchema = new Schema<IPriceTier>(
  {
    minQty: { type: Number, required: true, min: 1 },
    pricePaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const ProductVariantSchema = new Schema<IProductVariant>(
  {
    variantSku: {
      type: String,
      required: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    pack: {
      type: String,
      trim: true,
    },
    color: {
      type: String,
      trim: true,
    },
    barcode: {
      type: String,
      trim: true,
    },
    weightGrams: {
      type: Number,
      min: 0,
    },
    dimensions: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["active", "paused", "discontinued"],
      default: "active",
    },
    retailPricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    merchantPricePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    mrpPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    stockTracked: {
      type: Boolean,
      default: true,
    },
    tiers: {
      type: [PriceTierSchema],
      default: [],
    },
  },
  { _id: false }
);

const ProductImageSchema = new Schema<IProductImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    isPrimary: { type: Boolean, default: false },
    alt: { type: String, default: "" },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    subcategoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },
    collectionNames: {
      type: [String],
      default: [],
    },
    tagline: {
      type: String,
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    features: {
      type: [String],
      default: [],
    },
    attributes: {
      type: Map,
      of: String,
      default: {},
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    usageInstructions: {
      type: String,
    },
    seoTitle: {
      type: String,
      trim: true,
    },
    seoDescription: {
      type: String,
      trim: true,
    },
    images: {
      type: [ProductImageSchema],
      default: [],
    },
    videoUrl: {
      type: String,
      trim: true,
    },
    model3dUrl: {
      type: String,
      trim: true,
    },
    variants: {
      type: [ProductVariantSchema],
      required: true,
      validate: {
        validator: (v: IProductVariant[]) => Array.isArray(v) && v.length > 0,
        message: "A product must have at least one variant",
      },
    },
    hsn: {
      type: String,
      required: true,
      trim: true,
    },
    gstRatePercent: {
      type: Number,
      default: 18,
      min: 0,
      max: 28,
    },
    taxCategory: {
      type: String,
      trim: true,
    },
    minQtyOverride: {
      type: Number,
      min: 1,
    },
    trialEligible: {
      type: Boolean,
      default: false,
      index: true,
    },
    quotationRequired: {
      type: Boolean,
      default: false,
    },
    visibility: {
      type: String,
      enum: ["public", "merchants_only", "verified_merchants_only", "verified_only"],
      default: "verified_only",
    },
    status: {
      type: String,
      enum: ["draft", "in_review", "approved", "active", "paused", "discontinued"],
      default: "draft",
      index: true,
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
  }
);

// Compound text index for search
ProductSchema.index({ name: "text", sku: "text", brand: "text", tagline: "text" });

export const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);
