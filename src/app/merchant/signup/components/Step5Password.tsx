"use client";

import { FormField } from "@/components/ui/FormField";
import { MerchantSignupFormData } from "../types";

interface Step5Props {
  formData: MerchantSignupFormData;
  setFormData: React.Dispatch<React.SetStateAction<MerchantSignupFormData>>;
  fieldErrors?: Record<string, string>;
}

export function Step5Password({
  formData,
  setFormData,
  fieldErrors = {},
}: Step5Props) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E8EF] pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#2C4868]">
          Step 5 of 6
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-0.5">
          Account Password &amp; Security
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7A90] mt-1">
          Choose a robust password to safeguard your wholesale ordering and
          financial records.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
        <FormField
          label="Password"
          required
          helperText="Min 8 characters with uppercase, lowercase, number & symbol"
          id="pwd-input"
          error={fieldErrors.password}
        >
          <input
            id="pwd-input"
            name="password"
            type="password"
            required
            placeholder="••••••••••••"
            value={formData.password}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, password: e.target.value }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors.password ? "border-[#D64545]" : "border-[#E4E8EF]"
            }`}
          />
        </FormField>

        <FormField
          label="Confirm Password"
          required
          id="pwd-confirm-input"
          error={fieldErrors.confirmPassword}
        >
          <input
            id="pwd-confirm-input"
            name="confirmPassword"
            type="password"
            required
            placeholder="••••••••••••"
            value={formData.confirmPassword}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                confirmPassword: e.target.value,
              }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors.confirmPassword ? "border-[#D64545]" : "border-[#E4E8EF]"
            }`}
          />
        </FormField>
      </div>
    </div>
  );
}
