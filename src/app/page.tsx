"use client";

import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { motion } from "framer-motion";
import {
  Sparkles,
  Glasses,
  Eye,
  Disc,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  PackageCheck,
  Receipt,
} from "lucide-react";

export default function HomePage() {
  const serviceCards = [
    {
      id: "eyecare",
      title: "Eye Care",
      tagline: "Dedicated clinical & preventive care",
      description: "Lubricating drops, anti-fog solutions, eye washes, and lens care accessories for optical health.",
      icon: Eye,
      accent: "bg-blue-50 text-blue-600 border-blue-200",
      badge: "Healthcare",
    },
    {
      id: "eyewear",
      title: "Eyewear",
      tagline: "Frames, spectacles & sunglasses",
      description: "Premium optical frames crafted with lightweight acetate, titanium, and modern TR90 materials.",
      icon: Glasses,
      accent: "bg-amber-50 text-amber-600 border-amber-200",
      badge: "Optical Frames",
    },
    {
      id: "contactlenses",
      title: "Contact Lenses",
      tagline: "Daily & monthly soft hydrogel lenses",
      description: "High-transmissibility contact lenses with UV blocking and comfortable all-day moisture retention.",
      icon: Disc,
      accent: "bg-emerald-50 text-emerald-600 border-emerald-200",
      badge: "Lenses",
    },
    {
      id: "lenzglow",
      title: "LENZGLOW",
      tagline: "Crystal Clear Vision — Every Time",
      description: "Our proprietary anti-static lens cleaner formula. Removes smudges, dust, and fingerprint oils in one wipe.",
      icon: Sparkles,
      accent: "bg-orange-50 text-[#F26A21] border-orange-200",
      badge: "Flagship Product",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 selection:bg-[#F26A21]/20">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 border-b border-slate-200 bg-gradient-to-b from-white via-slate-50/50 to-slate-100/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-6">
              {/* Badge */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0B2A5B]"
              >
                <ShieldCheck className="w-4 h-4 text-[#F26A21]" />
                <span>Verified Optical B2B Commerce Network</span>
              </motion.div>

              {/* Main Heading */}
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#0B2A5B] font-inter leading-[1.15]"
              >
                Clear Vision <span className="text-[#F26A21]">/</span> Brighter Lives
              </motion.h1>

              {/* Subheading */}
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-lg sm:text-xl text-slate-600 leading-relaxed"
              >
                The trusted supply chain platform for optical retailers, opticians, and vision-care professionals across Gujarat and India.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4"
              >
                <Link
                  href="/merchant/signup"
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 text-base font-semibold text-white bg-[#F26A21] hover:bg-[#D95612] rounded-xl shadow-sm hover:shadow transition-all"
                >
                  <span>Become a Merchant</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="#services"
                  className="w-full sm:w-auto px-6 py-3.5 text-base font-semibold text-[#0B2A5B] bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-all"
                >
                  Explore Now
                </Link>
              </motion.div>

              {/* Feature Highlights */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium"
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> GST Verified Merchants
                </span>
                <span className="flex items-center gap-1.5">
                  <PackageCheck className="w-4 h-4 text-emerald-600" /> Direct Manufacturer Bulk Pricing
                </span>
                <span className="flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-emerald-600" /> Automated GST Invoicing
                </span>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 4 SERVICE CARDS SECTION */}
        <section id="services" className="py-16 md:py-24 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-xs uppercase tracking-widest font-bold text-[#F26A21] mb-2">
                Core Catalog Families
              </h2>
              <p className="text-3xl font-bold tracking-tight text-[#0B2A5B]">
                Everything your optical store needs to grow
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {serviceCards.map((card) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.id}
                    id={card.id}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col justify-between p-6 rounded-2xl bg-slate-50 border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#0B2A5B]/30 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className={`p-3 rounded-xl border ${card.accent}`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-slate-200">
                          {card.badge}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-[#0B2A5B] mb-1">
                        {card.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#F26A21] mb-3">
                        {card.tagline}
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {card.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-200/60">
                      <Link
                        href="/merchant/signup"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2A5B] hover:text-[#F26A21] transition-colors"
                      >
                        <span>View wholesale specs</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* LENZGLOW SPOTLIGHT SECTION */}
        <section id="lenzglow" className="py-16 bg-gradient-to-r from-[#071C3D] via-[#0B2A5B] to-[#123E84] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
              <div className="space-y-4">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#F26A21] text-white tracking-wide uppercase">
                  Featured B2B Product
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                  LENZGLOW Spectacle Cleaner
                </h2>
                <p className="text-lg text-slate-200 font-medium">
                  "Crystal Clear Vision — Every Time"
                </p>
                <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                  LENZGLOW is our signature spectacle and lens cleaning formulation engineered for high-definition optical lenses, anti-reflective coatings, and screens. Non-alcoholic, streak-free, and safe for all premium coatings.
                </p>
                <div className="pt-2 flex flex-wrap gap-4 text-xs font-medium text-slate-300">
                  <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                    Sizes: 50 ml & 100 ml
                  </div>
                  <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                    Trial Pack: 10 bottles (First-time merchants)
                  </div>
                  <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
                    Standard MOQ: 50 bottles
                  </div>
                </div>
              </div>

              <div className="bg-white/5 border border-white/15 p-8 rounded-2xl backdrop-blur-sm space-y-5">
                <h3 className="text-xl font-bold text-white">
                  Exclusive Retailer Sampling Program
                </h3>
                <p className="text-sm text-slate-200">
                  Approved optical merchants are eligible for a 1-time 10-bottle trial pack of LENZGLOW 100ml to evaluate quality and retail customer response.
                </p>
                <div className="pt-2">
                  <Link
                    href="/merchant/signup"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F26A21] hover:bg-[#D95612] text-white text-sm font-semibold transition-all shadow"
                  >
                    <span>Register to Request Trial</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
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
