import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin, ShieldCheck, FileCheck2, Truck, MessageCircle } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#001738] text-slate-300">
      {/* Top Trust Strip separated by surface tone */}
      <div className="py-5 sm:py-7 bg-[#002050]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-xs">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold text-white block">100% AR Safe</span>
                <span className="text-slate-300 text-[11px]">Non-abrasive micellar base</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <FileCheck2 className="w-5 h-5 text-[#FFA372] shrink-0" />
              <div>
                <span className="font-bold text-white block">18% GST Invoices</span>
                <span className="text-slate-300 text-[11px]">Itemized HSN billing</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Truck className="w-5 h-5 text-blue-300 shrink-0" />
              <div>
                <span className="font-bold text-white block">Fast Dispatch</span>
                <span className="text-slate-300 text-[11px]">Insured nationwide courier</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <MessageCircle className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold text-white block">Direct WhatsApp</span>
                <span className="text-slate-300 text-[11px] tabular-nums">+91 99099 34786 (8:30 AM – 8:30 PM)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-8">
          <div className="col-span-2 lg:col-span-2 space-y-4 sm:space-y-5">
            <Link href="/" className="inline-block">
              <Image
                src="/images/eyeopsy-logo.png"
                alt="EYEOPSY"
                width={150}
                height={42}
                className="h-9 w-auto brightness-0 invert object-contain"
              />
            </Link>

            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Care for Your Vision. Optical supply and lens-care platform connecting optometrists, retail eyewear buyers, and optical dispensaries across India.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate-200">
              <span className="px-3 py-1 rounded-full bg-white/10 font-medium">
                GST Compliant Billing
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 font-medium">
                Ophthalmic Grade Care
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white">Formulations</h4>
            <ul className="space-y-2.5 text-sm">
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

          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white">Dispensary &amp; Support</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/register" className="text-blue-200 hover:text-white transition-colors font-medium">
                  Single Buyer Register &rarr;
                </Link>
              </li>
              <li>
                <Link href="/merchant/signup" className="text-[#FFA372] hover:text-white transition-colors font-semibold">
                  Register Merchant Account &rarr;
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-slate-300 hover:text-white transition-colors">
                  Account Sign In
                </Link>
              </li>
              <li>
                <Link href="/orders" className="text-slate-300 hover:text-white transition-colors">
                  Track Order &amp; Invoices
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-slate-300 hover:text-white transition-colors">
                  About EYEOPSY
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="text-slate-300 hover:text-white transition-colors">
                  Shipping Policy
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

          <div className="col-span-2 lg:col-span-1 space-y-4">
            <h4 className="text-sm font-bold text-white">Contact Desk</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#FFA372] mt-1 shrink-0" />
                <div>
                  <a href="tel:+919909934786" className="text-white font-bold hover:underline tabular-nums">
                    +91 99099 34786
                  </a>
                  <p className="text-xs text-slate-400">Call / WhatsApp Hotline</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#FFA372] mt-1 shrink-0" />
                <div>
                  <a href="mailto:eyeopsysupport@gmail.com" className="text-white hover:underline break-all">
                    eyeopsysupport@gmail.com
                  </a>
                  <p className="text-xs text-slate-400">Order &amp; Customer Care</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FFA372] mt-1 shrink-0" />
                <div className="text-xs text-slate-300 leading-relaxed">
                  113P/114, Shiv Society, Mandvi, Surat, Gujarat – 394160, India.
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Band */}
        <div className="mt-10 sm:mt-14 bg-[#00112A] px-4 sm:px-6 py-5 sm:py-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs text-slate-400 text-center sm:text-left">
          <p>&copy; {new Date().getFullYear()} EYEOPSY. Care for Your Vision. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Website T&amp;C
            </Link>
            <Link href="/merchant/terms" className="hover:text-white transition-colors">
              LENZGLOW Merchant T&amp;C
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
