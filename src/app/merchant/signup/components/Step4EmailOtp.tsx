"use client";

import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { MerchantSignupFormData } from "../types";

interface Step4Props {
  formData: MerchantSignupFormData;
  setFormData: React.Dispatch<React.SetStateAction<MerchantSignupFormData>>;
  otpSent: boolean;
  otpLoading: boolean;
  resendCountdown: number;
  attemptsLeft: number;
  devOtp: string | null;
  handleSendEmailOtp: () => void;
  handleVerifyEmailOtp: () => void;
}

export function Step4EmailOtp({
  formData,
  setFormData,
  otpSent,
  otpLoading,
  resendCountdown,
  attemptsLeft,
  devOtp,
  handleSendEmailOtp,
  handleVerifyEmailOtp,
}: Step4Props) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E8EF] pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#2C4868]">
          Step 4 of 6
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-0.5">
          Contact Verification
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7A90] mt-1">
          Verify your business email to ensure you receive order alerts and
          tax invoices.
        </p>
      </div>

      <div className="max-w-md space-y-4">
        <FormField label="Business Email" id="verify-email">
          <input
            id="verify-email"
            type="email"
            disabled
            value={formData.businessEmail}
            className="w-full px-4 py-2.5 rounded-xl border border-[#E4E8EF] text-slate-500 bg-slate-100 text-sm"
          />
        </FormField>

        {!formData.emailVerified ? (
          <div className="space-y-4 pt-2">
            {/* Dev Mode Banner (strictly gated when devOtp is present in response) */}
            {devOtp && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-mono font-medium flex items-center justify-between shadow-2xs">
                <span>
                  DEV MODE: your code is{" "}
                  <strong className="text-amber-950 font-bold underline tracking-wider">
                    {devOtp}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, emailOtp: devOtp }))
                  }
                  className="px-2 py-1 bg-amber-200 hover:bg-amber-300 text-amber-900 rounded font-sans text-[11px] font-bold transition"
                >
                  Auto-fill
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={resendCountdown > 0 || otpLoading}
                onClick={handleSendEmailOtp}
                isLoading={otpLoading}
              >
                {resendCountdown > 0
                  ? `Resend Code in ${resendCountdown}s`
                  : otpSent
                  ? "Resend Verification Code"
                  : "Send 6-Digit Code"}
              </Button>
              {otpSent && resendCountdown > 0 && (
                <span className="text-xs font-semibold text-[#1E8E5A]">
                  Code sent to your email!
                </span>
              )}
            </div>

            {otpSent && (
              <div className="space-y-3 pt-3">
                <FormField
                  label="Enter 6-Digit Verification Code"
                  required
                  id="verify-otp"
                  helperText={`Attempts remaining: ${attemptsLeft} of 5`}
                >
                  <input
                    id="verify-otp"
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={formData.emailOtp}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        emailOtp: e.target.value.replace(/\D/g, ""),
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E4E8EF] text-[#002050] text-base font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white"
                  />
                </FormField>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={otpLoading || formData.emailOtp.length !== 6}
                  onClick={handleVerifyEmailOtp}
                  isLoading={otpLoading}
                >
                  Confirm Verification Code
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center gap-3 text-[#1E8E5A]">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <div>
              <div className="text-sm font-bold">Email Verified</div>
              <div className="text-xs text-emerald-700">
                {formData.businessEmail} is confirmed as your primary
                merchant dispatch channel.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
