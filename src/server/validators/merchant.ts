import { z } from "zod";

// Indian GSTIN regex: 2 state digits, 5 alpha, 4 numeric, 1 alpha, 1 alphanumeric, 'Z', 1 alphanumeric
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

// Indian PAN regex: 5 alpha, 4 numeric, 1 alpha
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

// Indian Mobile regex: 10 digits starting with 6-9
export const MOBILE_REGEX = /^[6-9]\d{9}$/;

// Indian PIN Code regex: 6 digits
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

// Password policy: min 8 chars, letters, numbers, and special chars
export const PASSWORD_POLICY =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

export const businessInfoSchema = z.object({
  businessName: z.string().trim().min(2, "Business name must be at least 2 characters"),
  businessType: z.string().trim().min(2, "Please select or specify a business type"),
  businessEmail: z.string().trim().email("Please provide a valid business email"),
  mobile: z.string().trim().regex(MOBILE_REGEX, "Enter a valid 10-digit Indian mobile number"),
  address: z.object({
    line1: z.string().trim().min(5, "Address line 1 must be at least 5 characters"),
    city: z.string().trim().min(2, "City is required"),
    state: z.string().trim().min(2, "State is required"),
    pin: z.string().trim().regex(PINCODE_REGEX, "Enter a valid 6-digit PIN code"),
  }),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, "Invalid GSTIN format (e.g. 24AAAAA0000A1Z5)")
    .optional()
    .or(z.literal("")),
  pan: z
    .string()
    .trim()
    .toUpperCase()
    .regex(PAN_REGEX, "Invalid PAN format (e.g. ABCDE1234F)")
    .optional()
    .or(z.literal("")),
});

export const authorizedPersonSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  dob: z.string().optional(),
  role: z.string().trim().min(2, "Role/Designation is required"),
  isOwner: z.boolean().default(true),
});

export const uploadedDocumentSchema = z.object({
  type: z.enum([
    "gst_certificate",
    "business_pan",
    "shop_license",
    "udyam",
    "identity_pan",
  ]),
  cloudinaryPublicId: z.string().min(1, "Document upload reference is required"),
  mimeType: z.string().min(1),
  size: z.number().max(5 * 1024 * 1024, "File size must not exceed 5MB"),
});

export const accountSecuritySchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      PASSWORD_POLICY,
      "Password must contain uppercase, lowercase, number, and special character"
    ),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const merchantSignupSchema = z.object({
  businessName: z.string().trim().min(2),
  businessType: z.string().trim().min(2),
  businessEmail: z.string().trim().email(),
  mobile: z.string().trim().regex(MOBILE_REGEX),
  address: z.object({
    line1: z.string().trim().min(5),
    city: z.string().trim().min(2),
    state: z.string().trim().min(2),
    pin: z.string().trim().regex(PINCODE_REGEX),
  }),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX)
    .optional()
    .or(z.literal("")),
  pan: z
    .string()
    .trim()
    .toUpperCase()
    .regex(PAN_REGEX)
    .optional()
    .or(z.literal("")),
  authorizedPerson: authorizedPersonSchema,
  documents: z.array(uploadedDocumentSchema).min(1, "At least one verification document is required"),
  password: z
    .string()
    .min(8)
    .regex(PASSWORD_POLICY),
  termsAccepted: z.boolean().refine((val) => val === true, {
    message: "You must accept the Terms and Conditions",
  }),
  privacyAccepted: z.boolean().refine((val) => val === true, {
    message: "You must accept the Privacy Policy",
  }),
});

export const reviewMerchantSchema = z.object({
  action: z.enum(["approve", "reject", "needs_info"]),
  reason: z.string().trim().optional(),
}).refine(
  (data) => {
    if ((data.action === "reject" || data.action === "needs_info") && (!data.reason || data.reason.trim().length === 0)) {
      return false;
    }
    return true;
  },
  {
    message: "A reason or note is required when rejecting or requesting more info",
    path: ["reason"],
  }
);

export type MerchantSignupInput = z.infer<typeof merchantSignupSchema>;
export type ReviewMerchantInput = z.infer<typeof reviewMerchantSchema>;
