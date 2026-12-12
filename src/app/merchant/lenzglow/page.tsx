"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  CheckCircle2,
  Plus,
  Zap,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface OrderRulesData {
  requiredMinQty: number;
  isFirstOrder: boolean;
  trialEnabled: boolean;
  trialQty: number;
  isTrialEligible: boolean;
}

interface LenzglowVariant {
  variantSku: string;
  label: string;
  pack?: string;
  retailPricePaise: number;
  merchantPricePaise: number;
  mrpPaise: number;
  stockTracked: boolean;
}

interface LenzglowProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  variants: LenzglowVariant[];
}

interface CartLineItem {
  productId: string;
  variantSku: string;
  qty: number;
}

type EditionKey = "PEARL" | "MAGIC_BLUE" | "LENZ_PRO";
type BottleSize = "50ml" | "100ml";

interface EditionSpec {
  key: EditionKey;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  image: string;
  features: string[];
  accentOrange?: boolean;
  sizes: Record<
    BottleSize,
    {
      sku: string;
      label: string;
      mrp: number;
      bulk50: number;
      bulk100: number;
      bulk250: number;
    }
  >;
}

const LENZGLOW_EDITIONS: EditionSpec[] = [
  {
    key: "PEARL",
    title: "PEARL",
    subtitle: "Everyday Edition",
    badge: "Everyday Edition",
    description:
      "Practical everyday spectacle lens-cleaning solution engineered for daily AR, blue-cut, and photochromic prescription eyewear.",
    image: "/images/lenzglow-hero-pedestal.jpg",
    features: [
      "Anti-static dust repellent formulation",
      "Safe for AR, Blue-cut & Photochromic lenses",
      "Ultra-fine streak-free atomizing mist",
    ],
    sizes: {
      "50ml": {
        sku: "LZG-PEARL-50ML",
        label: "50 ml Pocket Spray",
        mrp: 120,
        bulk50: 75,
        bulk100: 68,
        bulk250: 60,
      },
      "100ml": {
        sku: "LZG-PEARL-100ML",
        label: "100 ml Retail Bottle",
        mrp: 150,
        bulk50: 90,
        bulk100: 82,
        bulk250: 75,
      },
    },
  },
  {
    key: "MAGIC_BLUE",
    title: "MAGIC BLUE",
    subtitle: "Everyday Edition",
    badge: "Everyday Edition",
    description:
      "Convenient everyday optical care edition for regular spectacle maintenance, counter dispensing, and customer starter kits.",
    image: "/images/lenzglow-single.jpg",
    features: [
      "Crystal-clear streak-free evaporation",
      "Alcohol-balanced, lens-coating gentle base",
      "High optical dispensary repeat demand",
    ],
    sizes: {
      "50ml": {
        sku: "LZG-MBLUE-50ML",
        label: "50 ml Pocket Spray",
        mrp: 120,
        bulk50: 75,
        bulk100: 68,
        bulk250: 60,
      },
      "100ml": {
        sku: "LZG-MBLUE-100ML",
        label: "100 ml Retail Bottle",
        mrp: 150,
        bulk50: 90,
        bulk100: 82,
        bulk250: 75,
      },
    },
  },
  {
    key: "LENZ_PRO",
    title: "LENZ PRO",
    subtitle: "Premium Offering",
    badge: "Premium Offering",
    accentOrange: true,
    description:
      "Our premium lens-care formulation with hydrophobic & oleophobic surface protection designed for premium eyewear dispensaries.",
    image: "/images/lenzglow-hero-bg.jpg",
    features: [
      "Hydrophobic & oleophobic smudge shield",
      "Ideal for high-index & premium progressive lenses",
      "Reduces AC environment condensation & fog",
    ],
    sizes: {
      "50ml": {
        sku: "LZG-PRO-50ML",
        label: "50 ml Premium Spray",
        mrp: 150,
        bulk50: 85,
        bulk100: 78,
        bulk250: 70,
      },
      "100ml": {
        sku: "LZG-PRO-100ML",
        label: "100 ml Premium Dispenser",
        mrp: 180,
        bulk50: 100,
        bulk100: 92,
        bulk250: 85,
      },
    },
  },
];

export default function LenzglowPage() {
  const router = useRouter();
  const [rules, setRules] = useState<OrderRulesData | null>(null);
  const [catalogueProducts, setCatalogueProducts] = useState<LenzglowProduct[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<Record<EditionKey, BottleSize>>({
    PEARL: "100ml",
    MAGIC_BLUE: "100ml",
    LENZ_PRO: "100ml",
  });
  const [quantities, setQuantities] = useState<Record<EditionKey, number>>({
    PEARL: 50,
    MAGIC_BLUE: 50,
    LENZ_PRO: 50,
  });
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [rulesRes, catRes] = await Promise.all([
          fetch("/api/merchant/order-rules"),
          fetch("/api/merchant/catalogue?search=LENZGLOW"),
        ]);

        if (rulesRes.ok) {
          const rulesData = await rulesRes.json();
          if (active) setRules(rulesData);
        }

        if (catRes.ok) {
          const catData = await catRes.json();
          if (active) setCatalogueProducts(catData.products || []);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  function findCatalogueMatch(sku: string, editionTitle: string, size: BottleSize) {
    // 1. Exact variant SKU match
    for (const prod of catalogueProducts) {
      const exact = prod.variants?.find((v) => v.variantSku === sku);
      if (exact) return { productId: prod.id, variantSku: exact.variantSku, name: prod.name };
    }
    // 2. Match by edition title or LENZGLOW care product + size label
    const byEdition = catalogueProducts.find((p) =>
      p.name.toLowerCase().includes(editionTitle.toLowerCase())
    );
    const fallbackProd = byEdition || catalogueProducts[0];
    if (fallbackProd) {
      const sizeNeedle = size === "50ml" ? "50" : "100";
      const matchedVar =
        fallbackProd.variants?.find((v) => v.label.includes(sizeNeedle)) ||
        fallbackProd.variants?.[0];
      if (matchedVar) {
        return {
          productId: fallbackProd.id,
          variantSku: matchedVar.variantSku,
          name: `${editionTitle} (${matchedVar.label})`,
        };
      }
    }
    return null;
  }

  async function handleOrderEdition(
    edition: EditionSpec,
    overrideSize?: BottleSize,
    overrideQty?: number
  ) {
    const size = overrideSize || selectedSizes[edition.key];
    const sizeSpec = edition.sizes[size];
    const qty = overrideQty || quantities[edition.key];

    setErrorMsg(null);
    setAddingKey(sizeSpec.sku);

    const match = findCatalogueMatch(sizeSpec.sku, edition.title, size);
    if (!match) {
      // Redirect seamlessly to direct wholesale bulk checkout for this exact variant SKU
      setAddingKey(null);
      router.push(`/checkout?mode=bulk&sku=${encodeURIComponent(sizeSpec.sku)}&qty=${qty}`);
      return;
    }

    try {
      const cartRes = await fetch("/api/merchant/cart");
      const cartData = await cartRes.json();
      const currentLines: CartLineItem[] = cartData.cart?.lines || [];

      const existingIdx = currentLines.findIndex(
        (l) => l.productId === match.productId && l.variantSku === match.variantSku
      );

      const updatedLines =
        existingIdx >= 0
          ? currentLines.map((l, i) =>
              i === existingIdx ? { ...l, qty: l.qty + qty } : l
            )
          : [...currentLines, { productId: match.productId, variantSku: match.variantSku, qty }];

      const putRes = await fetch("/api/merchant/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: updatedLines }),
      });

      if (!putRes.ok) {
        const errData = await putRes.json().catch(() => ({}));
        setErrorMsg(errData.error || "Could not update Bulk Cart.");
        return;
      }

      setToastMessage(`Added ${qty} units of LENZGLOW ${edition.title} (${size}) to your Bulk Cart`);
      setTimeout(() => setToastMessage(null), 4000);
    } catch {
      setErrorMsg("Network error while adding product to Bulk Cart.");
    } finally {
      setAddingKey(null);
    }
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-3 bg-[#002050] text-white px-5 py-3.5 rounded-2xl shadow-xl border border-white/20">
            <CheckCircle2 className="w-5 h-5 text-[#1E8E5A]" />
            <span className="text-sm font-semibold">{toastMessage}</span>
            <Link href="/merchant/bulk-orders">
              <Button variant="primary" size="sm" className="ml-2 py-1 px-3 text-xs">
                View Cart
              </Button>
            </Link>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="bg-[#002050] text-white rounded-3xl p-6 sm:p-10 relative overflow-hidden shadow-[0_8px_24px_rgba(0,32,80,0.12)]">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21] block">
              MAKE EVERY LENS GLOW
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              LENZGLOW™ Wholesale
              <span className="block text-[#F26A21]">
                PEARL • MAGIC BLUE • LENZ PRO
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Practical lens-care essentials designed for spectacle and eyewear dispensaries across India. Available in 50 ml and 100 ml packs across all three editions.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link href="/merchant/bulk-orders">
                <Button variant="primary" showArrow>
                  Go to Bulk Cart
                </Button>
              </Link>
              <a href="#pricing-table">
                <Button variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Wholesale Rate Card
                </Button>
              </a>
            </div>
          </div>

          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="relative w-56 h-56 sm:w-64 sm:h-64 bg-white/5 backdrop-blur-xs rounded-3xl p-3 border border-white/10 flex items-center justify-center overflow-hidden">
              <Image
                src="/images/lenzglow-hero-pedestal.jpg"
                alt="LENZGLOW Spectacle Lens Cleaner"
                width={240}
                height={240}
                className="object-cover rounded-2xl w-full h-full drop-shadow-2xl"
                priority
              />
            </div>
          </div>
        </div>

        <div className="absolute -right-16 -top-16 w-80 h-80 bg-[#F26A21]/15 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Trial Banner - Shown ONLY when server says eligible */}
      {rules?.isTrialEligible && (
        <Card className="p-6 bg-gradient-to-r from-[#002050] to-[#0A3370] text-white border-none shadow-[0_8px_24px_rgba(0,32,80,0.12)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[#34D399] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                Verified Merchant Onboarding Privilege
              </div>
              <h3 className="text-xl font-bold tracking-tight text-white">
                {rules.trialQty || 10}-Unit LENZGLOW Trial Pack Available
              </h3>
              <p className="text-xs text-slate-300 max-w-xl">
                Test LENZGLOW PEARL in your optical dispensary before placing full 50+ unit wholesale batches.
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => handleOrderEdition(LENZGLOW_EDITIONS[0], "100ml", rules.trialQty || 10)}
              disabled={addingKey !== null}
              className="bg-[#1E8E5A] hover:bg-[#167045] shadow-none whitespace-nowrap self-start sm:self-auto"
            >
              <Zap className="w-4 h-4 mr-2" />
              Claim {rules.trialQty || 10}-Unit Trial Pack
            </Button>
          </div>
        </Card>
      )}

      {/* Three Official Editions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {LENZGLOW_EDITIONS.map((edition) => {
          const activeSize = selectedSizes[edition.key];
          const activeSizeSpec = edition.sizes[activeSize];
          const qty = quantities[edition.key];
          const unitRate =
            qty >= 250
              ? activeSizeSpec.bulk250
              : qty >= 100
              ? activeSizeSpec.bulk100
              : activeSizeSpec.bulk50;

          return (
            <Card
              key={edition.key}
              hoverEffect
              className={`p-6 flex flex-col justify-between space-y-5 border-[#E4E8EF] ${
                edition.accentOrange ? "ring-1 ring-[#F26A21]/25" : ""
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-full border ${
                      edition.accentOrange
                        ? "text-[#F26A21] bg-[#FFF9F5] border-[#F26A21]/30"
                        : "text-[#002050] bg-[#F5F8FC] border-[#E4E8EF]"
                    }`}
                  >
                    {activeSizeSpec.sku}
                  </span>
                  <span className="text-[10px] font-bold text-[#1E8E5A] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#A7F3D0]">
                    {edition.badge}
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl font-black text-[#002050] tracking-tight flex items-center gap-2">
                    <span>{edition.title}</span>
                    {edition.accentOrange && <Sparkles className="w-5 h-5 text-[#F26A21]" />}
                  </h2>
                  <p className="text-xs font-bold text-[#F26A21] mt-0.5">{edition.subtitle}</p>
                </div>

                <div className="rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF] overflow-hidden h-44 relative">
                  <Image
                    src={edition.image}
                    alt={`LENZGLOW ${edition.title}`}
                    fill
                    className="object-cover transition-transform hover:scale-105 duration-300"
                  />
                </div>

                <p className="text-xs text-[#44546C] leading-relaxed">{edition.description}</p>

                {/* Bottle Size Selector */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-[#2C4868] uppercase tracking-wider block">
                    Bottle Size (Wholesale 50+ Rate):
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["50ml", "100ml"] as BottleSize[]).map((sz) => {
                      const spec = edition.sizes[sz];
                      const selected = activeSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setSelectedSizes((prev) => ({ ...prev, [edition.key]: sz }))
                          }
                          className={`p-3 rounded-xl border text-left transition ${
                            selected
                              ? "border-[#F26A21] bg-[#FFF9F5] shadow-xs"
                              : "border-[#E4E8EF] bg-white hover:bg-[#F5F8FC]"
                          }`}
                        >
                          <div className="text-[11px] font-bold text-[#002050]">{sz}</div>
                          <div className="text-sm font-black text-[#002050] mt-0.5">
                            ₹{spec.bulk50}
                          </div>
                          <div className="text-[10px] text-[#6B7A90] line-through">
                            MRP ₹{spec.mrp}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-[#44546C] pt-2 border-t border-[#E4E8EF]">
                  {edition.features.map((feat) => (
                    <div key={feat} className="flex items-center gap-2">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          edition.accentOrange ? "text-[#F26A21]" : "text-[#1E8E5A]"
                        }`}
                      />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E8EF] space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-24">
                    <label className="text-[10px] uppercase font-bold text-[#2C4868] block mb-1">
                      Qty (Units)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={qty}
                      onChange={(e) =>
                        setQuantities((prev) => ({
                          ...prev,
                          [edition.key]: Math.max(1, parseInt(e.target.value, 10) || 1),
                        }))
                      }
                      className="w-full px-2.5 py-2 text-center text-sm font-bold border border-[#E4E8EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                    />
                  </div>

                  <div className="flex-1 pt-4">
                    <Button
                      variant="primary"
                      onClick={() => handleOrderEdition(edition)}
                      disabled={addingKey === activeSizeSpec.sku}
                      className="w-full text-xs"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      {addingKey === activeSizeSpec.sku
                        ? "Adding..."
                        : `Order ${qty} @ ₹${unitRate}`}
                    </Button>
                  </div>
                </div>

                <Link
                  href={`/checkout?mode=bulk&sku=${encodeURIComponent(activeSizeSpec.sku)}&qty=${qty}`}
                  className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl border border-[#E4E8EF] text-[11px] font-bold text-[#002050] hover:bg-[#F5F8FC] transition"
                >
                  <span>Direct Prepaid Bulk Checkout</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Wholesale Rate Card */}
      <Card id="pricing-table" className="p-6 sm:p-8 border-[#E4E8EF] space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2C4868] block">
            TIERED BATCH PRICING
          </span>
          <h3 className="text-xl font-black text-[#002050] tracking-tight">
            Wholesale Merchant <span className="text-[#F26A21]">Rate Card</span>
          </h3>
          <p className="text-xs text-[#6B7A90] mt-1">
            Official wholesale rates for PEARL, MAGIC BLUE, and LENZ PRO (18% GST included, HSN 3402 90 99).
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E4E8EF]">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F5F8FC] border-b border-[#E4E8EF] text-[#2C4868] uppercase font-bold text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Edition &amp; Pack</th>
                <th className="py-3.5 px-4">SKU</th>
                <th className="py-3.5 px-4">MRP</th>
                <th className="py-3.5 px-4">50+ Units</th>
                <th className="py-3.5 px-4">100+ Units</th>
                <th className="py-3.5 px-4">250+ Units</th>
                <th className="py-3.5 px-4 text-right">Instant Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E8EF] bg-white">
              {LENZGLOW_EDITIONS.flatMap((ed) =>
                (["50ml", "100ml"] as BottleSize[]).map((sz) => {
                  const spec = ed.sizes[sz];
                  return (
                    <tr key={spec.sku} className="hover:bg-[#F5F8FC] transition-colors">
                      <td className="py-3.5 px-4 font-bold text-[#002050]">
                        LENZGLOW {ed.title} — {sz}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#6B7A90]">{spec.sku}</td>
                      <td className="py-3.5 px-4 line-through text-[#6B7A90]">₹{spec.mrp}</td>
                      <td className="py-3.5 px-4 font-black text-[#002050]">₹{spec.bulk50}</td>
                      <td className="py-3.5 px-4 font-bold text-[#002050]">₹{spec.bulk100}</td>
                      <td className="py-3.5 px-4 font-bold text-[#1E8E5A]">₹{spec.bulk250}</td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant={ed.accentOrange ? "primary" : "outline"}
                          size="sm"
                          onClick={() => handleOrderEdition(ed, sz, 50)}
                        >
                          + Order 50
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Merchant Terms & Conditions Footer Notice */}
      <div className="p-6 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div>
          <span className="font-black text-[#002050] text-sm block">
            LENZGLOW – CARE FOR YOUR VISION.
          </span>
          <span className="text-[#6B7A90] text-xs">
            LENZGLOW Merchant Terms &amp; Conditions govern all wholesale, bulk and customized orders. (Only displayed at LENZGLOW merchant portal)
          </span>
        </div>
        <Link
          href="/merchant/terms"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E4E8EF] text-[#002050] font-bold hover:bg-[#002050] hover:text-white transition-colors shrink-0 shadow-2xs"
        >
          View Merchant T&amp;C &rarr;
        </Link>
      </div>
    </div>
  );
}
