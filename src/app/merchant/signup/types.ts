export interface UploadedDoc {
  type: "gst_certificate" | "business_pan" | "shop_license" | "udyam" | "identity_pan";
  fileName: string;
  cloudinaryPublicId: string;
  mimeType: string;
  size: number;
}

export interface MerchantSignupFormData {
  // Step 1: Business info
  businessName: string;
  businessType: string;
  businessEmail: string;
  mobile: string;
  addressLine1: string;
  city: string;
  state: string;
  pin: string;
  gstin: string;
  pan: string;
  udyamRegistrationNo?: string;

  // Step 2: Authorized Person
  ownerFullName: string;
  ownerDob: string;
  ownerRole: string;
  isOwner: boolean;

  // Step 3: Documents
  documents: UploadedDoc[];

  // Step 4: Email OTP
  emailVerified: boolean;
  verifiedEmail?: string;
  emailOtp: string;

  // Step 5: Password
  password: string;
  confirmPassword: string;

  // Step 6: Consents
  termsAccepted: boolean;
  privacyAccepted: boolean;
}
