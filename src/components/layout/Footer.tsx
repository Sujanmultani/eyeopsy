import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin, ArrowRight, ShieldCheck, FileCheck2, Truck, MessageCircle } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#001738] text-slate-300 border-t border-white/10 relative overflow-hidden">
      {/* Subtle atmospheric glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#F26A21]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Trust Ribbon */}
      <div className="border-b border-white/10 py-6 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-xs">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold text-white block">100% AR Safe</span>
                <span className="text-white/60 text-[11px]">Certified non-abrasive micellar base</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <FileCheck2 className="w-5 h-5 text-[#FFA372] shrink-0" />
              <div>
                <span className="font-bold text-white block">18% GST Invoices</span>
                <span className="text-white/60 text-[11px]">Instant ITC claim with itemized HSN</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Truck className="w-5 h-5 text-blue-400 shrink-0" />
              <div>
                <span className="font-bold text-white block">Fast Dispatch</span>
                <span className="text-white/60 text-[11px]">Nationwide insured courier &amp; cargo</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold text-white block">Direct WhatsApp</span>
                <span className="text-white/60 text-[11px]">+91 99099 34786 (8:30 AM – 8:30 PM)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">
          {/* Column 1: Brand Info (2 Columns on Large) */}
          <div className="lg:col-span-2 space-y-5">
            <Link href="/" className="inline-block group">
              <Image
                src="/images/eyeopsy-logo.png"
                alt="EYEOPSY"
                width={150}
                height={42}
                className="h-9 w-auto brightness-0 invert object-contain transition-transform group-hover:scale-105"
              />
            </Link>

            <p className="text-xs sm:text-sm text-slate-300/80 leading-relaxed max-w-sm">
              Care for Your Vision. Specialized optical supply and lens care manufacturing platform connecting verified optical dispensaries, optometrists, and labs across India.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400">
              <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                GST Registered Platform
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10">
                Ophthalmic ISO Standard
              </span>
            </div>
          </div>

          {/* Column 2: Products & Catalog */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-[0.2em]">
              Formulations
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link href="/products" className="text-slate-300 hover:text-white transition-colors">
                  LENZGLOW™ PEARL &amp; MAGIC BLUE
                </Link>
              </li>
              <li>
                <Link href="/products" className="text-slate-300 hover:text-white transition-colors">
                  LENZGLOW™ LENZ PRO (Premium)
                </Link>
              </li>
              <li>
                <Link href="/products" className="text-slate-300 hover:text-white transition-colors">
                  Finished Ophthalmic Lenses
                </Link>
              </li>
              <li>
                <Link href="/products" className="text-slate-300 hover:text-white transition-colors">
                  Dispensary Workshop Kits
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Governance & Platform */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-[0.2em]">
              Dispensary Hub
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link href="/register" className="text-blue-300 hover:text-white transition-colors font-medium">
                  Single Buyer (Retail) Register &rarr;
                </Link>
              </li>
              <li>
                <Link href="/merchant/signup" className="text-slate-300 hover:text-[#FFA372] transition-colors font-bold">
                  Register Merchant Account &rarr;
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-slate-300 hover:text-white transition-colors">
                  Account Sign In (Retail &amp; Merchant)
                </Link>
              </li>
              <li>
                <Link href="/orders" className="text-slate-300 hover:text-white transition-colors">
                  Track Order &amp; Invoices
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-slate-300 hover:text-white transition-colors">
                  About Our Purpose
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="text-slate-300 hover:text-white transition-colors">
                  Shipping &amp; Logistics
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="text-slate-300 hover:text-white transition-colors">
                  Refund &amp; Return Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-slate-300 hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Factory Desk */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-[0.2em]">
              Support &amp; Accounts
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#FFA372] mt-0.5 shrink-0" />
                <div>
                  <a href="tel:+919909934786" className="text-white font-bold hover:underline">
                    +91 99099 34786
                  </a>
                  <p className="text-[11px] text-slate-400">Call / WhatsApp Hotline</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#FFA372] mt-0.5 shrink-0" />
                <div>
                  <a href="mailto:eyeopsysupport@gmail.com" className="text-white hover:underline">
                    eyeopsysupport@gmail.com
                  </a>
                  <p className="text-[11px] text-slate-400">Order &amp; Customer Care</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FFA372] mt-0.5 shrink-0" />
                <span className="text-slate-300 text-xs leading-relaxed">
                  113P/114, Shiv Society, Mandvi, Surat, Gujarat – 394160, India.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Sub-Bar */}
      <div className="border-t border-white/10 py-6 bg-black/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            &copy; {new Date().getFullYear()} EYEOPSY. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span>&bull;</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
            <span>&bull;</span>
            <span className="text-white/60">Made for Vision Care in India 🇮🇳</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
