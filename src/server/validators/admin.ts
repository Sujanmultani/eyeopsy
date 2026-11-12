import { z } from "zod";

export const RefundSchema = z.object({
  amountPaise: z
    .number()
    .int("Refund amount must be an integer in paise")
    .positive("Refund amount must be greater than zero"),
  reason: z
    .string()
    .trim()
    .min(3, "Refund reason is mandatory (minimum 3 characters)"),
});

export const ManualPaymentSchema = z.object({
  amountPaise: z
    .number()
    .int("Payment amount must be an integer in paise")
    .positive("Payment amount must be greater than zero"),
  method: z.string().trim().min(2, "Payment method is required"),
  utr: z
    .string()
    .trim()
    .min(4, "Bank Reference/UTR number is required (min 4 characters)")
    .max(50, "UTR reference too long"),
  reason: z
    .string()
    .trim()
    .min(3, "A reason is strictly mandatory for manual payments"),
});

export const ShipmentSchema = z.object({
  carrier: z.string().trim().min(2, "Carrier name is required"),
  awb: z
    .string()
    .trim()
    .min(3, "AWB / Tracking number is required")
    .max(50, "AWB too long"),
  shippingDate: z.string().optional(),
  estimatedDelivery: z.string().optional(),
});

export const QuotationPatchSchema = z.object({
  status: z
    .enum([
      "draft",
      "requested",
      "under_review",
      "quotation_prepared",
      "sent",
      "accepted",
      "rejected",
      "expired",
      "converted",
      "completed",
    ])
    .optional(),
  remarks: z.string().trim().optional(),
  validTill: z.string().optional(),
  expectedUpdatedAt: z.string().optional(),
});

export const ApprovalDecisionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z
    .string()
    .trim()
    .min(3, "Reason for approval decision is strictly mandatory"),
});

export const AdminUserCreateSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email required"),
  adminRole: z.enum(["super_admin", "operations", "accounts", "support"]),
  tempPassword: z
    .string()
    .min(8, "Temporary password must be at least 8 characters long"),
});

export const AdminUserUpdateRoleSchema = z.object({
  adminRole: z.enum(["super_admin", "operations", "accounts", "support"]),
});

export const AdminUserStatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
});

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
  status: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const StockAdjustmentSchema = z.object({
  variantSku: z.string().trim().min(1, "Variant SKU required"),
  deltaQty: z.number().int().refine((val) => val !== 0, "Adjustment quantity cannot be 0"),
  type: z.enum(["increase", "decrease", "damaged", "found", "correction"]),
  reason: z.string().trim().min(3, "Adjustment reason is mandatory"),
});
