"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Toast } from "@/components/ui/Toast";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  ShieldCheck,
  Send,
  Building2,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    businessName: "",
    email: "",
    phone: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "danger";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      setStatusMessage({
        type: "danger",
        text: "Please fill out your name, email, and message.",
      });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage({
          type: "danger",
          text: data.error || "Could not submit your inquiry. Please try again.",
        });
        return;
      }

      setStatusMessage({
        type: "success",
        text:
          data.message ||
          "Thank you for reaching out! Our optical accounts team will get back to your practice within 24 hours.",
      });
      setFormData({
        name: "",
        businessName: "",
        email: "",
        phone: "",
        message: "",
      });
    } catch {
      setStatusMessage({
        type: "danger",
        text: "Network error while sending inquiry. Please try again or reach us on WhatsApp.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* ========================================================================= */}
        {/* 1. HERO SECTION (Agency High-End Typography & Atmospheric Depth) */}
        {/* ========================================================================= */}
        <section className="relative py-20 lg:py-28 overflow-hidden bg-gradient-to-b from-white via-[#F8FAFD] to-[#F1F5FA] border-b border-[#E4E8EF]">
          <div className="absolute top-1/4 left-1/3 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-[#002050]/5 via-[#F26A21]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#002050]/[0.05] border border-[#002050]/10 text-[11px] font-bold uppercase tracking-[0.22em] text-[#002050] mb-5 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F26A21] animate-pulse" />
              <span>Direct Support &amp; Dispensary Desk</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#002050] tracking-tight leading-[1.12] max-w-4xl mx-auto">
              We&apos;re Here to Support Your Practice.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#002050] via-[#003882] to-[#F26A21]">
                Every Step of the Way.
              </span>
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-[#44546C] mt-6 leading-relaxed max-w-2xl mx-auto">
              Have questions regarding formulation safety, dispensary wholesale pricing tiers, or bulk shipment status? Connect directly with our Gujarat headquarters.
            </p>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. DUAL-LANE CONTACT & INQUIRY STAGE */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-[#FAFBFD]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* ========================================================= */}
              {/* LEFT COLUMN: DIRECT CHANNELS & DESK (5 Columns) */}
              {/* ========================================================= */}
              <div className="lg:col-span-5 space-y-6">
                {/* Instant WhatsApp Card */}
                <div className="p-2 rounded-[2rem] bg-gradient-to-b from-emerald-500/10 via-white to-transparent border border-emerald-500/20 shadow-md shadow-emerald-500/5">
                  <div className="p-6 rounded-[calc(2rem-0.5rem)] bg-white border border-[#E4E8EF]">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                        <MessageCircle className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                          Instant Response Channel
                        </span>
                        <h3 className="text-base font-black text-[#002050]">
                          WhatsApp Optical Desk
                        </h3>
                      </div>
                    </div>
                    <p className="text-xs text-[#5E6E82] leading-relaxed mb-4">
                      Chat directly with our dispensary accounts coordinator for quick order assistance, retail single-bottle orders, or invoice downloads.
                    </p>
                    <a
                      href="https://wa.me/919909934786?text=Hello%20EYEOPSY%20Team!%20I%20have%20an%20inquiry%20regarding%20optical%20supplies."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between w-full px-5 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98] group"
                    >
                      <span>Open WhatsApp Chat</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </a>
                  </div>
                </div>

                {/* Direct Hotline & Email Card */}
                <div className="p-2 rounded-[2rem] bg-white border border-[#E4E8EF] shadow-sm">
                  <div className="p-6 rounded-[calc(2rem-0.5rem)] bg-[#FDFEFE] space-y-5">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#002050]/5 text-[#002050] flex items-center justify-center shrink-0">
                        <Phone className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90]">
                          Telephone Hotline
                        </span>
                        <div className="font-black text-[#002050] text-base sm:text-lg">
                          +91 99099 34786
                        </div>
                        <div className="text-xs text-[#5E6E82] mt-0.5">
                          Mon – Sat: 8:30 AM – 8:30 PM IST
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#F0F3F7] flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#002050]/5 text-[#002050] flex items-center justify-center shrink-0">
                        <Mail className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90]">
                          Email Inquiries
                        </span>
                        <div className="font-bold text-[#002050] text-sm sm:text-base">
                          eyeopsysupport@gmail.com
                        </div>
                        <div className="text-xs text-[#5E6E82] mt-0.5">
                          Customer support &amp; orders (LENZGLOW: lenzglowteam@gmail.com)
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#F0F3F7] flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#002050]/5 text-[#002050] flex items-center justify-center shrink-0">
                        <MapPin className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90]">
                          Registered Business
                        </span>
                        <div className="font-bold text-[#002050] text-xs sm:text-sm">
                          EYEOPSY
                        </div>
                        <div className="text-xs text-[#5E6E82] mt-0.5 leading-relaxed">
                          113P/114, Shiv Society, Mandvi, Surat, Gujarat – 394160, India.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* RIGHT COLUMN: MACHINED CONTACT FORM (7 Columns) */}
              {/* ========================================================= */}
              <div className="lg:col-span-7">
                <div className="p-2 sm:p-2.5 rounded-[2.5rem] bg-gradient-to-b from-[#002050]/10 via-white to-transparent border border-[#002050]/15 shadow-xl shadow-slate-900/5">
                  <div className="p-7 sm:p-10 rounded-[calc(2.5rem-0.625rem)] bg-white border border-[#E4E8EF]">
                    <div className="border-b border-[#F0F3F7] pb-5 mb-6">
                      <span className="text-[11px] font-bold text-[#F26A21] uppercase tracking-wider">
                        Send an Inquiry
                      </span>
                      <h2 className="text-2xl font-black text-[#002050] tracking-tight mt-1">
                        Dispensary &amp; Product Message
                      </h2>
                      <p className="text-xs text-[#5E6E82] mt-1.5 leading-relaxed">
                        Fill out the details below. Our account specialist will contact your practice promptly.
                      </p>
                    </div>

                    {statusMessage && (
                      <div className="mb-6">
                        <Toast
                          type={statusMessage.type}
                          message={statusMessage.text}
                          onClose={() => setStatusMessage(null)}
                        />
                      </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1.5">
                            Full Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Optometrist / Dispensary Contact"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1.5">
                            Optical Store / Clinic Name
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Vision Care Optical"
                            value={formData.businessName}
                            onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1.5">
                            Email Address <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            placeholder="name@opticalstore.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1.5">
                            Phone / WhatsApp Number
                          </label>
                          <input
                            type="tel"
                            placeholder="+91 98765 43210"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#002050] uppercase tracking-wider mb-1.5">
                          Inquiry / Message <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          required
                          rows={4}
                          placeholder="Tell us about your dispensary requirements, volume needs, or questions..."
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-all"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-4 rounded-full bg-[#002050] hover:bg-[#003882] text-white font-bold text-xs sm:text-sm tracking-wide shadow-md shadow-slate-900/10 hover:shadow-lg transition-all duration-300 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {isSubmitting ? (
                          <span>Submitting...</span>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>Send Message to Optical Desk</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
