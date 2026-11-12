import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  ShieldCheck,
  Eye,
  Award,
  Sparkles,
  CheckCircle2,
  Droplets,
  HeartHandshake,
  Users,
  Compass,
  GraduationCap,
  Glasses,
  Store,
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowRight,
  Stethoscope,
} from "lucide-react";

export const metadata = {
  title: "About Us — EYEOPSY | Care for Your Vision",
  description:
    "At EYEOPSY, we believe that good eye care begins with understanding individual vision needs and making quality products and reliable guidance accessible across India.",
  openGraph: {
    title: "About EYEOPSY — Care for Your Vision",
    description:
      "Optometrist-founded optical products company bringing together clinical knowledge, quality eyewear, and LENZGLOW lens-care essentials.",
    url: "https://eyeopsy.com/about",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function AboutPage() {
  const whyChoosePillars = [
    {
      icon: Glasses,
      title: "Style Meets Vision",
      desc: "Discover spectacles and sunglasses that bring together contemporary designs, personal expression, everyday comfort and vision requirements.",
    },
    {
      icon: ShieldCheck,
      title: "Quality Without Compromise",
      desc: "We prioritise product quality, authenticity, practical suitability and value, bringing together established brands and carefully selected emerging brands.",
    },
    {
      icon: Compass,
      title: "Choices That Make Sense",
      desc: "From prescription spectacles and presbyopic correction to lifestyle eyewear and sunglasses, we believe your choices should reflect your individual visual needs and preferences.",
    },
    {
      icon: GraduationCap,
      title: "Professional Understanding",
      desc: "Our foundation in optometry and optical practice informs our approach to vision solutions, product selection and customer guidance.",
    },
    {
      icon: Store,
      title: "A Transparent Shopping Experience",
      desc: "We value clear product information, honest communication and a convenient online shopping experience, helping customers make informed purchasing decisions.",
    },
    {
      icon: HeartHandshake,
      title: "Support Beyond Purchase",
      desc: "Our relationship with customers doesn’t end with a purchase. We believe in dependable after-sales service, responsive customer support and lasting relationships built on integrity.",
    },
  ];

  const lenzglowVariants = [
    {
      name: "PEARL",
      tag: "Everyday Edition",
      desc: "A practical lens-cleaning solution for everyday eyewear care.",
      color: "from-slate-100 to-slate-200 border-slate-300 text-slate-800",
      accent: "#44546C",
    },
    {
      name: "MAGIC BLUE",
      tag: "Everyday Edition",
      desc: "A convenient choice for your regular spectacle lens-care routine.",
      color: "from-blue-50 to-sky-100 border-sky-300 text-[#002050]",
      accent: "#003882",
    },
    {
      name: "LENZ PRO",
      tag: "Premium Offering",
      desc: "Our premium lens-care offering for customers who prefer a premium product experience.",
      color: "from-amber-50 to-orange-100 border-orange-300 text-[#002050]",
      accent: "#F26A21",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* ========================================================================= */}
        {/* 1. HERO SECTION: Brand Mission & Identity */}
        {/* ========================================================================= */}
        <section className="relative py-20 lg:py-28 overflow-hidden bg-gradient-to-b from-[#F8FAFD] via-[#F1F5FA] to-white border-b border-[#E4E8EF]">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] bg-gradient-to-tr from-[#002050]/5 via-[#F26A21]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#002050]/[0.05] border border-[#002050]/10 text-xs font-bold uppercase tracking-[0.22em] text-[#002050] mb-5 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#F26A21] animate-pulse" />
              <span>ABOUT EYEOPSY</span>
            </div>

            <p className="text-sm sm:text-base font-extrabold uppercase tracking-[0.25em] text-[#F26A21] mb-3">
              Care for Your Vision.
            </p>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#002050] tracking-tight leading-[1.14] max-w-4xl mx-auto">
              Good Eye Care Begins With Understanding Individual Vision Needs.
            </h1>

            <p className="text-base sm:text-lg lg:text-xl text-[#44546C] mt-6 leading-relaxed max-w-3xl mx-auto">
              At EYEOPSY, we believe that good eye care begins with understanding
              individual vision needs and making quality products and reliable
              guidance accessible.
            </p>

            <p className="text-sm sm:text-base text-[#5E6E82] mt-4 leading-relaxed max-w-2xl mx-auto">
              We are an eye-care and optical products company focused on primary
              eye care, spectacles, sunglasses, contact lenses and everyday
              eyewear-care essentials.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E4E8EF] text-xs font-bold text-[#002050] shadow-xs">
                <GraduationCap className="w-4 h-4 text-[#F26A21]" />
                <span>Optometric Foundation</span>
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E4E8EF] text-xs font-bold text-[#002050] shadow-xs">
                <Award className="w-4 h-4 text-[#002050]" />
                <span>25+ Years Collective Industry Experience</span>
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E4E8EF] text-xs font-bold text-[#002050] shadow-xs">
                <Store className="w-4 h-4 text-emerald-600" />
                <span>Tier 1, Tier 2 &amp; Tier 3 Cities Across India</span>
              </span>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. OUR STORY & PHILOSOPHY (Editorial Side-by-Side Double-Bezel) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-white border-b border-[#E4E8EF]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
              {/* OUR STORY */}
              <div className="p-1.5 rounded-[2rem] bg-slate-900/[0.03] border border-slate-900/[0.07] h-full flex flex-col">
                <div className="p-8 sm:p-10 rounded-[calc(2rem-0.375rem)] bg-[#F8FAFD] h-full flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[10px] font-bold uppercase tracking-wider text-blue-800">
                      <span>OUR STORY</span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
                      A Vision to Bridge the Gap.
                    </h2>

                    <div className="space-y-3.5 text-sm text-[#44546C] leading-relaxed">
                      <p>
                        EYEOPSY was envisioned by an optometrist who recognised a
                        gap between eye-care services, available products and
                        people’s awareness of their vision and eye health.
                      </p>
                      <p>
                        Through clinical exposure, practical experience and
                        community eye-care activities, the need for a more
                        connected and customer-focused approach became evident.
                      </p>
                      <p>
                        This inspired the idea of bringing quality optical
                        products, relevant guidance and convenient digital access
                        closer to individuals.
                      </p>
                      <p className="font-semibold text-[#002050]">
                        Today, EYEOPSY brings this vision to life through a
                        customer-focused approach to eye care, combining
                        professional understanding, quality products and
                        convenient online access.
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 pt-4 border-t border-[#E4E8EF] flex items-center gap-3 text-xs text-[#6B7A90]">
                    <Eye className="w-4 h-4 text-[#F26A21]" />
                    <span>Connecting Clinical Practice with Everyday Access</span>
                  </div>
                </div>
              </div>

              {/* OUR PHILOSOPHY */}
              <div className="p-1.5 rounded-[2rem] bg-slate-900/[0.03] border border-slate-900/[0.07] h-full flex flex-col">
                <div className="p-8 sm:p-10 rounded-[calc(2rem-0.375rem)] bg-[#F8FAFD] h-full flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-bold uppercase tracking-wider text-[#F26A21]">
                      <span>OUR PHILOSOPHY</span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
                      A Better Approach to Eye Care.
                    </h2>

                    <div className="space-y-3.5 text-sm text-[#44546C] leading-relaxed">
                      <p>
                        We believe choosing eyewear and eye-care products should
                        be about more than price or appearance.
                      </p>
                      <p>
                        It should be about finding the right balance of quality,
                        comfort, style and individual needs.
                      </p>
                      <p className="text-base font-bold text-[#002050] pt-2">
                        We value informed choices, genuine products, responsible
                        guidance and relationships built on trust.
                      </p>
                      <p>
                        Through our digital platform, we make quality eye-care
                        products and vision solutions accessible to individuals
                        across India, with a particular focus on Tier 1, Tier 2
                        and Tier 3 cities.
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 pt-4 border-t border-[#E4E8EF] flex items-center gap-3 text-xs text-[#6B7A90]">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Informed Choices • Genuine Products • Lasting Trust</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 3. WHY CHOOSE EYEOPSY? (6 Bento Pillars) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-[#F8FAFD] border-b border-[#E4E8EF]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21] block mb-2">
                WHY CHOOSE EYEOPSY?
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
                Quality You Can See. Confidence You Can Trust.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {whyChoosePillars.map((item, idx) => {
                const IconComponent = item.icon;
                return (
                  <div
                    key={idx}
                    className="p-1 rounded-2xl bg-white border border-[#E4E8EF] hover:border-[#F26A21]/30 transition-all duration-300 shadow-xs hover:shadow-md"
                  >
                    <div className="p-6 sm:p-7 h-full flex flex-col justify-between">
                      <div>
                        <div className="w-11 h-11 rounded-xl bg-[#F8FAFD] border border-[#E4E8EF] flex items-center justify-center text-[#002050] mb-4">
                          <IconComponent className="w-5 h-5 text-[#002050]" />
                        </div>
                        <h3 className="text-lg font-black text-[#002050] tracking-tight mb-2">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5E6E82] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. THE EXPERTISE BEHIND EYEOPSY (Clinical & Practical Foundation) */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-white border-b border-[#E4E8EF]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-14">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#002050] block mb-2">
                THE EXPERTISE BEHIND EYEOPSY
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
                Professional Understanding. Practical Experience.
              </h2>
              <p className="text-sm sm:text-base text-[#44546C] mt-4 leading-relaxed">
                Founded by an optometrist, EYEOPSY is built on clinical exposure,
                practical optical experience and a genuine interest in improving
                everyday eye-care experiences.
              </p>
            </div>

            {/* Experience Breakdown Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Clinical Exposure Box */}
              <div className="p-7 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF] space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#002050]">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#002050]">
                      Clinical Exposure
                    </h3>
                    <span className="text-xs text-[#6B7A90]">
                      Speciality Cases &amp; Patient Care
                    </span>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-[#44546C]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-0.5 shrink-0" />
                    <span>
                      Exposure to <strong>several thousand clinical and speciality eye-care patients</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-0.5 shrink-0" />
                    <span>
                      Exposure to <strong>several hundred paediatric refractions</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-0.5 shrink-0" />
                    <span>
                      Deep exposure across <strong>retina, cornea, glaucoma, squint</strong>, and visual pathway-related cases.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-0.5 shrink-0" />
                    <span>
                      Hands-on practice in <strong>soft and RGP contact lens dispensing</strong>, vision stimulation therapy, and low-vision aids.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Practical & Academic Foundation Box */}
              <div className="p-7 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF] space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#F26A21]">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#002050]">
                      Industry &amp; Academic Heritage
                    </h3>
                    <span className="text-xs text-[#6B7A90]">
                      Optical Craftsmanship &amp; Research
                    </span>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-[#44546C]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>
                      <strong>Over 25 years of collective optical industry experience</strong> within the team.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>
                      <strong>More than 5 years of practical experience</strong> in spectacle dispensing, edging and grinding.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>
                      Presented at the prestigious <strong>Vision 2020 Conference 2025</strong> in the <em>Community Ophthalmology &amp; Eye Care Delivery</em> track during optometry education.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>
                      Primary and community optometry, occupational eye care, and dedicated public vision health advocacy.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 5. ABOUT LENZGLOW & OUR PRODUCT RANGE */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-[#001738] text-white relative overflow-hidden">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#F26A21]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-10 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Header */}
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#F26A21] block mb-2">
                ABOUT LENZGLOW
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                LENZGLOW
              </h2>
              <p className="text-lg sm:text-xl font-bold text-slate-200 mt-1 italic">
                Make Every Lens Glow.
              </p>
              <p className="text-sm sm:text-base text-slate-300 mt-5 leading-relaxed">
                At LENZGLOW, we believe that clear vision deserves proper care.
                Every lens needs attention to stay clean, clear and ready for
                everyday use.
              </p>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
                LENZGLOW is a dedicated lens-care solutions brand under EYEOPSY,
                created to make everyday lens maintenance simple, convenient and
                accessible. We focus on practical lens-care essentials designed
                around the needs of spectacle and eyewear users.
              </p>
            </div>

            {/* Why Choose LENZGLOW 5 Pillars */}
            <div className="mb-14">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFA372] text-center mb-6">
                Why Choose LENZGLOW?
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {[
                  {
                    title: "Made for Everyday Care",
                    desc: "Practical lens-care solutions designed to fit into your daily routine.",
                  },
                  {
                    title: "Simple to Use",
                    desc: "Easy-to-use products that make lens maintenance convenient.",
                  },
                  {
                    title: "Quality-Focused",
                    desc: "We prioritise thoughtful product selection and quality-focused standards.",
                  },
                  {
                    title: "Care for Your Lenses",
                    desc: "Solutions designed with everyday eyewear maintenance in mind.",
                  },
                  {
                    title: "Customer-Focused",
                    desc: "We value clear information, reliable support and a positive customer experience.",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between"
                  >
                    <span className="text-xs font-bold text-white block mb-1">
                      {item.title}
                    </span>
                    <span className="text-[11px] text-slate-300 leading-snug">
                      {item.desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Product Range Cards */}
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-10 mb-12">
              <div className="text-center max-w-2xl mx-auto mb-8">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block mb-1">
                  OUR PRODUCT RANGE
                </span>
                <h4 className="text-2xl font-black text-white">
                  Everyday Lens-Care Essentials.
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-2">
                  Our current offering, <strong>LENZGLOW Spectacle Lens Cleaner</strong>,
                  is available in three distinctive variants:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {lenzglowVariants.map((v, i) => (
                  <div
                    key={i}
                    className="p-5 rounded-2xl bg-white/10 border border-white/15 flex flex-col justify-between hover:bg-white/15 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-lg font-black text-white tracking-wide">
                          {v.name}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white uppercase tracking-wider">
                          {v.tag}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">
                        {v.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FFA372]" />
                  <span>
                    <strong>Available Sizes:</strong> 50 ml and 100 ml bottles.
                  </span>
                </div>
                <div className="text-slate-400 text-[11px]">
                  Future additions: lens wipes, eyewear accessories &amp; contact lens-care products.
                </div>
              </div>
            </div>

            {/* Our Commitment */}
            <div className="text-center max-w-2xl mx-auto">
              <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFA372] mb-2">
                OUR COMMITMENT
              </h4>
              <p className="text-2xl font-black text-white mb-3">
                Clear vision everytime.
              </p>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                At LENZGLOW, our relationship with customers doesn&apos;t end with
                a purchase. We believe in providing useful products, clear
                instructions and dependable customer support. Whether you are
                caring for your everyday spectacles or maintaining your favourite
                pair of eyewear, we want to make the experience simple and
                convenient.
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 6. LOOKING AHEAD & COMMUNITY CARE */}
        {/* ========================================================================= */}
        <section className="py-20 lg:py-28 bg-[#F8FAFD] border-b border-[#E4E8EF]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21] block mb-2">
              LOOKING AHEAD
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
              A Connected Future for Everyday Eye Care.
            </h2>
            <div className="space-y-4 text-sm sm:text-base text-[#44546C] mt-6 leading-relaxed max-w-2xl mx-auto">
              <p>
                We aim to make quality eye-care products, vision solutions and
                relevant guidance more accessible to customers across India.
              </p>
              <p>
                Beyond our core business, we also aspire to contribute towards
                community eye-health awareness through future collaborations with
                NGOs and organisations dedicated to eye care.
              </p>
              <p className="text-base sm:text-lg font-black text-[#002050] pt-2">
                Our purpose remains simple: to make eye care more accessible,
                informed and customer focused.
              </p>
            </div>

            <div className="mt-10 pt-8 border-t border-[#E4E8EF] flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#002050] hover:bg-[#003882] text-white text-xs font-bold tracking-wide transition-all shadow-xs"
              >
                <span>Explore Products</span>
                <ArrowRight className="w-4 h-4 text-white" />
              </Link>
              <Link
                href="/checkout?mode=single"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-slate-50 border border-[#E4E8EF] text-[#002050] text-xs font-bold tracking-wide transition-all"
              >
                <span>Single Buy (1+)</span>
              </Link>
              <Link
                href="/checkout?mode=bulk"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold tracking-wide transition-all shadow-xs"
              >
                <span>Bulk Purchase (50+)</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 7. OFFICIAL CONTACT & SUPPORT CHANNELS */}
        {/* ========================================================================= */}
        <section className="py-16 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="p-8 sm:p-10 rounded-3xl bg-[#F8FAFD] border border-[#E4E8EF]">
              <div className="text-center max-w-2xl mx-auto mb-8">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6B7A90] block mb-1">
                  OFFICIAL COMMUNICATION CHANNELS
                </span>
                <h3 className="text-2xl font-black text-[#002050]">
                  Get in Touch with EYEOPSY
                </h3>
                <p className="text-xs text-[#5E6E82] mt-1">
                  We are here to assist with products, optical advice, and orders.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs text-[#44546C]">
                {/* Channel 1 */}
                <div className="p-4 rounded-2xl bg-white border border-[#E4E8EF] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-[#F26A21]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-[#002050] block">
                    Eyeopsy Support
                  </span>
                  <a
                    href="mailto:eyeopsysupport@gmail.com"
                    className="text-[#F26A21] font-bold hover:underline block break-all"
                  >
                    eyeopsysupport@gmail.com
                  </a>
                  <span className="text-[11px] text-[#6B7A90] block">
                    Primary Customer Care
                  </span>
                </div>

                {/* Channel 2 */}
                <div className="p-4 rounded-2xl bg-white border border-[#E4E8EF] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#002050]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-[#002050] block">
                    LENZGLOW Support
                  </span>
                  <a
                    href="mailto:lenzglowteam@gmail.com"
                    className="text-[#002050] font-bold hover:underline block break-all"
                  >
                    lenzglowteam@gmail.com
                  </a>
                  <span className="text-[11px] text-[#6B7A90] block">
                    Lens-Care Queries
                  </span>
                </div>

                {/* Channel 3 */}
                <div className="p-4 rounded-2xl bg-white border border-[#E4E8EF] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <Phone className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-[#002050] block">
                    Helpline &amp; WhatsApp
                  </span>
                  <a
                    href="tel:+919909934786"
                    className="text-[#002050] font-bold hover:underline block"
                  >
                    +91 99099 34786
                  </a>
                  <span className="text-[11px] text-[#6B7A90] block">
                    Mon – Sat, 8:30 AM – 8:30 PM IST
                  </span>
                </div>

                {/* Channel 4 */}
                <div className="p-4 rounded-2xl bg-white border border-[#E4E8EF] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#002050]">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-[#002050] block">
                    Registered Address
                  </span>
                  <p className="text-[11px] text-[#5E6E82] leading-snug">
                    113P/114, Shiv Society, Mandvi, Surat, Gujarat – 394160, India.
                  </p>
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
