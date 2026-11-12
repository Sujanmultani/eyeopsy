"use client";

import { useState, useRef, useEffect, Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { FormField } from "@/components/ui/FormField";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import {
  Lock,
  Mail,
  ShieldCheck,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
  ShoppingBag,
} from "lucide-react";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const isResetSuccess = searchParams.get("reset") === "success";

  const shouldReduceMotion = useReducedMotion();

  // Step 1: credentials, Step 2: otp
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // 6 separate OTP digit boxes
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingAttemptsHint, setRemainingAttemptsHint] = useState<string | null>(null);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [resendTimerKey, setResendTimerKey] = useState(0);
  const [canResend, setCanResend] = useState(false);

  // Auto-focus first OTP digit when transitioning to otp step
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 50);
    }
  }, [step]);

  // Handle Step 1: Submit Credentials
  async function handleCredentialsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRemainingAttemptsHint(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      const data = await res.json();

      if (res.status === 401) {
        setError(data.error || "Invalid email/merchant code or password.");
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
        setError(data.error || "Invalid email/merchant code or password.");
        return;
      }

      setMaskedEmail(data.maskedEmail || data.email || identifier);
      if (data.devOtp) {
        setDevOtp(data.devOtp);
      } else {
        setDevOtp(null);
      }

      setStep("otp");
      setCanResend(false);
      setResendTimerKey((prev) => prev + 1);
    } catch {
      setError("Service temporarily unavailable. Please try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  // Handle Step 2: Verify OTP
  const submitOtp = useCallback(
    async (codeToSubmit: string) => {
      if (codeToSubmit.length !== 6 || loading) return;

      setError(null);
      setRemainingAttemptsHint(null);
      setLoading(true);

      try {
        const res = await fetch("/api/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: identifier.trim(),
            otp: codeToSubmit,
            callbackUrl: callbackUrl || undefined,
            purpose: "login",
          }),
        });

        const data = await res.json();

        if (res.status === 401) {
          setError(data.error || "Invalid verification code.");
          if (data.error && /remaining/i.test(data.error)) {
            setRemainingAttemptsHint(data.error);
          }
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
          setError(data.error || "Failed to verify security code.");
          return;
        }

        const destination = data.redirectUrl || callbackUrl || "/";
        router.push(destination);
        router.refresh();
      } catch {
        setError("Service temporarily unavailable. Please try again in a minute.");
      } finally {
        setLoading(false);
      }
    },
    [callbackUrl, identifier, loading, router]
  );

  // Handle OTP digit inputs with auto-submit on 6th digit
  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);

    // Auto-focus next input
    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits entered
    const completeCode = newDigits.join("");
    if (completeCode.length === 6 && newDigits.every((d) => d !== "")) {
      submitOtp(completeCode);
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

    if (digits.length === 6) {
      submitOtp(digits.join(""));
    }
  };

  function handleOtpFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitOtp(otpDigits.join(""));
  }

  // Resend OTP
  async function handleResendOtp() {
    if (!canResend || loading) return;
    setError(null);
    setRemainingAttemptsHint(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        setError(data.error || "Failed to resend code.");
        return;
      }

      if (data.devOtp) {
        setDevOtp(data.devOtp);
      }

      setOtpDigits(["", "", "", "", "", ""]);
      setCanResend(false);
      setResendTimerKey((prev) => prev + 1);
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 50);
    } catch {
      setError("Service temporarily unavailable. Please try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  // Slide & cross-fade container variant (8px translation, 200ms)
  const containerVariants = {
    initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 },
    animate: { opacity: 1, x: 0 },
    exit: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -8 },
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-2 sm:p-2.5 rounded-[2.5rem] bg-gradient-to-b from-[#002050]/15 via-slate-100 to-transparent border border-[#002050]/15 shadow-2xl my-8 sm:my-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-[calc(2.5rem-0.625rem)] overflow-hidden border border-[#E4E8EF] bg-white">
      {/* Left Brand Panel */}
      <div className="lg:col-span-5 bg-gradient-to-br from-[#002050] to-[#001738] p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#F26A21]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#2563EB]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#F26A21]">
            SECURE PORTAL ACCESS
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
            Cleaner Lenses. <br />
            <span className="text-[#F26A21]">Clearer Vision.</span>
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm">
            Access your B2B optical merchant dispensary orders, tier discounts,
            automated GST tax invoices, and real-time shipment dispatches.
          </p>
        </div>

        {/* Product Imagery */}
        <div className="relative z-10 my-8 flex items-center justify-center">
          <div className="relative p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-xl max-w-[280px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/lenzglow-hero-pedestal.jpg"
              alt="LENZGLOW Cleaner Series"
              className="w-full h-auto rounded-xl object-contain drop-shadow-md"
            />
            <div className="mt-3 text-center">
              <span className="text-[11px] font-bold text-white uppercase tracking-wider block">
                LENZGLOW™ 100ml Ophthalmic Series
              </span>
              <span className="text-[10px] text-slate-300">
                0% Alcohol • Bio-Compatible Micellar Tech
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5 font-medium text-slate-300">
            <ShieldCheck className="w-4 h-4 text-[#F26A21]" />
            256-Bit Encrypted
          </span>
          <span>Admin &amp; Merchant Access</span>
        </div>
      </div>

      {/* Right Form Card Panel */}
      <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center bg-white">
        <div className="max-w-md mx-auto w-full space-y-6">
          {/* Header */}
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#2C4868]">
              {step === "credentials" ? "AUTHENTICATION" : "TWO-FACTOR SECURITY"}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
              {step === "credentials" ? "Sign In to Portal" : "Enter Verification Code"}
            </h1>
            <p className="text-xs sm:text-sm text-[#44546C] leading-relaxed">
              {step === "credentials"
                ? "Enter your registered email or Merchant Code (EOP-MER-XXXXX)."
                : `We sent a secure 6-digit OTP to ${maskedEmail}.`}
            </p>
          </div>

          {/* Password reset success notification */}
          {isResetSuccess && !error && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Your password was reset successfully. Please sign in with your new credentials.</span>
            </div>
          )}

          {/* Consumer registration success notification */}
          {searchParams.get("registered") === "consumer" && !error && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Your Single Buyer account is active! Please sign in with your email and password.</span>
            </div>
          )}

          {/* Role Alert for Error Messaging */}
          {error && (
            <div role="alert" aria-live="assertive">
              <Toast type="danger" message={error} onClose={() => setError(null)} />
            </div>
          )}

          {/* Animated Transition between Step 1 and Step 2 */}
          <motion.div
            key={step}
            variants={containerVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            {step === "credentials" ? (
              <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                <FormField label="Email or Merchant Code" required id="login-identifier">
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7A90]" />
                    <input
                      id="login-identifier"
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

                <FormField label="Password" required id="login-password">
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7A90]" />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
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

                {/* Link to Forgot Password */}
                <div className="flex justify-end -mt-1">
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-[#002050] hover:text-[#F26A21] transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    withArrow
                    isLoading={loading}
                    disabled={loading || !identifier.trim() || !password}
                    className="w-full"
                  >
                    Continue with Security Check
                  </Button>
                </div>

                <div className="pt-5 border-t border-[#E4E8EF] space-y-3 text-center text-xs">
                  {/* Single Buyer Fast Register Banner */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/70 text-[#002050] flex items-center justify-between gap-3 text-left">
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-blue-900 text-xs">
                        <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
                        <span>Single Product Buyer?</span>
                      </div>
                      <p className="text-[11px] text-blue-700/80 mt-0.5">
                        Zero documents required. Instant retail account in 60s.
                      </p>
                    </div>
                    <Link
                      href="/register"
                      className="px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shrink-0 transition-transform active:scale-[0.98]"
                    >
                      Register &rarr;
                    </Link>
                  </div>

                  <div className="text-[#6B7A90] pt-1">
                    Need B2B wholesale rates (50+ MOQ)?{" "}
                    <Link
                      href="/merchant/signup"
                      className="font-bold text-[#F26A21] hover:underline"
                    >
                      Register Optical Merchant &rarr;
                    </Link>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleOtpFormSubmit} className="space-y-6">
                {/* Yellow Dev Mode OTP Indicator (only in development without SMTP) */}
                {devOtp && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>DEV MODE:</strong> your code is{" "}
                      <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono font-bold text-amber-950">
                        {devOtp}
                      </code>
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-3 text-center">
                    6-Digit Verification Code
                  </label>

                  {/* 6 Separate Digit Boxes */}
                  <div className="flex items-center justify-center gap-2 sm:gap-3">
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
                        className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-black text-[#002050] rounded-xl border-2 border-[#E4E8EF] focus:border-[#F26A21] focus:ring-2 focus:ring-[#F26A21]/20 bg-[#F5F8FC] focus:bg-white outline-none transition"
                      />
                    ))}
                  </div>

                  {/* Remaining attempts hint ONLY shown after an incorrect attempt */}
                  {remainingAttemptsHint && (
                    <p className="mt-2 text-center text-xs font-medium text-amber-600">
                      {remainingAttemptsHint}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <CountdownTimer
                    key={resendTimerKey}
                    initialSeconds={60}
                    label="Resend in"
                    onExpire={() => setCanResend(true)}
                  />

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={!canResend || loading}
                    className="font-bold text-[#002050] hover:text-[#F26A21] disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Resend Code</span>
                  </button>
                </div>

                <div className="space-y-3 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={loading}
                    disabled={loading || otpDigits.join("").length !== 6}
                    className="w-full"
                  >
                    Verify Code &amp; Enter Portal
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    onClick={() => {
                      setStep("credentials");
                      setError(null);
                      setRemainingAttemptsHint(null);
                      setOtpDigits(["", "", "", "", "", ""]);
                    }}
                    className="w-full"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Credentials
                  </Button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFD]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <Suspense
          fallback={
            <div className="p-12 text-center text-[#6B7A90] font-bold text-sm">
              Loading security portal...
            </div>
          }
        >
          <LoginFormInner />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
