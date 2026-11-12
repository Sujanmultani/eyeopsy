"use client";

import { useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { FormField } from "@/components/ui/FormField";
import { Lock, Eye, EyeOff, ShieldCheck, Mail, ArrowLeft } from "lucide-react";

function ResetPasswordInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialIdentifier = searchParams.get("identifier") || "";

  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleDigitPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (!/^\d+$/.test(pastedData)) return;

    const digits = pastedData.slice(0, 6).split("");
    const newDigits = [...otpDigits];
    digits.forEach((digit, i) => {
      newDigits[i] = digit;
    });
    setOtpDigits(newDigits);

    const nextIndex = Math.min(5, digits.length);
    otpInputRefs.current[nextIndex]?.focus();
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const otp = otpDigits.join("");
    if (otp.length !== 6) {
      setError("Please enter the complete 6-digit reset code.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          otp,
          newPassword,
        }),
      });

      const data = await res.json();

      if (res.status === 401) {
        setError(data.error || "Invalid or expired verification code.");
        return;
      }

      if (res.status === 429) {
        setError("Too many attempts. Please try again in a few minutes.");
        return;
      }

      if (res.status === 503) {
        setError("Service temporarily unavailable. Please try again in a minute.");
        return;
      }

      if (!res.ok) {
        setError(data.error || "Failed to reset password. Please check your inputs.");
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/login?reset=success");
      }, 2500);
    } catch {
      setError("Service temporarily unavailable. Please try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="w-full max-w-md mx-auto bg-white rounded-3xl border border-[#E4E8EF] shadow-xl p-8 sm:p-10 my-8 text-center space-y-4">
        <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-black text-[#002050]">Password Reset Complete</h2>
        <p className="text-xs sm:text-sm text-[#44546C] leading-relaxed">
          Your password has been successfully updated. All active sessions have been revoked. Redirecting to sign in...
        </p>
        <div className="pt-4">
          <Link href="/login">
            <Button variant="primary" size="lg" className="w-full">
              Sign In Now
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-3xl border border-[#E4E8EF] shadow-xl p-8 sm:p-10 my-8">
      <div className="space-y-2 mb-6">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5F8FC] border border-[#E4E8EF] text-[11px] font-bold uppercase tracking-wider text-[#2C4868]">
          <Lock className="w-3.5 h-3.5 text-[#F26A21]" />
          Security Credentials
        </div>
        <h1 className="text-2xl font-black text-[#002050] tracking-tight">
          Create New Password
        </h1>
        <p className="text-xs sm:text-sm text-[#44546C] leading-relaxed">
          Enter the 6-digit code received via email and specify your new password.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4">
          <Toast type="danger" message={error} onClose={() => setError(null)} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Email or Merchant Code" required id="reset-identifier">
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7A90]" />
            <input
              id="reset-identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="merchant@store.com or EOP-MER-00001"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E4E8EF] text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition"
            />
          </div>
        </FormField>

        <div>
          <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-2">
            6-Digit Verification Code
          </label>
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            {otpDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  otpInputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                onPaste={handleDigitPaste}
                className="w-10 h-12 sm:w-11 sm:h-13 text-center text-lg font-black text-[#002050] rounded-xl border-2 border-[#E4E8EF] focus:border-[#F26A21] focus:ring-2 focus:ring-[#F26A21]/20 bg-[#F5F8FC] focus:bg-white outline-none transition"
              />
            ))}
          </div>
        </div>

        <FormField label="New Password" required id="reset-new-password">
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7A90]" />
            <input
              id="reset-new-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 chars (A-Z, a-z, 0-9, symbol)"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E4E8EF] text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7A90] hover:text-[#002050]"
              aria-label="Toggle password visibility"
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </FormField>

        <FormField label="Confirm New Password" required id="reset-confirm-password">
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7A90]" />
            <input
              id="reset-confirm-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E4E8EF] text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition"
            />
          </div>
        </FormField>

        <div className="pt-2 space-y-3">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            withArrow
            isLoading={loading}
            disabled={loading || otpDigits.join("").length !== 6 || !newPassword}
            className="w-full"
          >
            Update Password
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => router.push("/login")}
            className="w-full"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Sign In
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <Suspense
          fallback={
            <div className="p-12 text-center text-[#6B7A90] font-bold text-sm">
              Loading recovery portal...
            </div>
          }
        >
          <ResetPasswordInner />
        </Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
