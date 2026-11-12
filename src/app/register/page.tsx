"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Toast } from "@/components/ui/Toast";
import {
  ShoppingBag,
  Store,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Eye,
  EyeOff,
  User,
  Mail,
  Phone,
  Lock,
  MapPin,
  Sparkles,
} from "lucide-react";

export default function SingleBuyerRegisterPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    line1: "",
    city: "",
    state: "",
    pin: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (formData.name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register-consumer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          mobile: formData.mobile || undefined,
          password: formData.password,
          address: {
            line1: formData.line1 || undefined,
            city: formData.city || undefined,
            state: formData.state || undefined,
            pin: formData.pin || undefined,
          },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Registration failed. Please check your details.");
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/login?registered=consumer");
      }, 1500);
    } catch {
      setError("Service temporarily unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFD]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          {/* Top Pathway Indicator Switcher */}
          <div className="mb-8 p-1.5 rounded-full bg-slate-200/70 border border-[#E4E8EF] max-w-lg mx-auto flex items-center justify-between text-xs font-bold">
            <div className="px-5 py-2.5 rounded-full bg-[#002050] text-white shadow-sm flex items-center gap-2">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Single Product Buyer</span>
            </div>

            <Link
              href="/merchant/signup"
              className="px-5 py-2.5 rounded-full text-[#44546C] hover:text-[#002050] transition-colors flex items-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5 text-[#F26A21]" />
              <span>Optical Merchant (Bulk) &rarr;</span>
            </Link>
          </div>

          {/* Double-Bezel Hardware Wrapper */}
          <div className="p-2 sm:p-2.5 rounded-[2.5rem] bg-gradient-to-b from-[#002050]/15 via-white to-transparent border border-[#002050]/15 shadow-2xl shadow-slate-900/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 rounded-[calc(2.5rem-0.625rem)] overflow-hidden border border-[#E4E8EF] bg-white">
              {/* ========================================================= */}
              {/* LEFT INFO PANEL (5 Columns) */}
              {/* ========================================================= */}
              <div className="lg:col-span-5 bg-gradient-to-br from-[#001738] via-[#002050] to-[#01285E] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#F26A21]/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[10px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3 text-blue-300" />
                    <span>Instant Retail Setup</span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                    Single Product Buyer Registration
                  </h1>

                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    Purchase individual bottles of LENZGLOW™ formulas directly for personal, clinic trial, or home spectacle care.
                  </p>

                  {/* Highlights Checklist */}
                  <div className="space-y-3 pt-4 border-t border-white/10 text-xs">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span className="text-white/90">
                        <strong className="text-white">Zero Documents Required:</strong> No GSTIN, shop license, or business verification needed.
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span className="text-white/90">
                        <strong className="text-white">Order 1+ Bottles:</strong> No minimum order constraints (1 unit MOQ).
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span className="text-white/90">
                        <strong className="text-white">Doorstep Express Delivery:</strong> Direct parcel shipment across India with live tracking.
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span className="text-white/90">
                        <strong className="text-white">100% Genuine Formula:</strong> Safe for all prescription AR and blue-cut nanocoatings.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Notice */}
                <div className="relative z-10 pt-6 mt-8 border-t border-white/10">
                  <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15">
                    <span className="text-[11px] font-bold text-[#FFA372] block uppercase tracking-wider mb-1">
                      Need Wholesale Bulk Tiers?
                    </span>
                    <p className="text-[11px] text-white/80 leading-relaxed">
                      If you own an optical retail shop or hospital dispensary and require 50+ units with 18% GST input tax credit,{" "}
                      <Link href="/merchant/signup" className="text-white font-bold underline hover:text-[#FFA372]">
                        register as an Optical Merchant
                      </Link>
                      .
                    </p>
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* RIGHT FORM PANEL (7 Columns) */}
              {/* ========================================================= */}
              <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 bg-white flex flex-col justify-center">
                <div className="max-w-md mx-auto w-full space-y-6">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6B7A90]">
                      QUICK REGISTRATION
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-0.5">
                      Enter Your Basic Details
                    </h2>
                    <p className="text-xs text-[#5E6E82] mt-1">
                      Fill out the form below to create your single buyer account in under 60 seconds.
                    </p>
                  </div>

                  {error && (
                    <Toast type="danger" message={error} onClose={() => setError(null)} />
                  )}

                  {success && (
                    <Toast
                      type="success"
                      message="Account created successfully! Redirecting you to sign in..."
                    />
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#8A99AD] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rahul Sharma"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                        />
                      </div>
                    </div>

                    {/* Email & Mobile */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1">
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-[#8A99AD] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            placeholder="name@gmail.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1">
                          Mobile Number
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-[#8A99AD] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            placeholder="9876543210"
                            maxLength={10}
                            value={formData.mobile}
                            onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Delivery Address (Street) */}
                    <div>
                      <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1">
                        Delivery Address (Optional)
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#8A99AD] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="House/Flat No., Street, Landmark"
                          value={formData.line1}
                          onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                        />
                      </div>
                    </div>

                    {/* City, State, Pin */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-[#6B7A90] uppercase tracking-wider mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          placeholder="Ahmedabad"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[#6B7A90] uppercase tracking-wider mb-1">
                          State
                        </label>
                        <input
                          type="text"
                          placeholder="Gujarat"
                          value={formData.state}
                          onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[#6B7A90] uppercase tracking-wider mb-1">
                          PIN Code
                        </label>
                        <input
                          type="text"
                          placeholder="380001"
                          maxLength={6}
                          value={formData.pin}
                          onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Password & Confirm Password */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                      <div>
                        <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1">
                          Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-[#8A99AD] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={8}
                            placeholder="Min 8 characters"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1">
                          Confirm Password <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-[#8A99AD] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            minLength={8}
                            placeholder="Re-enter password"
                            value={formData.confirmPassword}
                            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Submit CTA Button with Button-in-Button Architecture */}
                    <div className="pt-3">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex items-center justify-between pl-6 pr-2 py-2 rounded-full bg-[#002050] hover:bg-[#002F6C] text-white font-bold text-xs sm:text-sm tracking-wide shadow-md shadow-slate-900/10 hover:shadow-lg transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-50 group/btn"
                      >
                        <span>{loading ? "Creating Account..." : "Create Single Buyer Account"}</span>
                        <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center group-hover/btn:translate-x-1 group-hover/btn:scale-105 transition-all">
                          <ArrowRight className="w-4 h-4 text-white" />
                        </span>
                      </button>
                    </div>

                    {/* Already have account */}
                    <div className="pt-3 text-center">
                      <span className="text-xs text-[#6B7A90]">Already have an account? </span>
                      <Link href="/login" className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline">
                        Sign In &rarr;
                      </Link>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
