import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICategoryAttributeDefinition {
  key: string;
  label: string;
  type: "text" | "select" | "number" | "boolean";
  options?: string[];
  required?: boolean;
}

export interface ICategory extends Document {
  name: string;
  slug: string;
  parentId?: mongoose.Types.ObjectId;
  sortOrder: number;
  status: "active" | "inactive";
  hsnDefault?: string;
  attributeDefinitions?: ICategoryAttributeDefinition[];
  createdAt: Date;
  updatedAt: Date;
}

const AttributeDefinitionSchema = new Schema<ICategoryAttributeDefinition>(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["text", "select", "number", "boolean"],
      default: "text",
    },
    options: { type: [String], default: [] },
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

const CategorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
    hsnDefault: {
      type: String,
      trim: true,
    },
    attributeDefinitions: {
      type: [AttributeDefinitionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Category: Model<ICategory> =
  mongoose.models.Category || mongoose.model<ICategory>("Category", CategorySchema);
