"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Toast } from "@/components/ui/Toast";
import { Reveal, MaskedReveal } from "@/components/motion/Reveal";
import { PrecisionCard } from "@/components/motion/HoverLift";
import {
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  Send,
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
          "Thank you for reaching out. Our optical accounts team will get back to your practice within 24 hours.",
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
    <div className="min-h-dvh flex flex-col bg-white text-[#44546C]">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* 1. HEADER */}
        <section className="py-10 sm:py-16 lg:py-24 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-3 sm:space-y-4">
              <Reveal>
                <p className="text-xs sm:text-sm font-bold text-[#F26A21]">
                  Direct Support &amp; Dispensary Desk
                </p>
              </Reveal>

              <MaskedReveal delay={0.05}>
                <h1 className="text-[30px] sm:text-5xl lg:text-[54px] font-black text-[#002050] tracking-[-0.03em] leading-[1.08] lg:leading-[1.06]">
                  We&apos;re Here to Support Your Practice.
                </h1>
              </MaskedReveal>

              <Reveal delay={0.14}>
                <p className="text-[15px] sm:text-lg text-[#44546C] leading-relaxed max-w-2xl">
                  Questions regarding lens-care formulations, wholesale pricing tiers, or order dispatch status? Connect directly with our Surat headquarters.
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 2. CONTACT CHANNELS & INQUIRY FORM */}
        <section className="py-10 sm:py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-start">
              {/* LEFT: Steady Precision Contact Cards */}
              <div className="lg:col-span-5 space-y-4 sm:space-y-6">
                <PrecisionCard className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#001738] text-white space-y-4 optical-sheen">
                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                    <h2 className="text-lg font-black text-white">
                      WhatsApp Optical Desk
                    </h2>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Chat directly with our accounts coordinator for quick order assistance, retail orders, or invoice downloads.
                  </p>
                  <a
                    href="https://wa.me/919909934786?text=Hello%20EYEOPSY%20Team!%20I%20have%20an%20inquiry%20regarding%20optical%20supplies."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="luxury-btn inline-flex items-center justify-between w-full pl-5 pr-2.5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs group"
                  >
                    <span>Open WhatsApp Chat</span>
                    <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowRight className="w-3.5 h-3.5 text-white" />
                    </span>
                  </a>
                </PrecisionCard>

                <PrecisionCard className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#F5F8FC] space-y-5 sm:space-y-6">
                  <div className="flex items-start gap-4">
                    <Phone className="w-5 h-5 text-[#002050] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-[#6B7A90] block">
                        Telephone Hotline
                      </span>
                      <div className="font-black text-[#002050] text-lg tabular-nums">
                        +91 99099 34786
                      </div>
                      <div className="text-xs text-[#44546C] mt-0.5">
                        Mon to Sat: 8:30 AM to 8:30 PM IST
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <Mail className="w-5 h-5 text-[#002050] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-[#6B7A90] block">
                        Email Inquiries
                      </span>
                      <div className="font-bold text-[#002050] text-base">
                        eyeopsysupport@gmail.com
                      </div>
                      <div className="text-xs text-[#44546C] mt-0.5">
                        Customer support &amp; orders (LENZGLOW: lenzglowteam@gmail.com)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <MapPin className="w-5 h-5 text-[#002050] mt-0.5 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-[#6B7A90] block">
                        Registered Business
                      </span>
                      <div className="font-bold text-[#002050] text-sm">
                        EYEOPSY
                      </div>
                      <div className="text-xs text-[#44546C] mt-0.5 leading-relaxed">
                        113P/114, Shiv Society, Mandvi, Surat, Gujarat 394160, India.
                      </div>
                    </div>
                  </div>
                </PrecisionCard>
              </div>

              {/* RIGHT: Inquiry Form */}
              <Reveal delay={0.08} className="lg:col-span-7 p-5 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-[#F5F8FC]">
                <div className="mb-5 sm:mb-6">
                  <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight">
                    Send a Dispensary or Product Inquiry
                  </h2>
                  <p className="text-sm text-[#44546C] mt-1 leading-relaxed">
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
                      <label className="block text-xs font-bold text-[#002050] mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Optometrist / Dispensary Contact"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E8EF] text-sm font-medium text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#002050] mb-1.5">
                        Optical Store / Clinic Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Vision Care Optical"
                        value={formData.businessName}
                        onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E8EF] text-sm font-medium text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#002050] mb-1.5">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="name@opticalstore.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E8EF] text-sm font-medium text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#002050] mb-1.5">
                        Phone / WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E8EF] text-sm font-medium text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#002050] mb-1.5">
                      Inquiry / Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Tell us about your dispensary requirements, volume needs, or questions..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E8EF] text-sm font-medium text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="luxury-btn w-full py-4 rounded-full bg-[#002050] hover:bg-[#003882] text-white font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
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
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
