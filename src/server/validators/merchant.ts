import { z } from "zod";

// Indian GSTIN regex: 2 state digits, 5 alpha, 4 numeric, 1 alpha, 1 alphanumeric, 'Z', 1 alphanumeric
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

// Indian PAN regex: 5 alpha, 4 numeric, 1 alpha
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

// Indian Mobile regex: 10 digits starting with 6-9
export const MOBILE_REGEX = /^[6-9]\d{9}$/;

export function normalizeIndianMobile(raw: string): string {
  if (!raw) return "";
  let cleaned = raw.replace(/[^\d+]/g, "").replace(/\s+/g, "");
  if (cleaned.startsWith("+91")) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith("91") && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith("0") && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }
  return cleaned.replace(/\D/g, "");
}

// Indian PIN Code regex: 6 digits
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

// Password policy: min 8 chars, letters, numbers, and special chars
export const PASSWORD_POLICY =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

export const businessInfoSchema = z.object({
  businessName: z.string().trim().min(2, "Business name must be at least 2 characters"),
  businessType: z.string().trim().min(2, "Please select or specify a business type"),
  businessEmail: z.string().trim().email("Please provide a valid business email"),
  mobile: z.preprocess(
    (val) => (typeof val === "string" ? normalizeIndianMobile(val) : val),
    z.string().regex(MOBILE_REGEX, "Enter a valid 10-digit Indian mobile number")
  ),
  address: z.object({
    line1: z.string().trim().min(5, "Address line 1 must be at least 5 characters"),
    city: z.string().trim().min(2, "City is required"),
    state: z.string().trim().min(2, "State is required"),
    pin: z.string().trim().regex(PINCODE_REGEX, "Enter a valid 6-digit PIN code"),
  }),
  gstin: z.preprocess(
    (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
    z
      .string()
      .regex(GSTIN_REGEX, "Invalid GSTIN format (e.g. 24AAAAA0000A1Z5)")
      .optional()
      .or(z.literal(""))
  ),
  pan: z.preprocess(
    (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
    z.string().regex(PAN_REGEX, "Valid 10-character PAN is required (e.g. ABCDE1234F)")
  ),
  udyamRegistrationNo: z.preprocess(
    (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
    z.string().optional().or(z.literal(""))
  ),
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

export const merchantSignupSchema = z
  .object({
    businessName: z.string().trim().min(2, "Business name must be at least 2 characters"),
    businessType: z.string().trim().min(2, "Business type is required"),
    businessEmail: z.string().trim().email("Enter a valid business email"),
    mobile: z.preprocess(
      (val) => (typeof val === "string" ? normalizeIndianMobile(val) : val),
      z.string().regex(MOBILE_REGEX, "Enter a valid 10-digit Indian mobile number")
    ),
    address: z.object({
      line1: z.string().trim().min(5, "Address line 1 must be at least 5 characters"),
      city: z.string().trim().min(2, "City is required"),
      state: z.string().trim().min(2, "State is required"),
      pin: z.string().trim().regex(PINCODE_REGEX, "Enter a valid 6-digit PIN code"),
    }),
    gstin: z.preprocess(
      (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
      z.string().regex(GSTIN_REGEX, "Invalid GSTIN format").optional().or(z.literal(""))
    ),
    pan: z.preprocess(
      (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
      z.string().regex(PAN_REGEX, "Valid 10-character PAN is required (e.g. ABCDE1234F)")
    ),
    udyamRegistrationNo: z.preprocess(
      (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
      z.string().optional().or(z.literal(""))
    ),
    authorizedPerson: authorizedPersonSchema,
    documents: z.array(uploadedDocumentSchema).min(1, "At least one verification document is required"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(PASSWORD_POLICY, "Password does not meet complexity requirements"),
    termsAccepted: z.boolean().refine((val) => val === true, {
      message: "You must accept the Terms and Conditions",
    }),
    privacyAccepted: z.boolean().refine((val) => val === true, {
      message: "You must accept the Privacy Policy",
    }),
  })
  .refine(
    (data) => {
      const types = data.documents.map((d) => d.type);
      const hasPan = types.includes("identity_pan") || types.includes("business_pan");
      const hasUdyam = types.includes("udyam");
      return hasPan && hasUdyam;
    },
    {
      message:
        "PAN Card and Udyam / MSME Registration Certificate are mandatory for merchant registration.",
      path: ["documents"],
    }
  );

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
