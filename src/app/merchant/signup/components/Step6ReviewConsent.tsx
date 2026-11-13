"use client";

import Link from "next/link";
import { MerchantSignupFormData } from "../types";

interface Step6Props {
  formData: MerchantSignupFormData;
  setFormData: React.Dispatch<React.SetStateAction<MerchantSignupFormData>>;
}

export function Step6ReviewConsent({ formData, setFormData }: Step6Props) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E8EF] pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#2C4868]">
          Step 6 of 6
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-0.5">
          Review &amp; Final Authorization
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7A90] mt-1">
          Review your optical dispensary application before submitting for
          compliance review.
        </p>
      </div>

      {/* Summary Card */}
      <div className="p-5 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF] space-y-4 text-xs sm:text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="text-xs uppercase font-bold text-[#6B7A90] block">
              Business Name
            </span>
            <span className="font-bold text-[#002050] text-base">
              {formData.businessName}
            </span>
            <span className="text-xs text-[#6B7A90] block mt-0.5">
              {formData.businessType}
            </span>
          </div>

          <div>
            <span className="text-xs uppercase font-bold text-[#6B7A90] block">
              Authorized Signatory
            </span>
            <span className="font-bold text-[#002050] text-base">
              {formData.ownerFullName}
            </span>
            <span className="text-xs text-[#6B7A90] block mt-0.5">
              {formData.ownerRole}
            </span>
          </div>

          <div>
            <span className="text-xs uppercase font-bold text-[#6B7A90] block">
              Contact &amp; Address
            </span>
            <span className="text-[#002050] block">
              {formData.businessEmail} • {formData.mobile}
            </span>
            <span className="text-xs text-[#6B7A90] block mt-0.5">
              {formData.addressLine1}, {formData.city}, {formData.state} -{" "}
              {formData.pin}
            </span>
          </div>

          <div>
            <span className="text-xs uppercase font-bold text-[#6B7A90] block">
              Tax Identifiers &amp; Documents
            </span>
            <span className="text-[#002050] block font-mono">
              PAN: {formData.pan} • GSTIN: {formData.gstin || "Not provided (Optional — Skipped)"}
              {formData.udyamRegistrationNo ? ` • Udyam: ${formData.udyamRegistrationNo}` : ""}
            </span>
            <span className="text-xs text-[#1E8E5A] font-bold block mt-0.5">
              {formData.documents.length} KYC Document(s) Uploaded
            </span>
          </div>
        </div>
      </div>

      {/* Consents */}
      <div className="space-y-3 pt-2">
        <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm font-medium text-[#002050]">
          <input
            type="checkbox"
            checked={formData.termsAccepted}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, termsAccepted: e.target.checked }))
            }
            className="w-4 h-4 rounded text-[#F26A21] focus:ring-[#F26A21] mt-0.5"
          />
          <span>
            I accept the{" "}
            <Link
              href="/merchant/terms"
              target="_blank"
              className="font-bold text-[#F26A21] hover:underline"
            >
              LENZGLOW Merchant Terms &amp; Conditions
            </Link>{" "}
            and certify that all provided details and commercial licenses are
            authentic.
          </span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm font-medium text-[#002050]">
          <input
            type="checkbox"
            checked={formData.privacyAccepted}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                privacyAccepted: e.target.checked,
              }))
            }
            className="w-4 h-4 rounded text-[#F26A21] focus:ring-[#F26A21] mt-0.5"
          />
          <span>
            I consent to the{" "}
            <Link
              href="/privacy"
              target="_blank"
              className="font-bold text-[#F26A21] hover:underline"
            >
              Privacy Policy
            </Link>{" "}
            regarding secure document handling and KYC verification.
          </span>
        </label>
      </div>
    </div>
  );
}
