"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { FormField } from "@/components/ui/FormField";
import { Mail, ArrowLeft, KeyRound, ShieldAlert } from "lucide-react";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setDevOtp(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });

      const data = await res.json();

      if (res.status === 429) {
        setError("Too many attempts. Please try again in a few minutes.");
        return;
      }

      if (res.status === 503) {
        setError("Service temporarily unavailable. Please try again in a minute.");
        return;
      }

      if (!res.ok) {
        setError(data.error || "Failed to submit request. Please try again.");
        return;
      }

      setSuccessMessage(
        data.message ||
          "If an account matches that email or merchant code, we've sent password reset instructions."
      );

      if (data.devOtp) {
        setDevOtp(data.devOtp);
      }
    } catch {
      setError("Service temporarily unavailable. Please try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md mx-auto bg-white rounded-3xl border border-[#E4E8EF] shadow-xl p-8 sm:p-10 my-8">
          <div className="space-y-2 mb-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5F8FC] border border-[#E4E8EF] text-[11px] font-bold uppercase tracking-wider text-[#2C4868]">
              <KeyRound className="w-3.5 h-3.5 text-[#F26A21]" />
              Account Recovery
            </div>
            <h1 className="text-2xl font-black text-[#002050] tracking-tight">
              Reset Your Password
            </h1>
            <p className="text-xs sm:text-sm text-[#44546C] leading-relaxed">
              Enter your registered email address or Merchant Code. We&apos;ll send you a 6-digit verification code.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-4">
              <Toast type="danger" message={error} onClose={() => setError(null)} />
            </div>
          )}

          {successMessage ? (
            <div className="space-y-5">
              <div
                role="status"
                className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs sm:text-sm leading-relaxed"
              >
                {successMessage}
              </div>

              {devOtp && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>DEV MODE:</strong> your reset OTP is{" "}
                    <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono font-bold text-amber-950">
                      {devOtp}
                    </code>
                  </span>
                </div>
              )}

              <div className="pt-2 space-y-3">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() =>
                    router.push(
                      `/reset-password?identifier=${encodeURIComponent(identifier.trim())}`
                    )
                  }
                >
                  Continue to Enter Code
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  className="w-full"
                  onClick={() => router.push("/login")}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Sign In
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Email or Merchant Code" required id="forgot-identifier">
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7A90]" />
                  <input
                    id="forgot-identifier"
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

              <div className="pt-2 space-y-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  withArrow
                  isLoading={loading}
                  disabled={loading || !identifier.trim()}
                  className="w-full"
                >
                  Send Reset Code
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
          )}

          <div className="mt-8 pt-4 border-t border-[#E4E8EF] text-center text-xs text-[#6B7A90]">
            Remember your credentials?{" "}
            <Link href="/login" className="font-bold text-[#F26A21] hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
