import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroParallaxImage } from "@/components/home/HeroParallaxImage";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { Reveal } from "@/components/motion/Reveal";
import { WHY_EYEOPSY_CLAIMS } from "@/content/claims";
import {
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Droplets,
  Store,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

export const metadata = {
  title: "EYEOPSY — Optical Care Commerce & Dispensary Supply",
  description:
    "Specialized optical lens care and dispensary supply platform for retail consumers and verified optical retailers across India.",
  openGraph: {
    title: "EYEOPSY — Optical Care Commerce & Dispensary Supply",
    description:
      "Specialized optical lens care and dispensary supply platform for retail consumers and verified optical retailers across India.",
    url: "https://eyeopsy.com",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function HomePage() {
  const faqs = [
    {
      q: "What types of lenses and coatings is LENZGLOW™ compatible with?",
      a: "LENZGLOW™ is engineered for all ophthalmic lenses, including high-index prescription lenses, progressive lenses, anti-reflective (AR) nanocoatings, blue-light filtering lenses, and polarized sunglasses.",
    },
    {
      q: "How should LENZGLOW™ be dispensed for best results?",
      a: "Our custom micro-atomizer nozzle delivers an ultra-fine mist. One or two light sprays per lens surface followed by wiping with a clean optical microfiber cloth provides complete, streak-free clarity without solution pooling into frame hinges.",
    },
    {
      q: "Who is eligible to open an EYEOPSY merchant account?",
      a: "EYEOPSY is a dedicated B2B wholesale platform for licensed eye care professionals, optical retail showrooms, optometric dispensaries, and ophthalmology clinics across India.",
    },
    {
      q: "What documents are required for merchant onboarding?",
      a: "Retailers provide basic business details, optical shop registration or GSTIN (where applicable), and contact information for the authorized dispensary manager.",
    },
    {
      q: "How are wholesale orders packed and dispatched?",
      a: "Every batch is securely packaged at our central fulfillment facilities to prevent transport leaks and dispatched with comprehensive digital consignment tracking until final store delivery.",
    },
  ];

  const products = [
    {
      size: "50 ML",
      name: "Pocket Atomizer",
      tagline: "Compact Everyday Carry",
      mrp: "₹99",
      sprays: "300+ Sprays",
      desc: "Designed for pockets, bags, and daily commute. Precision micro-atomizer delivers a fine mist without frame pooling.",
      sku: "LG-50-SPR",
      popular: false,
    },
    {
      size: "100 ML",
      name: "Daily Practice Spray",
      tagline: "Dispensary & Home Standard",
      mrp: "₹149",
      sprays: "650+ Sprays",
      desc: "Our flagship volume for regular optical wearers and retail display counters. Maximum optical clarity per bottle.",
      sku: "LG-100-SPR",
      popular: true,
    },
    {
      size: "250 ML",
      name: "Workshop Refill",
      tagline: "High-Volume Optical Practice",
      mrp: "₹299",
      sprays: "1,600+ Sprays",
      desc: "Economical high-capacity reservoir for optical workshop benches, lens fitting labs, and high-turnover practices.",
      sku: "LG-250-RFL",
      popular: false,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#44546C] font-sans antialiased selection:bg-orange/20 selection:text-navy">
      <Navbar />

      <main className="flex-1">
        {/* ========================================================================= */}
        {/* 1. HERO SECTION (Clean, Open & Impactful) */}
        {/* ========================================================================= */}
        <section className="relative overflow-hidden w-full bg-[#eef5fc] min-h-[540px] sm:min-h-[580px] lg:min-h-[620px] flex items-center border-b border-[#E4E8EF]">
          <HeroParallaxImage />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 py-16 sm:py-20 lg:py-24">
            <div className="max-w-xl lg:max-w-[520px] space-y-6">
              <span className="text-[11px] sm:text-xs font-bold tracking-[0.2em] uppercase text-[#00204A]/70 block">
                OPTICAL GRADE LENS CARE
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.08] text-[#00204A]">
                Your Lenses <br />
                <span className="text-[#F26A21]">Deserve the Best</span>
              </h1>

              <p className="text-base sm:text-lg text-[#5E6E82] font-normal leading-relaxed max-w-lg">
                Professional lens cleaning formulations engineered for multi-layer anti-reflective coatings. Streak-free clarity for spectacle wearers and optical dispensaries.
              </p>

              {/* 2 Explicit Purchase Options: Single Buyer vs Bulk Wholesale Buyer */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  href="/checkout?mode=single&sku=LZG-STD-50ML"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#002050] hover:bg-[#003882] text-white font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition-all active:scale-[0.98] group/single"
                >
                  <ShoppingBag className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Single Product Buy (₹99)</span>
                  <ArrowRight className="w-4 h-4 group-hover/single:translate-x-0.5 transition-transform" />
                </Link>

                <Link
                  href="/checkout?mode=bulk&sku=LZG-STD-100ML"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition-all active:scale-[0.98] group/bulk"
                >
                  <Store className="w-4 h-4 text-white shrink-0" />
                  <span>Bulk Purchase (50+ Units)</span>
                  <ArrowRight className="w-4 h-4 group-hover/bulk:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              <div className="text-xs text-[#5E6E82] flex items-center gap-2 pt-1">
                <span>Optical dispensary or clinic?</span>
                <Link href="/login" className="font-bold text-[#002050] hover:text-[#F26A21] underline transition-colors">
                  Merchant Portal Sign-In &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. AVAILABLE FORMULATIONS (Clean 3-Bottle Showcase) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-[#FBFDFE] border-b border-[#E4E8EF]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21] block mb-2">
                Factory Sealed &bull; 100% AR Coating Safe
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
                Available Formulations
              </h2>
              <p className="text-sm sm:text-base text-[#6B7A90] mt-3 leading-relaxed">
                Formulated with pharmaceutical deionized water and gentle micellar agents. Zero alcohol, zero ammonia, and zero streaks.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto">
              {products.map((p) => (
                <div
                  key={p.sku}
                  className={`relative p-8 rounded-3xl bg-white border transition-all duration-300 flex flex-col justify-between ${
                    p.popular
                      ? "border-[#F26A21] shadow-lg shadow-orange-500/5 ring-1 ring-[#F26A21]"
                      : "border-[#E4E8EF] shadow-2xs hover:shadow-md hover:border-[#002050]/20"
                  }`}
                >
                  {p.popular && (
                    <span className="absolute -top-3 left-8 px-3 py-1 rounded-full bg-[#F26A21] text-white text-[10px] font-bold uppercase tracking-wider">
                      Most Popular
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="text-xs font-mono font-bold text-[#F26A21] bg-orange-50 px-2.5 py-1 rounded-lg">
                        {p.size}
                      </span>
                      <span className="text-xs text-[#8A99AD] font-mono">
                        {p.sprays}
                      </span>
                    </div>

                    <h3 className="text-xl font-black text-[#002050] tracking-tight">
                      {p.name}
                    </h3>
                    <p className="text-xs font-bold text-[#F26A21] mt-1">
                      {p.tagline}
                    </p>

                    <div className="mt-4 mb-4 text-3xl font-black text-[#002050]">
                      {p.mrp}
                      <span className="text-xs font-normal text-[#8A99AD] ml-1">
                        MRP / Bottle
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#5E6E82] leading-relaxed">
                      {p.desc}
                    </p>
                  </div>

                  <div className="mt-8 pt-5 border-t border-[#F0F3F7] space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#8A99AD]">
                      <span>SKU: {p.sku}</span>
                      <span className="text-emerald-700 font-bold">100% AR Coating Safe</span>
                    </div>

                    {/* 2 Separate Options on each card */}
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/checkout?sku=${p.sku}&mode=single`}
                        className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#002050] text-[11px] font-bold transition-all text-center"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>Single ({p.mrp})</span>
                      </Link>

                      <Link
                        href={`/checkout?sku=${p.sku}&mode=bulk`}
                        className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-[#002050] hover:bg-[#003882] text-white text-[11px] font-bold transition-all text-center shadow-2xs"
                      >
                        <Store className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Bulk (50+)</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 3. TWO WAYS TO BUY (Single Buyer vs Optical Dispensary) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-white border-b border-[#E4E8EF]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#002050]/70 block mb-2">
                Ordering Options
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
                Two Ways to Order
              </h2>
              <p className="text-sm sm:text-base text-[#6B7A90] mt-3 leading-relaxed">
                Whether you need a single bottle for daily vision care or wholesale bulk stock for your optical practice.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch max-w-4xl mx-auto">
              {/* Option 1: Single Buyer */}
              <div className="p-8 sm:p-10 rounded-3xl bg-[#F8FAFD] border border-[#E4E8EF] flex flex-col justify-between hover:border-blue-300 transition-colors">
                <div>
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6">
                    <ShoppingBag className="w-5 h-5" />
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600 block mb-1">
                    Retail &bull; 1+ Bottles
                  </span>
                  <h3 className="text-2xl font-black text-[#002050] tracking-tight mb-3">
                    Single Bottle Buyer
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5E6E82] leading-relaxed mb-6">
                    For individual spectacle wearers and patients looking for trial or personal lens care.
                  </p>

                  <ul className="space-y-3 text-xs sm:text-sm text-[#002050] font-medium border-t border-[#E4E8EF] pt-5">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Zero business documents or license required</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Order any size (50ml, 100ml, or 250ml)</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Express nationwide doorstep courier delivery</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Instant website checkout with 100% Secure Online Payment (UPI / Cards)</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-[#E4E8EF] space-y-3">
                  <Link
                    href="/checkout?mode=single"
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#002050] hover:bg-[#002F6C] text-white font-bold text-xs sm:text-sm transition-all shadow-sm active:scale-[0.98]"
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-400" />
                    <span>Buy Single Bottle Online (1+)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <div className="flex items-center justify-between text-xs font-bold pt-1 px-1">
                    <Link
                      href="/products"
                      className="text-[#5E6E82] hover:text-[#002050] transition-colors"
                    >
                      Browse All Formulations &rarr;
                    </Link>
                    <Link
                      href="/register"
                      className="text-blue-600 hover:underline"
                    >
                      Create Consumer Account &rarr;
                    </Link>
                  </div>
                </div>
              </div>

              {/* Option 2: Wholesale Merchant */}
              <div className="p-8 sm:p-10 rounded-3xl bg-[#001738] text-white flex flex-col justify-between border border-white/10 shadow-lg">
                <div>
                  <div className="w-10 h-10 rounded-2xl bg-white/10 text-[#FFA372] flex items-center justify-center mb-6">
                    <Store className="w-5 h-5" />
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-[#FFA372] block mb-1">
                    B2B Wholesale &bull; 50+ MOQ
                  </span>
                  <h3 className="text-2xl font-black text-white tracking-tight mb-3">
                    Optical Dispensary Store
                  </h3>
                  <p className="text-xs sm:text-sm text-white/70 leading-relaxed mb-6">
                    For licensed optical retail showrooms, eye hospital dispensaries, and optometrists.
                  </p>

                  <ul className="space-y-3 text-xs sm:text-sm text-white/90 font-medium border-t border-white/10 pt-5">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#F26A21] shrink-0" />
                      <span>Tiered wholesale pricing with healthy retail margins</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#F26A21] shrink-0" />
                      <span>Automated 18% GST invoice for Input Tax Credit</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#F26A21] shrink-0" />
                      <span>Insured factory consignment with carton tracking</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
                  <Link
                    href="/checkout?mode=bulk"
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-xs sm:text-sm transition-all shadow-md active:scale-[0.98]"
                  >
                    <Store className="w-4 h-4" />
                    <span>Bulk Purchase Online (50+ Units)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <div className="flex items-center justify-between text-xs font-bold pt-1 px-1">
                    <Link
                      href="/merchant/signup"
                      className="text-[#FFA372] hover:underline"
                    >
                      Register Optical Store &rarr;
                    </Link>
                    <Link
                      href="/login"
                      className="text-white/80 hover:text-white transition-colors"
                    >
                      Merchant Login &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. THREE-STEP PRECISION PROTOCOL (Spray. Wipe. See Clearly.) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-[#FBFDFE] border-b border-[#E4E8EF]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="text-center max-w-xl mx-auto mb-14 sm:mb-16">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#002050]/70 block mb-2">
                Simple Protocol
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
                Spray. Wipe. See Clearly.
              </h2>
              <p className="text-sm sm:text-base text-[#6B7A90] mt-3 leading-relaxed">
                Three clinical steps to restore optical clarity without damaging delicate anti-reflective coatings.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
              <div className="p-8 rounded-3xl bg-white border border-[#E4E8EF] shadow-2xs">
                <span className="text-3xl font-black text-[#F26A21] font-mono block mb-3">
                  01
                </span>
                <h3 className="text-lg font-black text-[#002050] mb-2">
                  Precision Spray
                </h3>
                <p className="text-xs sm:text-sm text-[#5E6E82] leading-relaxed">
                  Hold the bottle 4–6 inches from the lens. Apply one light mist evenly across both sides of the lenses.
                </p>
              </div>

              <div className="p-8 rounded-3xl bg-white border border-[#E4E8EF] shadow-2xs">
                <span className="text-3xl font-black text-[#002050] font-mono block mb-3">
                  02
                </span>
                <h3 className="text-lg font-black text-[#002050] mb-2">
                  Microfiber Wipe
                </h3>
                <p className="text-xs sm:text-sm text-[#5E6E82] leading-relaxed">
                  Using a clean optical microfiber cloth, gently wipe in smooth circular motions to dissolve oils and dust.
                </p>
              </div>

              <div className="p-8 rounded-3xl bg-white border border-[#E4E8EF] shadow-2xs">
                <span className="text-3xl font-black text-emerald-600 font-mono block mb-3">
                  03
                </span>
                <h3 className="text-lg font-black text-[#002050] mb-2">
                  Crystal Clarity
                </h3>
                <p className="text-xs sm:text-sm text-[#5E6E82] leading-relaxed">
                  Enjoy high-definition transparency with zero rainbow glare rings and an active antistatic dust barrier.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 5. FORMULATION INTEGRITY & CLINICAL STANDARDS */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-white border-b border-[#E4E8EF]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="text-center max-w-xl mx-auto mb-14 sm:mb-16">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#002050]/70 block mb-2">
                Safety &amp; Compliance
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
                Engineered for High-Index Optics
              </h2>
              <p className="text-sm sm:text-base text-[#6B7A90] mt-3 leading-relaxed">
                Tested to preserve progressive, photochromic, and blue-cut nanocoatings over prolonged daily usage.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF]">
                <ShieldCheck className="w-6 h-6 text-emerald-600 mb-3" />
                <h3 className="text-base font-black text-[#002050] mb-1">
                  100% AR Safe
                </h3>
                <p className="text-xs text-[#5E6E82] leading-relaxed">
                  Guaranteed zero crazing, hazing, or coating peel on expensive multi-coat prescription lenses.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF]">
                <Droplets className="w-6 h-6 text-blue-600 mb-3" />
                <h3 className="text-base font-black text-[#002050] mb-1">
                  Deionized Water
                </h3>
                <p className="text-xs text-[#5E6E82] leading-relaxed">
                  Pharmaceutical-grade carrier water leaves zero mineral deposit rings or microscopic scratch lines.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF]">
                <Sparkles className="w-6 h-6 text-[#F26A21] mb-3" />
                <h3 className="text-base font-black text-[#002050] mb-1">
                  Anti-Static Barrier
                </h3>
                <p className="text-xs text-[#5E6E82] leading-relaxed">
                  Neutralizes electrostatic lens surface charge to keep airborne dust and lint from sticking for hours.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF]">
                <Store className="w-6 h-6 text-[#002050] mb-3" />
                <h3 className="text-base font-black text-[#002050] mb-1">
                  Optometrist Approved
                </h3>
                <p className="text-xs text-[#5E6E82] leading-relaxed">
                  Recommended and dispensed daily across verified optical dispensaries and clinics in India.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 6. FAQ ACCORDION (Clean & Direct) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-[#FBFDFE] border-b border-[#E4E8EF]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="text-center max-w-xl mx-auto mb-12">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#002050]/70 block mb-2">
                Support &amp; Answers
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
                Frequently Asked Questions
              </h2>
            </Reveal>

            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E4E8EF] shadow-2xs">
              <FaqAccordion items={faqs} />
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 7. CLOSING PORTAL (Refined & Quiet Luxury) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-24 bg-[#001738] text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFA372] block">
              Direct Supply &bull; Retail &amp; Wholesale
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
              Protect Your Vision with LENZGLOW™
            </h2>
            <p className="text-sm sm:text-base text-white/70 max-w-xl mx-auto leading-relaxed">
              Order individual bottles for personal care, or register your optical store account to unlock wholesale factory rates.
            </p>

            <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-sm transition-all"
              >
                <span>Buy Single Bottle (₹99)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/merchant/signup"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 transition-all"
              >
                <span>Register Optical Store</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
