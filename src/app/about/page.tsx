import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Reveal, MaskedReveal } from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { PrecisionCard, Tilt3D } from "@/components/motion/HoverLift";
import { InteractiveStage3D } from "@/components/motion/InteractiveStage3D";
import { CheckCircle2, ArrowRight } from "lucide-react";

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
      title: "Style Meets Vision",
      desc: "Discover spectacles and sunglasses that bring together contemporary designs, personal expression, everyday comfort and vision requirements.",
    },
    {
      title: "Quality Without Compromise",
      desc: "We prioritise product quality, authenticity, practical suitability and value, bringing together established brands and carefully selected emerging brands.",
    },
    {
      title: "Choices That Make Sense",
      desc: "From prescription spectacles and presbyopic correction to lifestyle eyewear and sunglasses, we believe your choices should reflect your individual visual needs and preferences.",
    },
    {
      title: "Professional Understanding",
      desc: "Our foundation in optometry and optical practice informs our approach to vision solutions, product selection and customer guidance.",
    },
    {
      title: "A Transparent Shopping Experience",
      desc: "We value clear product information, honest communication and a convenient online shopping experience, helping customers make informed purchasing decisions.",
    },
    {
      title: "Support Beyond Purchase",
      desc: "Our relationship with customers doesn’t end with a purchase. We believe in dependable after-sales service, responsive customer support and lasting relationships built on integrity.",
    },
  ];

  const lenzglowVariants = [
    {
      name: "PEARL",
      tag: "Everyday Edition",
      desc: "A practical lens-cleaning solution for everyday eyewear care.",
      featured: false,
    },
    {
      name: "MAGIC BLUE",
      tag: "Everyday Edition",
      desc: "A convenient choice for your regular spectacle lens-care routine.",
      featured: false,
    },
    {
      name: "LENZ PRO",
      tag: "Premium Offering",
      desc: "Our premium lens-care offering for customers who prefer a premium product experience.",
      featured: true,
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-white text-[#44546C]">
      <Navbar />

      <main id="main-content" className="flex-1">
        {/* 1. HERO: Editorial Split with Machined 3D Studio Stage */}
        <section className="py-10 sm:py-16 lg:py-28 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-4 sm:space-y-6">
                <Reveal>
                  <p className="text-xs sm:text-sm font-bold text-[#F26A21]">
                    EYEOPSY, Care for Your Vision
                  </p>
                </Reveal>

                <MaskedReveal delay={0.05}>
                  <h1 className="text-[30px] sm:text-5xl lg:text-[54px] font-black text-[#002050] tracking-[-0.03em] leading-[1.08] lg:leading-[1.06]">
                    Good Eye Care Begins With Understanding Vision Needs.
                  </h1>
                </MaskedReveal>

                <Reveal delay={0.14}>
                  <p className="text-[15px] sm:text-lg text-[#44546C] leading-relaxed max-w-2xl">
                    At EYEOPSY, we believe that good eye care begins with understanding individual vision needs and making quality products and reliable guidance accessible.
                  </p>
                </Reveal>

                <Reveal delay={0.2}>
                  <p className="text-sm sm:text-base text-[#44546C] leading-relaxed max-w-2xl">
                    We are an eye-care and optical products company focused on primary eye care, spectacles, sunglasses, contact lenses and everyday eyewear-care essentials, built on optometric understanding and over 25 years of collective optical industry experience across Tier 1, Tier 2 and Tier 3 cities in India.
                  </p>
                </Reveal>

                <Stagger className="pt-2 flex sm:grid sm:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 sm:pb-0 no-scrollbar text-xs sm:text-sm font-bold text-[#002050]">
                  <StaggerItem className="w-[70vw] max-w-[230px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                    <PrecisionCard className="p-3.5 sm:p-4 rounded-2xl bg-white h-full">
                      Optometric Foundation
                    </PrecisionCard>
                  </StaggerItem>
                  <StaggerItem className="w-[70vw] max-w-[230px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                    <PrecisionCard className="p-3.5 sm:p-4 rounded-2xl bg-white h-full">
                      25+ Years Industry Experience
                    </PrecisionCard>
                  </StaggerItem>
                  <StaggerItem className="w-[70vw] max-w-[230px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                    <PrecisionCard className="p-3.5 sm:p-4 rounded-2xl bg-white h-full">
                      Tier 1, 2 &amp; 3 Access Across India
                    </PrecisionCard>
                  </StaggerItem>
                </Stagger>
              </div>

              <div className="lg:col-span-5">
                <InteractiveStage3D
                  src="/images/lenzglow-hero-bg-composite.jpg"
                  alt="EYEOPSY LENZGLOW optical care presentation"
                  badge="EYEOPSY"
                  caption="Optometry-led optical care across India."
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. OUR STORY & PHILOSOPHY */}
        <section className="py-12 sm:py-20 lg:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10 lg:gap-14">
            <PrecisionCard className="p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-[#F5F8FC] flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <h2 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
                  Our Story: A Vision to Bridge the Gap
                </h2>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  EYEOPSY was envisioned by an optometrist who recognised a gap between eye-care services, available products and people’s awareness of their vision and eye health.
                </p>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  Through clinical exposure, practical experience and community eye-care activities, the need for a more connected and customer-focused approach became evident.
                </p>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  This inspired the idea of bringing quality optical products, relevant guidance and convenient digital access closer to individuals.
                </p>
                <p className="text-sm sm:text-base font-bold text-[#002050] leading-relaxed">
                  Today, EYEOPSY brings this vision to life through a customer-focused approach to eye care, combining professional understanding, quality products and convenient online access.
                </p>
              </div>
              <p className="text-xs font-bold text-[#6B7A90]">
                Connecting Clinical Practice with Everyday Access
              </p>
            </PrecisionCard>

            <PrecisionCard className="p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-[#F5F8FC] flex flex-col justify-between space-y-5 sm:space-y-6">
              <div className="space-y-4">
                <h2 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
                  Our Philosophy: A Better Approach to Eye Care
                </h2>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  We believe choosing eyewear and eye-care products should be about more than price or appearance.
                </p>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  It should be about finding the right balance of quality, comfort, style and individual needs.
                </p>
                <p className="text-base font-bold text-[#002050] leading-relaxed">
                  We value informed choices, genuine products, responsible guidance and relationships built on trust.
                </p>
                <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                  Through our digital platform, we make quality eye-care products and vision solutions accessible to individuals across India, with a particular focus on Tier 1, Tier 2 and Tier 3 cities.
                </p>
              </div>
              <p className="text-xs font-bold text-[#1E8E5A]">
                Informed Choices &bull; Genuine Products &bull; Lasting Trust
              </p>
            </PrecisionCard>
          </div>
        </section>

        {/* 3. WHY CHOOSE EYEOPSY (Steady Architectural Cards) */}
        <section className="py-12 sm:py-20 lg:py-28 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl mb-8 sm:mb-12">
              <MaskedReveal>
                <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em]">
                  Quality You Can See. Confidence You Can Trust.
                </h2>
              </MaskedReveal>
              <p className="text-sm sm:text-base text-[#44546C] mt-2 sm:mt-3">
                Six principles guiding every product we dispense and every customer interaction.
              </p>
            </Reveal>

            <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
              {whyChoosePillars.map((item) => (
                <StaggerItem key={item.title} className="h-full">
                  <PrecisionCard className="p-5 sm:p-7 lg:p-8 rounded-2xl sm:rounded-3xl bg-white h-full">
                    <h3 className="text-lg sm:text-xl font-black text-[#002050] tracking-tight mb-1.5 sm:mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#44546C] leading-relaxed max-w-prose">
                      {item.desc}
                    </p>
                  </PrecisionCard>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* 4. THE EXPERTISE BEHIND EYEOPSY */}
        <section className="py-12 sm:py-20 lg:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal className="max-w-3xl mb-8 sm:mb-12">
              <MaskedReveal>
                <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em]">
                  Professional Understanding. Practical Experience.
                </h2>
              </MaskedReveal>
              <p className="text-sm sm:text-base text-[#44546C] mt-3 sm:mt-4 leading-relaxed">
                Founded by an optometrist, EYEOPSY is built on clinical exposure, practical optical experience and a genuine interest in improving everyday eye-care experiences.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              <PrecisionCard className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#F5F8FC] space-y-4 sm:space-y-5">
                <div>
                  <h3 className="text-xl font-black text-[#002050]">
                    Clinical Exposure
                  </h3>
                  <p className="text-sm text-[#6B7A90]">
                    Speciality Cases &amp; Patient Care
                  </p>
                </div>

                <ul className="space-y-3 text-sm text-[#44546C]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-1 shrink-0" />
                    <span>
                      Exposure to <strong>several thousand clinical and speciality eye-care patients</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-1 shrink-0" />
                    <span>
                      Exposure to <strong>several hundred paediatric refractions</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-1 shrink-0" />
                    <span>
                      Deep exposure across <strong>retina, cornea, glaucoma, squint</strong>, and visual pathway-related cases.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#F26A21] mt-1 shrink-0" />
                    <span>
                      Hands-on practice in <strong>soft and RGP contact lens dispensing</strong>, vision stimulation therapy, and low-vision aids.
                    </span>
                  </li>
                </ul>
              </PrecisionCard>

              <PrecisionCard className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#F5F8FC] space-y-4 sm:space-y-5">
                <div>
                  <h3 className="text-xl font-black text-[#002050]">
                    Industry &amp; Academic Heritage
                  </h3>
                  <p className="text-sm text-[#6B7A90]">
                    Optical Craftsmanship &amp; Research
                  </p>
                </div>

                <ul className="space-y-3 text-sm text-[#44546C]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] mt-1 shrink-0" />
                    <span>
                      <strong>Over 25 years of collective optical industry experience</strong> within the team.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] mt-1 shrink-0" />
                    <span>
                      <strong>More than 5 years of practical experience</strong> in spectacle dispensing, edging and grinding.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] mt-1 shrink-0" />
                    <span>
                      Presented at the <strong>Vision 2020 Conference 2025</strong> in the Community Ophthalmology &amp; Eye Care Delivery track during optometry education.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] mt-1 shrink-0" />
                    <span>
                      Primary and community optometry, occupational eye care, and dedicated public vision health advocacy.
                    </span>
                  </li>
                </ul>
              </PrecisionCard>
            </div>
          </div>
        </section>

        {/* 5. ABOUT LENZGLOW & PRODUCT RANGE (3D Edition Showcase Cards) */}
        <section className="py-14 sm:py-20 lg:py-28 bg-[#001738] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-14">
            <Reveal className="max-w-3xl space-y-3 sm:space-y-4">
              <p className="text-xs sm:text-sm font-bold text-[#F26A21]">
                About LENZGLOW, Make Every Lens Glow
              </p>
              <MaskedReveal>
                <h2 className="text-2xl sm:text-5xl font-black text-white tracking-[-0.025em]">
                  Everyday Lens-Care Essentials
                </h2>
              </MaskedReveal>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                At LENZGLOW, we believe that clear vision deserves proper care. LENZGLOW is a dedicated lens-care solutions brand under EYEOPSY, created to make everyday lens maintenance simple, convenient and accessible.
              </p>
            </Reveal>

            <Stagger className="flex sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 sm:pb-0 no-scrollbar">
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
              ].map((item) => (
                <StaggerItem key={item.title} className="w-[74vw] max-w-[260px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <PrecisionCard className="p-5 rounded-2xl bg-[#002050] space-y-2 h-full">
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                  </PrecisionCard>
                </StaggerItem>
              ))}
            </Stagger>

            <div className="p-5 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-[#002050] space-y-6 sm:space-y-8">
              <div className="max-w-2xl">
                <h3 className="text-xl sm:text-3xl font-black text-white">
                  LENZGLOW Spectacle Lens Cleaner
                </h3>
                <p className="text-sm sm:text-base text-slate-300 mt-2">
                  Available in three editions across <strong>50 ml</strong> and <strong>100 ml</strong> bottles, with planned expansion into lens wipes and contact lens-care products.
                </p>
              </div>

              <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-5 px-5 md:mx-0 md:px-0 pb-1 md:pb-0 no-scrollbar">
                {lenzglowVariants.map((v) => (
                  <div key={v.name} className="w-[78vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none">
                    <Tilt3D
                      maxTilt={3.5}
                      className={`p-5 sm:p-6 rounded-2xl flex flex-col justify-between ${
                        v.featured ? "bg-[#F26A21] text-white" : "bg-[#001738] text-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-lg font-black">{v.name}</span>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                              v.featured ? "bg-white/20 text-white" : "bg-white/10 text-slate-200"
                            }`}
                          >
                            {v.tag}
                          </span>
                        </div>
                        <p className={`text-sm leading-relaxed ${v.featured ? "text-white/95" : "text-slate-300"}`}>
                          {v.desc}
                        </p>
                      </div>
                    </Tilt3D>
                  </div>
                ))}
              </div>
            </div>

            <Reveal className="max-w-3xl space-y-3">
              <h3 className="text-2xl font-black text-white">
                Our Commitment: Clear Vision Everytime
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                At LENZGLOW, our relationship with customers doesn&apos;t end with a purchase. We believe in providing useful products, clear instructions and dependable customer support, whether you are caring for your everyday spectacles or maintaining your favourite pair of eyewear.
              </p>
            </Reveal>
          </div>
        </section>

        {/* 6. LOOKING AHEAD + DIRECT CHANNELS */}
        <section className="py-12 sm:py-20 lg:py-28 bg-[#F5F8FC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <Reveal className="lg:col-span-6 space-y-4 sm:space-y-5">
              <MaskedReveal>
                <h2 className="text-2xl sm:text-4xl font-black text-[#002050] tracking-[-0.025em]">
                  Looking Ahead: A Connected Future for Everyday Eye Care
                </h2>
              </MaskedReveal>
              <p className="text-sm sm:text-base text-[#44546C] leading-relaxed">
                We aim to make quality eye-care products, vision solutions and relevant guidance more accessible to customers across India. Beyond our core business, we also aspire to contribute towards community eye-health awareness through future collaborations with NGOs and organisations dedicated to eye care.
              </p>
              <p className="text-sm sm:text-base font-bold text-[#002050]">
                Our purpose remains simple: to make eye care more accessible, informed and customer focused.
              </p>

              <div className="pt-2 sm:pt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <Link
                  href="/products"
                  className="luxury-btn inline-flex items-center justify-between sm:justify-center gap-2.5 pl-5 pr-2.5 py-3 sm:py-2.5 rounded-full bg-[#002050] hover:bg-[#003882] text-white text-xs font-bold group"
                >
                  <span>Explore Products</span>
                  <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowRight className="w-3.5 h-3.5 text-white" />
                  </span>
                </Link>
                <Link
                  href="/checkout?mode=single"
                  className="luxury-btn inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-[#EEF4FB] text-[#002050] text-xs font-bold"
                >
                  <span>Single Buy (1+)</span>
                </Link>
                <Link
                  href="/checkout?mode=bulk"
                  className="luxury-btn luxury-btn-orange inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold"
                >
                  <span>Bulk Purchase (50+)</span>
                </Link>
              </div>
            </Reveal>

            <div className="lg:col-span-6">
              <PrecisionCard className="p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-white space-y-5 sm:space-y-6">
                <div>
                  <h3 className="text-2xl font-black text-[#002050]">
                    Get in Touch with EYEOPSY
                  </h3>
                  <p className="text-sm text-[#44546C] mt-1">
                    We are here to assist with products, optical advice, and orders.
                  </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                  <div>
                    <dt className="font-bold text-[#002050] mb-1">Eyeopsy Support</dt>
                    <dd>
                      <a
                        href="mailto:eyeopsysupport@gmail.com"
                        className="text-[#F26A21] font-bold hover:underline break-all"
                      >
                        eyeopsysupport@gmail.com
                      </a>
                      <span className="text-xs text-[#6B7A90] block mt-0.5">
                        Primary Customer Care
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt className="font-bold text-[#002050] mb-1">LENZGLOW Support</dt>
                    <dd>
                      <a
                        href="mailto:lenzglowteam@gmail.com"
                        className="text-[#002050] font-bold hover:underline break-all"
                      >
                        lenzglowteam@gmail.com
                      </a>
                      <span className="text-xs text-[#6B7A90] block mt-0.5">
                        Lens-Care Queries
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt className="font-bold text-[#002050] mb-1">Helpline &amp; WhatsApp</dt>
                    <dd>
                      <a
                        href="tel:+919909934786"
                        className="text-[#002050] font-bold hover:underline tabular-nums"
                      >
                        +91 99099 34786
                      </a>
                      <span className="text-xs text-[#6B7A90] block mt-0.5">
                        Mon to Sat, 8:30 AM to 8:30 PM IST
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt className="font-bold text-[#002050] mb-1">Registered Address</dt>
                    <dd className="text-xs text-[#44546C] leading-relaxed">
                      113P/114, Shiv Society, Mandvi, Surat, Gujarat 394160, India.
                    </dd>
                  </div>
                </dl>
              </PrecisionCard>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
