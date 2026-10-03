"use client";

import { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  Building2,
  UserCheck,
  FileUp,
  MailCheck,
  Lock,
  ClipboardCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Upload,
  Check,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface UploadedDoc {
  type: "gst_certificate" | "business_pan" | "shop_license" | "udyam" | "identity_pan";
  fileName: string;
  cloudinaryPublicId: string;
  mimeType: string;
  size: number;
}

export default function MerchantSignupPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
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
    documents: [] as UploadedDoc[],

    // Step 4: Email OTP
    emailVerified: false,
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
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [uploadingDocType, setUploadingDocType] = useState<string | null>(null);

  // Send Email OTP for Step 4
  async function handleSendEmailOtp() {
    if (!formData.businessEmail) {
      setError("Please provide your business email first.");
      return;
    }
    setError(null);
    setOtpLoading(true);
    try {
      const res = await fetch("/api/merchant/signup/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.businessEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send code");
      setOtpSent(true);
      alert("Verification code has been sent to " + formData.businessEmail);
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
      if (!res.ok) throw new Error(data.error || "Verification failed");
      setFormData((prev) => ({ ...prev, emailVerified: true }));
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    } finally {
      setOtpLoading(false);
    }
  }

  // Handle Document Upload for Step 3
  async function handleFileUpload(
    type: "gst_certificate" | "business_pan" | "shop_license" | "udyam" | "identity_pan",
    file: File
  ) {
    if (file.size > 5 * 1024 * 1024) {
      alert("File size must not exceed 5MB");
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
              fileName: file.name,
              cloudinaryPublicId: data.cloudinaryPublicId,
              mimeType: data.mimeType,
              size: data.size,
            },
          ],
        };
      });
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    } finally {
      setUploadingDocType(null);
    }
  }

  // Step Validations
  function validateCurrentStep(): boolean {
    setError(null);
    if (currentStep === 1) {
      if (!formData.businessName || formData.businessName.length < 2) {
        setError("Please enter a valid business name (min 2 characters).");
        return false;
      }
      if (!formData.businessEmail || !formData.businessEmail.includes("@")) {
        setError("Please enter a valid business email address.");
        return false;
      }
      if (!/^[6-9]\d{9}$/.test(formData.mobile)) {
        setError("Please enter a valid 10-digit Indian mobile number.");
        return false;
      }
      if (!formData.addressLine1 || formData.addressLine1.length < 5) {
        setError("Address line 1 must be at least 5 characters.");
        return false;
      }
      if (!formData.city) {
        setError("City is required.");
        return false;
      }
      if (!/^[1-9][0-9]{5}$/.test(formData.pin)) {
        setError("Please enter a valid 6-digit PIN code.");
        return false;
      }
      if (formData.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstin.toUpperCase())) {
        setError("Invalid GSTIN format (e.g. 24AAAAA0000A1Z5).");
        return false;
      }
      if (formData.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(formData.pan.toUpperCase())) {
        setError("Invalid PAN format (e.g. ABCDE1234F).");
        return false;
      }
      return true;
    }

    if (currentStep === 2) {
      if (!formData.ownerFullName || formData.ownerFullName.length < 2) {
        setError("Authorized person full name is required.");
        return false;
      }
      if (!formData.ownerRole) {
        setError("Designation / Role is required.");
        return false;
      }
      return true;
    }

    if (currentStep === 3) {
      if (formData.documents.length === 0) {
        setError("Please upload at least one verification document (e.g. GST Certificate or Business PAN).");
        return false;
      }
      return true;
    }

    if (currentStep === 4) {
      if (!formData.emailVerified) {
        setError("Please complete the email verification code step before proceeding.");
        return false;
      }
      return true;
    }

    if (currentStep === 5) {
      if (formData.password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return false;
      }
      const policy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;
      if (!policy.test(formData.password)) {
        setError("Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special symbol.");
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match.");
        return false;
      }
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

    setError(null);
    setLoading(true);

    try {
      const payload = {
        businessName: formData.businessName,
        businessType: formData.businessType,
        businessEmail: formData.businessEmail,
        mobile: formData.mobile,
        address: {
          line1: formData.addressLine1,
          city: formData.city,
          state: formData.state,
          pin: formData.pin,
        },
        gstin: formData.gstin ? formData.gstin.toUpperCase() : undefined,
        pan: formData.pan ? formData.pan.toUpperCase() : undefined,
        authorizedPerson: {
          fullName: formData.ownerFullName,
          dob: formData.ownerDob || undefined,
          role: formData.ownerRole,
          isOwner: formData.isOwner,
        },
        documents: formData.documents.map((d) => ({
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

  // Render Success Screen
  if (submittedAppId) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-4 py-16">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-[#0B2A5B]">
                Application Submitted!
              </h2>
              <p className="text-sm text-slate-600">
                Your merchant registration has been received and is currently under review by our compliance team.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left space-y-1">
              <div className="text-xs uppercase font-semibold text-slate-400">
                Your Application ID
              </div>
              <div className="font-mono text-base font-bold text-[#0B2A5B]">
                {submittedAppId}
              </div>
              <p className="text-[11px] text-slate-500 pt-1">
                Save this ID to check your application status at any time.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <Link
                href="/login"
                className="w-full inline-flex justify-center items-center gap-2 py-3 px-4 rounded-xl font-semibold text-white bg-[#0B2A5B] hover:bg-[#071C3D] transition-colors"
              >
                Go to Sign In
              </Link>
              <Link
                href="/"
                className="block text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Return to Home
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const stepsMeta = [
    { num: 1, label: "Business Info", icon: Building2 },
    { num: 2, label: "Authorized Person", icon: UserCheck },
    { num: 3, label: "Documents", icon: FileUp },
    { num: 4, label: "Verification", icon: MailCheck },
    { num: 5, label: "Security", icon: Lock },
    { num: 6, label: "Review & Submit", icon: ClipboardCheck },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        {/* Title */}
        <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-[#F26A21]">
            <ShieldCheck className="w-4 h-4" />
            <span>Retailer Onboarding</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#0B2A5B]">
            Merchant Partner Application
          </h1>
          <p className="text-sm text-slate-600">
            Join the EYEOPSY B2B wholesale network. Access direct factory pricing, bulk order lines, and GST invoices.
          </p>
        </div>

        {/* Multi-step Progress Bar */}
        <div className="mb-8 bg-white p-4 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between min-w-[500px]">
            {stepsMeta.map((s, idx) => {
              const Icon = s.icon;
              const isDone = currentStep > s.num;
              const isCurrent = currentStep === s.num;
              return (
                <div key={s.num} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                        isDone
                          ? "bg-emerald-500 text-white"
                          : isCurrent
                          ? "bg-[#0B2A5B] text-white ring-4 ring-blue-100"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <span
                      className={`text-[11px] font-semibold mt-1 whitespace-nowrap ${
                        isCurrent ? "text-[#0B2A5B]" : "text-slate-400"
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {idx < stepsMeta.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 mx-2 transition-colors ${
                        currentStep > s.num ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Wizard Form Container */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          {/* STEP 1: BUSINESS INFO */}
          {currentStep === 1 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B2A5B] border-b border-slate-100 pb-3">
                1. Business Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Business / Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vision Optical Care"
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Business Entity Type *
                  </label>
                  <select
                    value={formData.businessType}
                    onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="Optical Retail Store">Optical Retail Store</option>
                    <option value="Eye Clinic / Hospital">Eye Clinic / Hospital</option>
                    <option value="Chain Store">Chain Store</option>
                    <option value="Wholesaler / Distributor">Wholesaler / Distributor</option>
                    <option value="Sole Proprietorship">Sole Proprietorship</option>
                    <option value="Partnership / LLP">Partnership / LLP</option>
                    <option value="Private Limited">Private Limited</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Business Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="orders@visionopticals.com"
                    value={formData.businessEmail}
                    onChange={(e) => setFormData({ ...formData, businessEmail: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Mobile Number (10 digits) *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="9876543210"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value.replace(/\D/g, "") })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Business Address Line 1 *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Shop No. 12, Commercial Complex, Main Road"
                  value={formData.addressLine1}
                  onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Mandvi"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    PIN Code (6 digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="370465"
                    value={formData.pin}
                    onChange={(e) => setFormData({ ...formData, pin: e.target.value.replace(/\D/g, "") })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    GSTIN (Optional / Recommended)
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="24AAAAA0000A1Z5"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Required for GST tax credits</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Business / Owner PAN (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="ABCDE1234F"
                    value={formData.pan}
                    onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: AUTHORIZED PERSON */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#0B2A5B] border-b border-slate-100 pb-3">
                2. Authorized Signatory / Owner Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Sujan Multani"
                    value={formData.ownerFullName}
                    onChange={(e) => setFormData({ ...formData, ownerFullName: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Designation / Role *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Proprietor / Director / Store Manager"
                    value={formData.ownerRole}
                    onChange={(e) => setFormData({ ...formData, ownerRole: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Date of Birth (Optional)
                </label>
                <input
                  type="date"
                  value={formData.ownerDob}
                  onChange={(e) => setFormData({ ...formData, ownerDob: e.target.value })}
                  className="w-full sm:w-1/2 p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.isOwner}
                    onChange={(e) => setFormData({ ...formData, isOwner: e.target.checked })}
                    className="w-4 h-4 rounded text-[#0B2A5B] focus:ring-[#0B2A5B]"
                  />
                  <span>This person is the primary business owner / proprietor</span>
                </label>
              </div>
            </div>
          )}

          {/* STEP 3: DOCUMENT UPLOAD */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#0B2A5B] pb-1">
                  3. Verification Documents (KYC)
                </h2>
                <p className="text-xs text-slate-500">
                  Upload PDF, JPG, PNG or WebP files (max 5MB each). Documents are stored in secure private storage.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { type: "gst_certificate", label: "GST Registration Certificate" },
                  { type: "business_pan", label: "Business PAN Card" },
                  { type: "shop_license", label: "Shop Establishment License / Gumasta" },
                  { type: "udyam", label: "Udyam Aadhar Registration" },
                  { type: "identity_pan", label: "Owner Identity Proof (PAN / Aadhar)" },
                ].map((docTypeItem) => {
                  const t = docTypeItem.type as UploadedDoc["type"];
                  const uploaded = formData.documents.find((d) => d.type === t);
                  const isUploading = uploadingDocType === t;

                  return (
                    <div
                      key={t}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-xs text-slate-800">
                          {docTypeItem.label}
                        </div>
                        {uploaded ? (
                          <div className="flex items-center gap-1.5 text-xs text-emerald-600 mt-1 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="truncate max-w-[200px]">{uploaded.fileName}</span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 mt-1">
                            PDF, JPG or PNG up to 5MB
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors">
                          {isUploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{uploaded ? "Replace File" : "Choose File"}</span>
                          <input
                            type="file"
                            accept=".pdf,image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileUpload(t, file);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: CONTACT VERIFICATION */}
          {currentStep === 4 && (
            <div className="space-y-5 max-w-lg">
              <h2 className="text-lg font-bold text-[#0B2A5B] border-b border-slate-100 pb-3">
                4. Verify Business Email Address
              </h2>
              <p className="text-sm text-slate-600">
                To protect against unauthorized applications, we verify your email address (
                <strong className="text-slate-900">{formData.businessEmail}</strong>).
              </p>

              {formData.emailVerified ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">Email Verified Successfully!</p>
                    <p className="text-xs text-emerald-700">
                      Your business email is verified. Click Next to set your password.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {!otpSent ? (
                    <div>
                      <button
                        type="button"
                        onClick={handleSendEmailOtp}
                        disabled={otpLoading}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0B2A5B] hover:bg-[#071C3D] disabled:opacity-60 transition-colors"
                      >
                        {otpLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Send 6-Digit Verification Code</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                          Enter Code sent to {formData.businessEmail}
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="123456"
                            value={formData.emailOtp}
                            onChange={(e) =>
                              setFormData({ ...formData, emailOtp: e.target.value.replace(/\D/g, "") })
                            }
                            className="w-40 p-2.5 font-mono text-center tracking-widest text-lg font-bold bg-slate-50 border border-slate-300 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyEmailOtp}
                            disabled={otpLoading || formData.emailOtp.length !== 6}
                            className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#F26A21] hover:bg-[#D95612] disabled:opacity-50"
                          >
                            {otpLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify Code"}
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleSendEmailOtp}
                        disabled={otpLoading}
                        className="text-xs font-medium text-[#0B2A5B] hover:underline"
                      >
                        Didn't receive? Resend Code
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: ACCOUNT SECURITY */}
          {currentStep === 5 && (
            <div className="space-y-5 max-w-lg">
              <h2 className="text-lg font-bold text-[#0B2A5B] border-b border-slate-100 pb-3">
                5. Create Your Portal Password
              </h2>
              <p className="text-xs text-slate-500">
                You will use this password to sign into the EYEOPSY Merchant Portal.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Password (min 8 characters) *
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                />
                <ul className="mt-2 space-y-1 text-xs text-slate-500">
                  <li>• At least 8 characters long</li>
                  <li>• Must contain uppercase & lowercase letters</li>
                  <li>• Must contain at least 1 number and 1 special symbol (@, #, $, etc.)</li>
                </ul>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW & SUBMIT */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-[#0B2A5B] border-b border-slate-100 pb-3">
                6. Review Application & Confirmation
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Business Name</span>
                  <span className="text-slate-900 font-bold text-sm">{formData.businessName}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Type</span>
                  <span className="text-slate-800 font-medium">{formData.businessType}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Registered Email</span>
                  <span className="text-slate-800 font-medium">{formData.businessEmail}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Mobile</span>
                  <span className="text-slate-800 font-medium">{formData.mobile}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">GSTIN / PAN</span>
                  <span className="text-slate-800 font-medium">
                    {formData.gstin || "Not provided"} / {formData.pan || "Not provided"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Location</span>
                  <span className="text-slate-800 font-medium">
                    {formData.city}, {formData.state} - {formData.pin}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Authorized Person</span>
                  <span className="text-slate-800 font-medium">
                    {formData.ownerFullName} ({formData.ownerRole})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase">Documents Attached</span>
                  <span className="text-slate-800 font-medium">
                    {formData.documents.length} verified files
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.termsAccepted}
                    onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                    className="w-4 h-4 rounded text-[#0B2A5B] focus:ring-[#0B2A5B] mt-0.5"
                  />
                  <span>
                    I confirm that the business information and documents provided are accurate and authentic under the laws of India.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.privacyAccepted}
                    onChange={(e) => setFormData({ ...formData, privacyAccepted: e.target.checked })}
                    className="w-4 h-4 rounded text-[#0B2A5B] focus:ring-[#0B2A5B] mt-0.5"
                  />
                  <span>
                    I agree to the EYEOPSY Terms of B2B Wholesale Trading and Privacy Policy.
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setCurrentStep(currentStep - 1);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 border border-slate-300 hover:bg-slate-50 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
            ) : (
              <div />
            )}

            {currentStep < 6 ? (
              <button
                type="button"
                onClick={() => {
                  if (validateCurrentStep()) {
                    setCurrentStep(currentStep + 1);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0B2A5B] hover:bg-[#071C3D] transition-colors"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={loading || !formData.termsAccepted || !formData.privacyAccepted}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#F26A21] hover:bg-[#D95612] disabled:opacity-50 transition-colors shadow-sm"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Submit Application</span>
              </button>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
