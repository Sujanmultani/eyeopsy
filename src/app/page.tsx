import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroParallaxImage } from "@/components/home/HeroParallaxImage";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { Reveal, MaskedReveal } from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { PrecisionCard, Tilt3D } from "@/components/motion/HoverLift";
import { InteractiveStage3D } from "@/components/motion/InteractiveStage3D";
import {
  ArrowRight,
  CheckCircle2,
  Store,
  ShoppingBag,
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
      a: "Retailers provide PAN and Udyam / MSME registration details along with optical practice contact information. GSTIN and Shop License are completely optional.",
    },
    {
      q: "How are wholesale orders packed and dispatched?",
      a: "Every batch is securely packaged at our central fulfillment facilities to prevent transport leaks and dispatched with comprehensive digital consignment tracking until final store delivery.",
    },
  ];

  const products = [
    {
      size: "50 ml",
      name: "PEARL & MAGIC BLUE — Pocket Spray",
      tagline: "Everyday Edition for daily eyewear carry",
      mrp: "₹99",
      sprays: "350+ Sprays",
      desc: "Designed for pockets, spectacle cases, and daily commutes. Precision micro-atomizer delivers a fine mist without frame pooling.",
      sku: "LZG-PEARL-50ML",
      featured: false,
    },
    {
      size: "100 ml",
      name: "PEARL & MAGIC BLUE — Retail Bottle",
      tagline: "Our flagship everyday dispensing volume",
      mrp: "₹149",
      sprays: "700+ Sprays",
      desc: "Standard capacity for daily spectacle wearers and retail display counters. Consistent streak-free optical clarity.",
      sku: "LZG-PEARL-100ML",
      featured: true,
    },
    {
      size: "100 ml",
      name: "LENZ PRO — Premium Dispenser",
      tagline: "Advanced hydrophobic & oleophobic care",
      mrp: "₹179",
      sprays: "750+ Sprays",
      desc: "Formulated for high-index progressive lenses and multi-layer AR coatings in optical dispensaries and labs.",
      sku: "LZG-PRO-100ML",
      featured: false,
    },
  ];

  const clinicalStandards = [
    {
      title: "100% AR Coating Safe",
      body: "Zero crazing, hazing, or coating peel across multi-layer anti-reflective, photochromic, and blue-light prescription lenses.",
    },
    {
      title: "Deionized Carrier Base",
      body: "Pharmaceutical-grade deionized water removes smudges cleanly without leaving mineral rings or residue streaks.",
    },
    {
      title: "Anti-Static Dust Shield",
      body: "Reduces surface static charge on lenses after wiping so airborne dust and lint settle slower during daily wear.",
    },
    {
      title: "Optometrist Formulated",
      body: "Developed with practical dispensing experience for spectacle wearers, retail optical counters, and clinics across India.",
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-white text-[#44546C] font-sans antialiased selection:bg-[#F26A21]/20 selection:text-[#002050]">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden w-full bg-[#eef5fc] py-8 sm:py-14 lg:py-0 lg:min-h-[650px] flex items-center">
          <HeroParallaxImage />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 lg:py-24">
            {/* Sharp framed product banner for mobile/tablet so image is never hidden under fog */}
            <div className="lg:hidden mb-6 rounded-2xl overflow-hidden bg-[#ddeaf8] aspect-[16/9] sm:aspect-[2/1] relative">
              <Image
                src="/images/lenzglow-hero-bg.jpg"
                alt="LENZ GLOW Spectacle Lens Cleaner Studio Photoshoot"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[76%_center]"
              />
            </div>

            <div className="max-w-xl lg:max-w-[560px] space-y-4 sm:space-y-6">
              <MaskedReveal>
                <h1 className="text-[32px] sm:text-5xl lg:text-[60px] font-black tracking-[-0.03em] leading-[1.08] lg:leading-[1.03] text-[#002050]">
                  Your Lenses Deserve{" "}
                  <span className="text-[#F26A21]">Clearer Care.</span>
                </h1>
              </MaskedReveal>

              <Reveal delay={0.12} yOffset={14}>
                <p className="text-[15px] sm:text-lg text-[#44546C] leading-relaxed max-w-lg">
                  Clinical lens cleaning formulations engineered for multi-layer anti-reflective coatings, available for single retail bottles and wholesale optical dispensaries across India.
                </p>
              </Reveal>

              <Reveal delay={0.2} yOffset={14}>
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link
                    href="/checkout?mode=single&sku=LZG-PEARL-50ML"
                    className="luxury-btn inline-flex items-center justify-between sm:justify-center gap-3 pl-6 pr-2.5 py-2.5 rounded-full bg-[#002050] hover:bg-[#003882] text-white font-bold text-sm group"
                  >
                    <span className="inline-flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Buy Single Bottle (₹99)</span>
                    </span>
                    <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowRight className="w-3.5 h-3.5 text-white" />
                    </span>
                  </Link>

                  <Link
                    href="/checkout?mode=bulk&sku=LZG-PEARL-100ML"
                    className="luxury-btn luxury-btn-orange inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-sm"
                  >
                    <Store className="w-4 h-4 text-white shrink-0" />
                    <span>Bulk Dispensary Order (50+)</span>
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={0.28} yOffset={10}>
                <div className="text-sm text-[#44546C] flex items-center gap-2 pt-1">
                  <span>Optical dispensary or clinic?</span>
                  <Link
                    href="/login"
                    className="font-bold text-[#002050] hover:text-[#F26A21] underline transition-colors"
                  >
                    Merchant Portal Sign-In &rarr;
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 2. AVAILABLE FORMULATIONS (Mobile Horizontal Snap + Desktop 3D Cards) */}
        <section className="py-12 sm:py-20 lg:py-28 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
              <div className="max-w-xl">
                <MaskedReveal>
                  <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em] leading-tight">
                    LENZGLOW™ Formulations
                  </h2>
                </MaskedReveal>
                <p className="text-sm sm:text-base text-[#44546C] mt-2 sm:mt-3 leading-relaxed">
                  Deionized water and gentle micellar agents with zero alcohol and zero ammonia, built to keep spectacle coatings intact.
                </p>
              </div>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#002050] hover:text-[#F26A21] transition-colors shrink-0 group"
              >
                <span>Compare all 6 variants &amp; sizes</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Reveal>

            <Stagger className="flex md:grid md:grid-cols-3 gap-4 lg:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0 no-scrollbar">
              {products.map((p) => (
                <StaggerItem key={p.sku} className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none h-full">
                  <Tilt3D
                    maxTilt={3}
                    className={`p-6 sm:p-7 lg:p-8 rounded-2xl sm:rounded-3xl flex flex-col justify-between ${
                      p.featured
                        ? "bg-[#002050] text-white"
                        : "bg-white text-[#44546C]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-5 tabular-nums text-xs font-bold">
                        <span
                          className={`px-3 py-1 rounded-full ${
                            p.featured
                              ? "bg-[#F26A21] text-white"
                              : "bg-[#F5F8FC] text-[#002050]"
                          }`}
                        >
                          {p.size} &bull; {p.sprays}
                        </span>
                        <span className={p.featured ? "text-slate-300" : "text-[#6B7A90]"}>
                          {p.sku}
                        </span>
                      </div>

                      <h3
                        className={`text-xl font-black tracking-tight ${
                          p.featured ? "text-white" : "text-[#002050]"
                        }`}
                      >
                        {p.name}
                      </h3>
                      <p
                        className={`text-xs font-semibold mt-1.5 ${
                          p.featured ? "text-[#FFA372]" : "text-[#F26A21]"
                        }`}
                      >
                        {p.tagline}
                      </p>

                      <div
                        className={`mt-6 mb-4 text-4xl font-black tabular-nums tracking-tight ${
                          p.featured ? "text-white" : "text-[#002050]"
                        }`}
                      >
                        {p.mrp}
                        <span
                          className={`text-xs font-normal ml-1.5 ${
                            p.featured ? "text-slate-300" : "text-[#6B7A90]"
                          }`}
                        >
                          MRP / bottle
                        </span>
                      </div>

                      <p
                        className={`text-sm leading-relaxed ${
                          p.featured ? "text-slate-200" : "text-[#44546C]"
                        }`}
                      >
                        {p.desc}
                      </p>
                    </div>

                    <div className="mt-8 pt-6 grid grid-cols-2 gap-2.5">
                      <Link
                        href={`/checkout?sku=${p.sku}&mode=single`}
                        className={`luxury-btn inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full text-xs font-bold ${
                          p.featured
                            ? "bg-white text-[#002050] hover:bg-[#F5F8FC]"
                            : "bg-[#F5F8FC] text-[#002050] hover:bg-[#E4E8EF]"
                        }`}
                      >
                        <span>Single ({p.mrp})</span>
                      </Link>

                      <Link
                        href={`/checkout?sku=${p.sku}&mode=bulk`}
                        className="luxury-btn luxury-btn-orange inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold"
                      >
                        <span>Bulk (50+)</span>
                      </Link>
                    </div>
                  </Tilt3D>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* 3. TWO WAYS TO ORDER (Architectural Precision Cards) */}
        <section className="py-12 sm:py-20 lg:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <Reveal className="lg:col-span-4 space-y-3 sm:space-y-4">
                <MaskedReveal>
                  <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em] leading-tight">
                    Two Ways to Order from EYEOPSY
                  </h2>
                </MaskedReveal>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  Direct consumer bottles ship with zero paperwork. Licensed optical dispensaries get wholesale tier rates and 18% GST tax invoices.
                </p>
                <div className="pt-1 sm:pt-2">
                  <Link
                    href="/orders"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#002050] hover:text-[#F26A21] transition-colors group"
                  >
                    <span>Already placed an order? Track here</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </Reveal>

              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-stretch">
                <PrecisionCard className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#F5F8FC] flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#2C4868] block mb-2">
                      Retail &bull; 1+ Bottles
                    </span>
                    <h3 className="text-2xl font-black text-[#002050] tracking-tight mb-3">
                      Single Bottle Buyer
                    </h3>
                    <p className="text-sm text-[#44546C] leading-relaxed mb-6">
                      For everyday spectacle wearers ordering personal bottles or trying a new edition.
                    </p>

                    <ul className="space-y-3 text-sm text-[#002050] font-medium">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] shrink-0 mt-0.5" />
                        <span>No business documents or GST required</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] shrink-0 mt-0.5" />
                        <span>Order PEARL, MAGIC BLUE, or LENZ PRO in 50 ml or 100 ml</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] shrink-0 mt-0.5" />
                        <span>Express nationwide delivery with online payment (UPI / Cards)</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-8 space-y-3">
                    <Link
                      href="/checkout?mode=single"
                      className="luxury-btn w-full inline-flex items-center justify-between px-5 py-3 rounded-full bg-[#002050] hover:bg-[#003882] text-white font-bold text-sm group"
                    >
                      <span>Buy Single Bottle Online</span>
                      <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowRight className="w-3.5 h-3.5 text-white" />
                      </span>
                    </Link>
                    <div className="flex items-center justify-between text-xs font-bold px-1">
                      <Link href="/products" className="text-[#44546C] hover:text-[#002050]">
                        Browse Catalog &rarr;
                      </Link>
                      <Link href="/register" className="text-[#002050] hover:text-[#F26A21]">
                        Create Retail Account &rarr;
                      </Link>
                    </div>
                  </div>
                </PrecisionCard>

                <PrecisionCard className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#001738] text-white flex flex-col justify-between optical-sheen">
                  <div>
                    <span className="text-xs font-bold text-[#FFA372] block mb-2">
                      B2B Wholesale &bull; 50+ MOQ
                    </span>
                    <h3 className="text-2xl font-black text-white tracking-tight mb-3">
                      Optical Dispensary Store
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed mb-6">
                      For optical retail showrooms, eye care clinics, and practicing optometrists.
                    </p>

                    <ul className="space-y-3 text-sm text-slate-100 font-medium">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#F26A21] shrink-0 mt-0.5" />
                        <span>Tiered wholesale pricing across 50+, 100+, and 250+ batches</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#F26A21] shrink-0 mt-0.5" />
                        <span>Automated 18% GST tax invoice for input tax credit</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#F26A21] shrink-0 mt-0.5" />
                        <span>Fast onboarding with PAN and Udyam / MSME certificate only</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-8 space-y-3">
                    <Link
                      href="/checkout?mode=bulk"
                      className="luxury-btn luxury-btn-orange w-full inline-flex items-center justify-between px-5 py-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-sm group"
                    >
                      <span>Bulk Purchase Online (50+)</span>
                      <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowRight className="w-3.5 h-3.5 text-white" />
                      </span>
                    </Link>
                    <div className="flex items-center justify-between text-xs font-bold px-1">
                      <Link href="/merchant/signup" className="text-[#FFA372] hover:underline">
                        Register Optical Store &rarr;
                      </Link>
                      <Link href="/login" className="text-slate-300 hover:text-white">
                        Merchant Login &rarr;
                      </Link>
                    </div>
                  </div>
                </PrecisionCard>
              </div>
            </div>
          </div>
        </section>

        {/* 4. MACHINED 3D STUDIO BOTTLE STAGE + USAGE PROTOCOL */}
        <section className="py-12 sm:py-20 lg:py-28 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5">
                <InteractiveStage3D
                  src="/images/lenzglow-hero-pedestal.jpg"
                  alt="LENZGLOW optical lens cleaning spray bottle"
                  badge="LENZGLOW™"
                  caption="Micro-atomizer mist engineered for delicate anti-reflective coatings."
                />
              </div>

              <div className="lg:col-span-7 space-y-6 sm:space-y-8">
                <Reveal className="max-w-xl">
                  <MaskedReveal>
                    <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em]">
                      Spray. Wipe. See Clearly.
                    </h2>
                  </MaskedReveal>
                  <p className="text-sm sm:text-base text-[#44546C] mt-2 sm:mt-3 leading-relaxed">
                    A quick three-part routine keeps multi-layer coatings clean without scratching or pooling moisture in frame hinges.
                  </p>
                </Reveal>

                <Stagger className="space-y-3 sm:space-y-4">
                  <StaggerItem>
                    <PrecisionCard className="p-5 sm:p-6 rounded-2xl bg-white">
                      <h3 className="text-base sm:text-lg font-black text-[#002050] mb-1">
                        1. Apply a light mist from 4 to 6 inches
                      </h3>
                      <p className="text-sm text-[#44546C] leading-relaxed">
                        One spray on each lens surface wets facial oils and dust evenly without soaking nose pads or metal hinges.
                      </p>
                    </PrecisionCard>
                  </StaggerItem>

                  <StaggerItem>
                    <PrecisionCard className="p-5 sm:p-6 rounded-2xl bg-white">
                      <h3 className="text-base sm:text-lg font-black text-[#002050] mb-1">
                        2. Wipe gently with clean optical microfiber
                      </h3>
                      <p className="text-sm text-[#44546C] leading-relaxed">
                        Smooth circular strokes lift smudges without dragging grit across anti-reflective layers; avoid paper tissues or clothing.
                      </p>
                    </PrecisionCard>
                  </StaggerItem>

                  <StaggerItem>
                    <PrecisionCard className="p-5 sm:p-6 rounded-2xl bg-white">
                      <h3 className="text-base sm:text-lg font-black text-[#002050] mb-1">
                        3. Dry clear with an anti-static finish
                      </h3>
                      <p className="text-sm text-[#44546C] leading-relaxed">
                        Leaves zero rainbow glare streaks while slowing airborne dust attraction through the workday.
                      </p>
                    </PrecisionCard>
                  </StaggerItem>
                </Stagger>
              </div>
            </div>
          </div>
        </section>

        {/* 5. CLINICAL STANDARDS (Steady Precision Cards) */}
        <section className="py-12 sm:py-20 lg:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl mb-8 sm:mb-12">
              <MaskedReveal>
                <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em]">
                  Engineered for High-Index Optics
                </h2>
              </MaskedReveal>
              <p className="text-sm sm:text-base text-[#44546C] mt-2 sm:mt-3 leading-relaxed">
                Tested to preserve progressive, photochromic, and blue-cut nanocoatings across prolonged daily usage.
              </p>
            </Reveal>

            <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
              {clinicalStandards.map((item) => (
                <StaggerItem key={item.title} className="h-full">
                  <PrecisionCard className="p-5 sm:p-7 lg:p-8 rounded-2xl sm:rounded-3xl bg-[#F5F8FC] h-full">
                    <h3 className="text-lg sm:text-xl font-black text-[#002050] mb-1.5 sm:mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#44546C] leading-relaxed max-w-prose">
                      {item.body}
                    </p>
                  </PrecisionCard>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* 6. FAQ (Split 12-Col Layout) */}
        <section className="py-12 sm:py-20 lg:py-28 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <Reveal className="lg:col-span-4 space-y-2 sm:space-y-3">
                <MaskedReveal>
                  <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em]">
                    Frequently Asked Questions
                  </h2>
                </MaskedReveal>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  Answers on lens coating compatibility, wholesale merchant eligibility, and nationwide dispatch.
                </p>
              </Reveal>

              <Reveal delay={0.08} className="lg:col-span-8 p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-white">
                <FaqAccordion items={faqs} />
              </Reveal>
            </div>
          </div>
        </section>

        {/* 7. CLOSING CALL TO ACTION */}
        <section className="py-14 sm:py-20 lg:py-24 bg-[#001738] text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
            <Reveal className="space-y-2.5 sm:space-y-3 max-w-2xl">
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-[-0.025em]">
                Protect Your Vision with LENZGLOW™
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Order individual bottles for everyday eyewear care, or register your optical store to access direct wholesale pricing and GST invoicing.
              </p>
            </Reveal>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 shrink-0">
              <Link
                href="/products"
                className="luxury-btn luxury-btn-orange inline-flex items-center justify-between sm:justify-center gap-3 pl-6 pr-2.5 py-3 sm:py-2.5 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-sm group"
              >
                <span>Buy Single Bottle (₹99)</span>
                <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowRight className="w-3.5 h-3.5 text-white" />
                </span>
              </Link>
              <Link
                href="/merchant/signup"
                className="luxury-btn inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-sm"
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
