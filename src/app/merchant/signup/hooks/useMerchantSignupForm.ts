"use client";

import { useState, useEffect } from "react";
import { MerchantSignupFormData, UploadedDoc } from "../types";
import { normalizeIndianMobile, GSTIN_REGEX, PAN_REGEX, PINCODE_REGEX } from "@/server/validators/merchant";

const FIELD_TO_STEP_MAP: Record<string, number> = {
  businessName: 1,
  businessType: 1,
  businessEmail: 1,
  mobile: 1,
  address: 1,
  "address.line1": 1,
  "address.city": 1,
  "address.state": 1,
  "address.pin": 1,
  gstin: 1,
  pan: 1,
  authorizedPerson: 2,
  "authorizedPerson.fullName": 2,
  "authorizedPerson.role": 2,
  "authorizedPerson.dob": 2,
  documents: 3,
  emailVerified: 4,
  emailOtp: 4,
  password: 5,
  confirmPassword: 5,
  termsAccepted: 6,
  privacyAccepted: 6,
};

const FIELD_TO_DOM_ID: Record<string, string> = {
  businessName: "biz-name",
  businessType: "biz-type",
  businessEmail: "biz-email",
  mobile: "biz-mobile",
  address: "biz-addr",
  "address.line1": "biz-addr",
  "address.city": "biz-city",
  "address.state": "biz-state",
  "address.pin": "biz-pin",
  gstin: "biz-gstin",
  pan: "biz-pan",
  authorizedPerson: "owner-name",
  "authorizedPerson.fullName": "owner-name",
  "authorizedPerson.role": "owner-role",
  "authorizedPerson.dob": "owner-dob",
  documents: "docs-section",
  emailOtp: "verify-otp",
  password: "pwd-input",
  confirmPassword: "pwd-confirm-input",
};

export function useMerchantSignupForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<MerchantSignupFormData>({
    // Step 1: Business info
    businessName: "",
    businessType: "Optical Retail Store",
    businessEmail: "",
    mobile: "",
    addressLine1: "",
    city: "",
    state: "Gujarat",
    pin: "",
    gstin: "",
    pan: "",

    // Step 2: Authorized Person
    ownerFullName: "",
    ownerDob: "",
    ownerRole: "Proprietor",
    isOwner: true,

    // Step 3: Documents
    documents: [],

    // Step 4: Email OTP
    emailVerified: false,
    verifiedEmail: undefined,
    emailOtp: "",

    // Step 5: Password
    password: "",
    confirmPassword: "",

    // Step 6: Consents
    termsAccepted: false,
    privacyAccepted: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [uploadingDocType, setUploadingDocType] = useState<string | null>(null);

  // Countdown timer for OTP resend (60 seconds)
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const interval = setInterval(() => {
      setResendCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCountdown]);

  // Reset email verification when user requests email change
  function resetEmailVerification() {
    setFormData((prev) => ({
      ...prev,
      emailVerified: false,
      verifiedEmail: undefined,
      emailOtp: "",
    }));
    setOtpSent(false);
    setDevOtp(null);
    setResendCountdown(0);
    setAttemptsLeft(5);
  }

  // Any edit to the email address immediately resets verification
  function handleEmailChange(newEmail: string) {
    setFormData((prev) => ({
      ...prev,
      businessEmail: newEmail,
      emailVerified: false,
      verifiedEmail: undefined,
      emailOtp: "",
    }));
    setOtpSent(false);
    setDevOtp(null);
    setResendCountdown(0);
    setAttemptsLeft(5);
    if (fieldErrors.businessEmail) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.businessEmail;
        return next;
      });
    }
  }

  // Send Email OTP for Step 4
  async function handleSendEmailOtp() {
    const cleanEmail = formData.businessEmail.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please provide a valid business email first.");
      return;
    }
    if (resendCountdown > 0) return;

    setError(null);
    setOtpLoading(true);
    try {
      const res = await fetch("/api/merchant/signup/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send code");

      setOtpSent(true);
      setResendCountdown(60);
      if (data.devOtp) {
        setDevOtp(data.devOtp);
      }
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    } finally {
      setOtpLoading(false);
    }
  }

  // Verify Email OTP for Step 4
  async function handleVerifyEmailOtp() {
    if (!formData.emailOtp || formData.emailOtp.length !== 6) {
      setError("Please enter a valid 6-digit verification code.");
      return;
    }
    setError(null);
    setOtpLoading(true);
    try {
      const res = await fetch("/api/merchant/signup/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.businessEmail,
          otp: formData.emailOtp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAttemptsLeft((prev) => Math.max(0, prev - 1));
        throw new Error(data.error || "Verification failed");
      }
      setFormData((prev) => ({
        ...prev,
        emailVerified: true,
        verifiedEmail: prev.businessEmail.trim().toLowerCase(),
      }));
      setDevOtp(null);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    } finally {
      setOtpLoading(false);
    }
  }

  // Handle Document Upload for Step 3
  async function handleFileUpload(
    type: UploadedDoc["type"],
    file: File
  ) {
    if (file.size > 5 * 1024 * 1024) {
      setError("File size must not exceed 5MB");
      return;
    }

    setUploadingDocType(type);
    setError(null);

    const fd = new FormData();
    fd.append("file", file);
    fd.append("type", type);

    try {
      const res = await fetch("/api/merchant/signup/upload-doc", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Document upload failed");

      setFormData((prev) => {
        const filtered = prev.documents.filter((d) => d.type !== type);
        return {
          ...prev,
          documents: [
            ...filtered,
            {
              type,
              fileName: data.fileName || file.name,
              cloudinaryPublicId: data.cloudinaryPublicId,
              mimeType: data.mimeType,
              size: data.size,
            },
          ],
        };
      });
      // Clear any previous error on documents
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.documents;
        return next;
      });
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    } finally {
      setUploadingDocType(null);
    }
  }

  // Handle Document Removal
  function handleRemoveDoc(type: UploadedDoc["type"]) {
    setFormData((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.type !== type),
    }));
  }

  // Step Validations
  function validateCurrentStep(): boolean {
    setError(null);
    const newFieldErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!formData.businessName || formData.businessName.trim().length < 2) {
        newFieldErrors.businessName = "Business name must be at least 2 characters.";
      }
      if (!formData.businessEmail || !formData.businessEmail.includes("@")) {
        newFieldErrors.businessEmail = "Please enter a valid business email address.";
      }
      const normalizedMobile = normalizeIndianMobile(formData.mobile);
      if (!/^[6-9]\d{9}$/.test(normalizedMobile)) {
        newFieldErrors.mobile = "Enter a valid 10-digit Indian mobile number.";
      }
      if (!formData.addressLine1 || formData.addressLine1.trim().length < 5) {
        newFieldErrors["address.line1"] = "Address line 1 must be at least 5 characters.";
      }
      if (!formData.city || formData.city.trim().length < 2) {
        newFieldErrors["address.city"] = "City is required.";
      }
      if (!PINCODE_REGEX.test(formData.pin.trim())) {
        newFieldErrors["address.pin"] = "Enter a valid 6-digit PIN code.";
      }
      if (formData.gstin && formData.gstin.trim() !== "") {
        if (!GSTIN_REGEX.test(formData.gstin.trim().toUpperCase())) {
          newFieldErrors.gstin = "Invalid GSTIN format (e.g. 24AAAAA0000A1Z5).";
        }
      }
      if (formData.pan && formData.pan.trim() !== "") {
        if (!PAN_REGEX.test(formData.pan.trim().toUpperCase())) {
          newFieldErrors.pan = "Invalid PAN format (e.g. ABCDE1234F).";
        }
      }

      if (Object.keys(newFieldErrors).length > 0) {
        setFieldErrors(newFieldErrors);
        setError("Please correct the highlighted fields before proceeding.");
        return false;
      }
      setFieldErrors({});
      return true;
    }

    if (currentStep === 2) {
      if (!formData.ownerFullName || formData.ownerFullName.trim().length < 2) {
        newFieldErrors["authorizedPerson.fullName"] = "Authorized person full name is required.";
      }
      if (!formData.ownerRole || formData.ownerRole.trim().length < 2) {
        newFieldErrors["authorizedPerson.role"] = "Designation / Role is required.";
      }
      if (Object.keys(newFieldErrors).length > 0) {
        setFieldErrors(newFieldErrors);
        setError("Please fill in the authorized person details.");
        return false;
      }
      setFieldErrors({});
      return true;
    }

    if (currentStep === 3) {
      const types = formData.documents.map((d) => d.type);
      const hasIdentityPan = types.includes("identity_pan");
      const hasBusinessDoc = types.some((t) =>
        ["gst_certificate", "business_pan", "shop_license", "udyam"].includes(t)
      );

      if (!hasIdentityPan || !hasBusinessDoc) {
        setError(
          "Identity PAN and at least one business registration document (GST Certificate, Business PAN, Shop License, or Udyam) are required."
        );
        return false;
      }
      return true;
    }

    if (currentStep === 4) {
      const cleanEmail = formData.businessEmail.trim().toLowerCase();
      if (!formData.emailVerified || formData.verifiedEmail !== cleanEmail) {
        setError("Please verify your business email with the 6-digit code before proceeding.");
        return false;
      }
      return true;
    }

    if (currentStep === 5) {
      if (formData.password.length < 8) {
        newFieldErrors.password = "Password must be at least 8 characters long.";
      }
      const policy =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;
      if (!policy.test(formData.password)) {
        newFieldErrors.password =
          "Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special symbol.";
      }
      if (formData.password !== formData.confirmPassword) {
        newFieldErrors.confirmPassword = "Passwords do not match.";
      }
      if (Object.keys(newFieldErrors).length > 0) {
        setFieldErrors(newFieldErrors);
        setError("Please choose a compliant password.");
        return false;
      }
      setFieldErrors({});
      return true;
    }

    return true;
  }

  // Handle final submission
  async function handleFinalSubmit() {
    if (!formData.termsAccepted || !formData.privacyAccepted) {
      setError("You must accept the Terms of Service and Privacy Policy to submit.");
      return;
    }

    // Re-check email verification for current email at final submit
    const cleanEmail = formData.businessEmail.trim().toLowerCase();
    if (!formData.emailVerified || formData.verifiedEmail !== cleanEmail) {
      setCurrentStep(4);
      setError("Please verify your business email before submitting.");
      return;
    }

    setError(null);
    setFieldErrors({});
    setLoading(true);

    try {
      const payload = {
        businessName: formData.businessName.trim(),
        businessType: formData.businessType.trim(),
        businessEmail: cleanEmail,
        mobile: normalizeIndianMobile(formData.mobile),
        address: {
          line1: formData.addressLine1.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pin: formData.pin.trim(),
        },
        gstin: formData.gstin ? formData.gstin.trim().toUpperCase() : undefined,
        pan: formData.pan ? formData.pan.trim().toUpperCase() : undefined,
        authorizedPerson: {
          fullName: formData.ownerFullName.trim(),
          dob: formData.ownerDob || undefined,
          role: formData.ownerRole.trim(),
          isOwner: formData.isOwner,
        },
        documents: formData.documents.map((d: UploadedDoc) => ({
          type: d.type,
          cloudinaryPublicId: d.cloudinaryPublicId,
          mimeType: d.mimeType,
          size: d.size,
        })),
        password: formData.password,
        termsAccepted: true,
        privacyAccepted: true,
      };

      const res = await fetch("/api/merchant/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
          setFieldErrors(data.fieldErrors);
          const firstField = Object.keys(data.fieldErrors)[0];
          const targetStep = FIELD_TO_STEP_MAP[firstField] || 1;
          setCurrentStep(targetStep);
          setTimeout(() => {
            const domId = FIELD_TO_DOM_ID[firstField] || firstField;
            const el = document.getElementById(domId);
            el?.focus();
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 150);
        } else if (res.status === 403 || (data.error && data.error.includes("verify your email"))) {
          setCurrentStep(4);
          resetEmailVerification();
        }
        throw new Error(data.error || "Failed to submit merchant registration.");
      }

      setSubmittedAppId(data.applicationId);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const nextStep = () => {
    if (validateCurrentStep()) {
      setCurrentStep((prev) => Math.min(6, prev + 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const prevStep = () => {
    setError(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return {
    currentStep,
    setCurrentStep,
    submittedAppId,
    formData,
    setFormData,
    loading,
    error,
    setError,
    fieldErrors,
    setFieldErrors,
    otpSent,
    otpLoading,
    resendCountdown,
    attemptsLeft,
    devOtp,
    uploadingDocType,
    handleEmailChange,
    resetEmailVerification,
    handleSendEmailOtp,
    handleVerifyEmailOtp,
    handleFileUpload,
    handleRemoveDoc,
    handleFinalSubmit,
    nextStep,
    prevStep,
  };
}
