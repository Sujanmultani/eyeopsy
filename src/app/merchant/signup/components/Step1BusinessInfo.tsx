"use client";

import { CheckCircle2 } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { MerchantSignupFormData } from "../types";

interface Step1Props {
  formData: MerchantSignupFormData;
  setFormData: React.Dispatch<React.SetStateAction<MerchantSignupFormData>>;
  fieldErrors?: Record<string, string>;
  handleEmailChange: (newEmail: string) => void;
  resetEmailVerification: () => void;
}

export function Step1BusinessInfo({
  formData,
  setFormData,
  fieldErrors = {},
  handleEmailChange,
  resetEmailVerification,
}: Step1Props) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E8EF] pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#2C4868]">
          Step 1 of 6
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-0.5">
          Business &amp; Practice Details
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7A90] mt-1">
          Enter your registered optical shop, clinic, or wholesale firm information.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="Business / Practice Name"
          required
          id="biz-name"
          error={fieldErrors.businessName}
        >
          <input
            id="biz-name"
            name="businessName"
            type="text"
            required
            placeholder="e.g. Vision Plus Optical Care"
            value={formData.businessName}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, businessName: e.target.value }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors.businessName ? "border-[#D64545]" : "border-[#E4E8EF]"
            }`}
          />
        </FormField>

        <FormField
          label="Business Entity Type"
          required
          id="biz-type"
          error={fieldErrors.businessType}
        >
          <select
            id="biz-type"
            name="businessType"
            value={formData.businessType}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, businessType: e.target.value }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors.businessType ? "border-[#D64545]" : "border-[#E4E8EF]"
            }`}
          >
            <option value="Optical Retail Store">Optical Retail Store</option>
            <option value="Eye Clinic / Hospital">Eye Clinic / Hospital</option>
            <option value="Chain Store">Chain Store</option>
            <option value="Wholesaler / Distributor">Wholesaler / Distributor</option>
            <option value="Sole Proprietorship">Sole Proprietorship</option>
            <option value="Partnership / LLP">Partnership / LLP</option>
            <option value="Private Limited">Private Limited</option>
          </select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="Business Email Address"
          required
          id="biz-email"
          error={fieldErrors.businessEmail}
        >
          {formData.emailVerified ? (
            <div className="space-y-1.5">
              <div className="relative flex items-center">
                <input
                  id="biz-email"
                  name="businessEmail"
                  type="email"
                  readOnly
                  value={formData.businessEmail}
                  className="w-full px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50/50 text-[#002050] text-sm font-medium focus:outline-none cursor-default pr-24"
                />
                <span className="absolute right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={resetEmailVerification}
                  className="text-xs font-bold text-[#F26A21] hover:underline"
                >
                  Change email
                </button>
              </div>
            </div>
          ) : (
            <input
              id="biz-email"
              name="businessEmail"
              type="email"
              required
              placeholder="e.g. store@visioncare.in"
              value={formData.businessEmail}
              onChange={(e) => handleEmailChange(e.target.value)}
              className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
                fieldErrors.businessEmail ? "border-[#D64545]" : "border-[#E4E8EF]"
              }`}
            />
          )}
        </FormField>

        <FormField
          label="Mobile Number (10 digits)"
          required
          id="biz-mobile"
          error={fieldErrors.mobile}
        >
          <input
            id="biz-mobile"
            name="mobile"
            type="tel"
            required
            maxLength={14}
            placeholder="9876543210"
            value={formData.mobile}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                mobile: e.target.value,
              }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors.mobile ? "border-[#D64545]" : "border-[#E4E8EF]"
            }`}
          />
        </FormField>
      </div>

      <FormField
        label="Registered Business Address Line 1"
        required
        id="biz-addr"
        error={fieldErrors["address.line1"] || fieldErrors.addressLine1}
      >
        <input
          id="biz-addr"
          name="addressLine1"
          type="text"
          required
          placeholder="Shop No. 12, Commercial Optical Plaza, Main Road"
          value={formData.addressLine1}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, addressLine1: e.target.value }))
          }
          className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
            fieldErrors["address.line1"] || fieldErrors.addressLine1
              ? "border-[#D64545]"
              : "border-[#E4E8EF]"
          }`}
        />
      </FormField>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField
          label="City"
          required
          id="biz-city"
          error={fieldErrors["address.city"] || fieldErrors.city}
        >
          <input
            id="biz-city"
            name="city"
            type="text"
            required
            placeholder="Ahmedabad"
            value={formData.city}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, city: e.target.value }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors["address.city"] || fieldErrors.city
                ? "border-[#D64545]"
                : "border-[#E4E8EF]"
            }`}
          />
        </FormField>

        <FormField
          label="State"
          required
          id="biz-state"
          error={fieldErrors["address.state"] || fieldErrors.state}
        >
          <input
            id="biz-state"
            name="state"
            type="text"
            required
            value={formData.state}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, state: e.target.value }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors["address.state"] || fieldErrors.state
                ? "border-[#D64545]"
                : "border-[#E4E8EF]"
            }`}
          />
        </FormField>

        <FormField
          label="PIN Code (6 digits)"
          required
          id="biz-pin"
          error={fieldErrors["address.pin"] || fieldErrors.pin}
        >
          <input
            id="biz-pin"
            name="pin"
            type="text"
            required
            maxLength={6}
            placeholder="380001"
            value={formData.pin}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                pin: e.target.value.replace(/\D/g, ""),
              }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition font-mono ${
              fieldErrors["address.pin"] || fieldErrors.pin
                ? "border-[#D64545]"
                : "border-[#E4E8EF]"
            }`}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <FormField
          label="Business / Entity PAN"
          required
          helperText="Mandatory 10-character PAN of applicant or business"
          id="biz-pan"
          error={fieldErrors.pan}
        >
          <input
            id="biz-pan"
            name="pan"
            type="text"
            required
            maxLength={10}
            placeholder="ABCDE1234F"
            value={formData.pan}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                pan: e.target.value.toUpperCase(),
              }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition font-mono ${
              fieldErrors.pan ? "border-[#D64545]" : "border-[#E4E8EF]"
            }`}
          />
        </FormField>

        <FormField
          label="GSTIN (Optional)"
          helperText="Optional — Agar aapke paas GSTIN nahi hai toh ise khali chhod sakte hain (Leave blank if not registered under GST)."
          id="biz-gstin"
          error={fieldErrors.gstin}
        >
          <input
            id="biz-gstin"
            name="gstin"
            type="text"
            maxLength={15}
            placeholder="24AAAAA0000A1Z5 (Optional - Leave blank if none)"
            value={formData.gstin}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                gstin: e.target.value.toUpperCase(),
              }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition font-mono ${
              fieldErrors.gstin ? "border-[#D64545]" : "border-[#E4E8EF]"
            }`}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 pt-1">
        <FormField
          label="Udyam / MSME Registration Number (Optional)"
          helperText="Government of India MSME number (Certificate upload mandatory in Step 3)"
          id="biz-udyam"
          error={fieldErrors.udyamRegistrationNo}
        >
          <input
            id="biz-udyam"
            name="udyamRegistrationNo"
            type="text"
            placeholder="UDYAM-GJ-01-0001234"
            value={formData.udyamRegistrationNo || ""}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                udyamRegistrationNo: e.target.value.toUpperCase(),
              }))
            }
            className="w-full px-4 py-2.5 rounded-xl border border-[#E4E8EF] text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition font-mono"
          />
        </FormField>
      </div>
    </div>
  );
}
