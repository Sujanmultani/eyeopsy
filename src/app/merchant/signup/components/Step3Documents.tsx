"use client";

import { CheckCircle2, AlertCircle, Loader2, Upload, Trash2 } from "lucide-react";
import { MerchantSignupFormData, UploadedDoc } from "../types";

interface Step3Props {
  formData: MerchantSignupFormData;
  uploadingDocType: string | null;
  handleFileUpload: (
    type: UploadedDoc["type"],
    file: File
  ) => void;
  handleRemoveDoc: (type: UploadedDoc["type"]) => void;
  fieldErrors?: Record<string, string>;
}

const DOCUMENT_TYPES = [
  {
    type: "identity_pan",
    label: "PAN Card (Authorized Signatory / Business)",
    description: "Primary statutory PAN document of the applicant, proprietor, or optical firm.",
    isRequired: true,
    helperText: "Mandatory statutory verification document.",
  },
  {
    type: "udyam",
    label: "Udyam / MSME Registration Certificate",
    description: "Government of India Udyam MSME certificate (Mandatory for optical merchant onboarding).",
    isRequired: true,
    helperText: "Mandatory optical business verification certificate.",
  },
  {
    type: "gst_certificate",
    label: "GST Registration Certificate",
    description: "Eligible for B2B input tax credit and automated GST invoicing.",
    isRequired: false,
    helperText: "Optional — Agar aapke paas GST certificate nahi hai toh upload karne ki zaroorat nahi hai (Can be skipped completely).",
  },
  {
    type: "shop_license",
    label: "Shop & Establishment License (Gumasta)",
    description: "Municipal trade license or municipal optical establishment permit.",
    isRequired: false,
    helperText: "Optional — Agar aapke paas Gumasta / Shop license nahi hai toh upload karne ki zaroorat nahi hai (Can be skipped completely).",
  },
  {
    type: "business_pan",
    label: "Entity / Firm PAN Card",
    description: "Company or partnership PAN card if separate from personal PAN.",
    isRequired: false,
    helperText: "Optional — Agar personal PAN upload kiya hai toh ise upload karne ki zaroorat nahi hai.",
  },
] as const;

export function Step3Documents({
  formData,
  uploadingDocType,
  handleFileUpload,
  handleRemoveDoc,
  fieldErrors = {},
}: Step3Props) {
  const uploadedTypes = formData.documents.map((d) => d.type);
  const hasPan = uploadedTypes.includes("identity_pan") || uploadedTypes.includes("business_pan");
  const hasUdyam = uploadedTypes.includes("udyam");

  return (
    <div id="docs-section" className="space-y-6">
      <div className="border-b border-[#E4E8EF] pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#2C4868]">
          Step 3 of 6
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-0.5">
          Verification Documents (KYC)
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7A90] mt-1">
          Upload PDF or image files (max 5MB each). Verified by magic bytes and stored in encrypted private storage.
        </p>
      </div>

      {/* KYC Checklist Status Banner */}
      <div className="p-4 rounded-2xl bg-white border border-[#E4E8EF] shadow-2xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-1">
          <div className="text-xs font-bold text-[#002050] uppercase tracking-wider">
            Mandatory Documents Checklist
          </div>
          <span className="text-[11px] text-[#6B7A90]">
            Sirf 2 documents mandatory hain: PAN + Udyam
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            className={`p-3 rounded-xl border flex items-center gap-2.5 transition ${
              hasPan
                ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                : "bg-amber-50/60 border-amber-200 text-amber-900"
            }`}
          >
            {hasPan ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            )}
            <div className="text-xs">
              <span className="font-bold">1. PAN Card:</span>{" "}
              {hasPan ? "Attached ✓" : "Mandatory"}
            </div>
          </div>

          <div
            className={`p-3 rounded-xl border flex items-center gap-2.5 transition ${
              hasUdyam
                ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                : "bg-amber-50/60 border-amber-200 text-amber-900"
            }`}
          >
            {hasUdyam ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            )}
            <div className="text-xs">
              <span className="font-bold">2. Udyam / MSME Certificate:</span>{" "}
              {hasUdyam ? "Attached ✓" : "Mandatory"}
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs flex items-start sm:items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] flex-shrink-0 mt-0.5 sm:mt-0" />
          <div className="leading-relaxed">
            <span className="font-bold text-[#002050]">Important:</span> GST Registration Certificate aur Shop License (Gumasta) bilkul <strong>Optional</strong> hain — agar aapke paas yeh nahi hain toh <strong>skip</strong> kar sakte hain, form bina inke bhi smoothly submit ho jayega.
          </div>
        </div>
      </div>

      {fieldErrors.documents && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {fieldErrors.documents}
        </div>
      )}

      {/* Document Upload Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DOCUMENT_TYPES.map((docTypeItem) => {
          const t = docTypeItem.type as UploadedDoc["type"];
          const uploaded = formData.documents.find((d) => d.type === t);
          const isUploading = uploadingDocType === t;

          return (
            <div
              key={t}
              className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition ${
                uploaded
                  ? "bg-white border-emerald-200 shadow-2xs"
                  : "bg-[#F5F8FC] border-[#E4E8EF]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-xs sm:text-sm text-[#002050]">
                    {docTypeItem.label}
                  </div>
                  {docTypeItem.isRequired ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black uppercase tracking-wider">
                      Mandatory
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                      Optional (Skip Allowed)
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#6B7A90] mt-1">
                  {docTypeItem.description}
                </p>
                {"helperText" in docTypeItem && docTypeItem.helperText && (
                  <p className={`text-[11px] mt-1.5 font-medium ${docTypeItem.isRequired ? "text-amber-800" : "text-emerald-800"}`}>
                    {docTypeItem.helperText}
                  </p>
                )}

                {uploaded ? (
                  <div className="flex items-center gap-1.5 text-xs text-[#1E8E5A] mt-2 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                    <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate max-w-[180px]">{uploaded.fileName}</span>
                    <span className="text-[10px] text-emerald-700 opacity-75">
                      ({(uploaded.size / 1024).toFixed(0)} KB)
                    </span>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#6B7A90] mt-2 italic">
                    Supported: PDF, JPG, PNG, WebP (max 5MB)
                    {!docTypeItem.isRequired && (
                      <span className="block not-italic text-emerald-700 font-medium mt-0.5">
                        ✓ Optional: Ise khali chhod kar aage badhein
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[#E4E8EF]">
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white border border-[#E4E8EF] text-[#002050] hover:bg-slate-50 transition-colors shadow-2xs">
                    {isUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F26A21]" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#F26A21]" />
                    )}
                    <span>{uploaded ? "Replace File" : "Choose File"}</span>
                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleFileUpload(t, file);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>

                  {uploaded && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDoc(t)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-[#D64545] hover:bg-red-50 border border-red-200 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  )}
                </div>

                {!uploaded && !docTypeItem.isRequired && (
                  <span className="text-[11px] text-slate-500 font-medium">
                    (Optional — Skip)
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
