"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  CheckCircle2,
  Plus,
  Zap,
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

export default function LenzglowPage() {
  const [rules, setRules] = useState<OrderRulesData | null>(null);
  const [selectedStandardSize, setSelectedStandardSize] = useState<"50ml" | "100ml">("100ml");
  const [standardQty, setStandardQty] = useState<number>(50);
  const [plusQty, setPlusQty] = useState<number>(50);
  const [addingProduct, setAddingProduct] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Products fetched from catalogue
  const [standardProduct, setStandardProduct] = useState<LenzglowProduct | null>(null);
  const [plusProduct, setPlusProduct] = useState<LenzglowProduct | null>(null);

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
          if (active) {
            setRules(rulesData);
          }
        }

        if (catRes.ok) {
          const catData = await catRes.json();
          const std = (catData.products || []).find(
            (p: LenzglowProduct) => p.sku === "LENZ-STD" || p.name.includes("LENZGLOW Standard") || p.name === "LENZGLOW"
          );
          const pls = (catData.products || []).find(
            (p: LenzglowProduct) => p.sku === "LENZ-PLUS" || p.name.includes("LENZGLOW PLUS")
          );
          if (active) {
            setStandardProduct(std || null);
            setPlusProduct(pls || null);
          }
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

  async function handleAddLenzglow(isPlus: boolean, isTrialOrder = false) {
    const targetProduct = isPlus ? plusProduct : standardProduct;
    if (!targetProduct) return;

    let variantSku = "";
    if (isPlus) {
      variantSku = targetProduct.variants?.[0]?.variantSku || "LENZ-PLS-100";
    } else {
      variantSku = selectedStandardSize === "50ml" ? "LENZ-STD-50" : "LENZ-STD-100";
      const matched = targetProduct.variants?.find((v: LenzglowVariant) => v.label.includes(selectedStandardSize));
      if (matched) variantSku = matched.variantSku;
    }

    const orderQty = isTrialOrder ? (rules?.trialQty || 10) : (isPlus ? plusQty : standardQty);

    setAddingProduct(isPlus ? "plus" : "std");

    try {
      const cartRes = await fetch("/api/merchant/cart");
      const cartData = await cartRes.json();
      const currentLines: CartLineItem[] = cartData.cart?.lines || [];

      const existingIdx = currentLines.findIndex(
        (l: CartLineItem) => l.productId === targetProduct.id && l.variantSku === variantSku
      );

      let updatedLines: CartLineItem[];
      if (existingIdx >= 0) {
        updatedLines = currentLines.map((l: CartLineItem, i: number) =>
          i === existingIdx ? { ...l, qty: l.qty + orderQty } : l
        );
      } else {
        updatedLines = [...currentLines, { productId: targetProduct.id, variantSku, qty: orderQty }];
      }

      const putRes = await fetch("/api/merchant/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: updatedLines }),
      });

      if (putRes.ok) {
        setToastMessage(`Added ${orderQty} units of ${targetProduct.name} to your Bulk Cart`);
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingProduct(null);
    }
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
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

      {/* Hero Banner in Home-Page Style */}
      <div className="bg-[#002050] text-white rounded-3xl p-6 sm:p-10 relative overflow-hidden shadow-[0_8px_24px_rgba(0,32,80,0.12)]">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21] block">
              CLINICAL FORMULATION
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              LENZGLOW Optical Care
              <span className="block text-[#F26A21]">
                Deserves the Best
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Gujarat lab-certified anti-static, anti-smudge lens spray engineered for optical retailers. Crystal clear optical clarity with every pump.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link href="/merchant/bulk-orders">
                <Button variant="primary" showArrow>
                  Go to Bulk Cart
                </Button>
              </Link>
              <a href="#pricing-table">
                <Button variant="outline" className="border-white/30 text-white hover:bg-white/10">
                  Wholesale Rates
                </Button>
              </a>
            </div>
          </div>

          {/* Product Images Right */}
          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="relative w-56 h-56 sm:w-64 sm:h-64 bg-white/5 backdrop-blur-xs rounded-3xl p-4 border border-white/10 flex items-center justify-center">
              <Image
                src="/images/lenzglow-hero.jpg"
                alt="LENZGLOW Bottle & Packaging"
                width={220}
                height={220}
                className="object-contain max-h-full max-w-full drop-shadow-2xl"
                priority
              />
            </div>
          </div>
        </div>

        {/* Soft Background Accents */}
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
                10-Unit LENZGLOW Trial Pack Available
              </h3>
              <p className="text-xs text-slate-300 max-w-xl">
                Test our signature lens cleaner in your optical dispensary before ordering in full 50+ unit wholesale batches. Exempt from the initial minimum order quantity requirement.
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => handleAddLenzglow(false, true)}
              disabled={addingProduct !== null}
              className="bg-[#1E8E5A] hover:bg-[#167045] shadow-none whitespace-nowrap self-start sm:self-auto"
            >
              <Zap className="w-4 h-4 mr-2" />
              Claim 10-Unit Trial Pack
            </Button>
          </div>
        </Card>
      )}

      {/* Two Flagship Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* 1. LENZGLOW Standard */}
        <Card hoverEffect className="p-6 sm:p-8 flex flex-col justify-between space-y-6 border-[#E4E8EF]">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-[#002050] bg-[#F5F8FC] px-3 py-1 rounded-full border border-[#E4E8EF]">
                SKU: LENZ-STD
              </span>
              <span className="text-[11px] font-bold text-[#1E8E5A] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#A7F3D0]">
                In Stock (Ready to dispatch)
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-black text-[#002050] tracking-tight">
                LENZGLOW™ Spectacle Lens Cleaner
              </h2>
              <p className="text-sm font-bold text-[#F26A21] mt-0.5">
                &ldquo;Clean Lenses. Brighter Vision. Everyday.&rdquo;
              </p>
            </div>

            {/* Product Image */}
            <div className="rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF] p-4 flex items-center justify-center h-52">
              <Image
                src="/images/lenzglow-hero.jpg"
                alt="LENZGLOW Spectacle Lens Cleaner Bottle & Box"
                width={180}
                height={180}
                className="object-contain max-h-full max-w-full drop-shadow transition-transform hover:scale-105 duration-200"
              />
            </div>

            <p className="text-xs text-[#44546C] leading-relaxed">
              Standard optical lens cleaning spray for daily prescription spectacles, sunglasses, and anti-reflective EMI coated lenses. Streak-free quick evaporating formula.
            </p>

            {/* Size Options (Chips) */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-[#2C4868] uppercase tracking-wider block">
                Choose Bottle Size:
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedStandardSize("50ml")}
                  className={`p-3 rounded-xl border text-left transition ${
                    selectedStandardSize === "50ml"
                      ? "border-[#F26A21] bg-[#FFF9F5] shadow-xs"
                      : "border-[#E4E8EF] bg-white hover:bg-[#F5F8FC]"
                  }`}
                >
                  <div className="text-xs font-bold text-[#002050]">50 ml Pocket Spray</div>
                  <div className="text-sm font-black text-[#002050] mt-1">₹75.00</div>
                  <div className="text-[10px] text-[#6B7A90] line-through">MRP ₹120</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStandardSize("100ml")}
                  className={`p-3 rounded-xl border text-left transition ${
                    selectedStandardSize === "100ml"
                      ? "border-[#F26A21] bg-[#FFF9F5] shadow-xs"
                      : "border-[#E4E8EF] bg-white hover:bg-[#F5F8FC]"
                  }`}
                >
                  <div className="text-xs font-bold text-[#002050]">100 ml Retail Bottle</div>
                  <div className="text-sm font-black text-[#002050] mt-1">₹90.00</div>
                  <div className="text-[10px] text-[#6B7A90] line-through">MRP ₹150</div>
                </button>
              </div>
            </div>

            {/* Feature Bullets */}
            <div className="space-y-1.5 text-xs text-[#44546C] pt-2 border-t border-[#E4E8EF]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1E8E5A] flex-shrink-0" />
                <span>Anti-static dust repellent formulation</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1E8E5A] flex-shrink-0" />
                <span>Safe for Blue-cut, Photochromic & Polycarbonate lenses</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1E8E5A] flex-shrink-0" />
                <span>Fine mist pump nozzle included with protective cap</span>
              </div>
            </div>
          </div>

          {/* Add to Cart Actions */}
          <div className="pt-4 border-t border-[#E4E8EF] flex items-center gap-3">
            <div className="w-28">
              <label className="text-[10px] uppercase font-bold text-[#2C4868] block mb-1">
                Qty (Units)
              </label>
              <input
                type="number"
                min={1}
                value={standardQty}
                onChange={(e) => setStandardQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-3 py-2 text-center text-sm font-bold border border-[#E4E8EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </div>

            <Button
              variant="primary"
              onClick={() => handleAddLenzglow(false)}
              disabled={addingProduct === "std"}
              className="flex-1 mt-4"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              {addingProduct === "std" ? "Adding..." : `Add ${standardQty} to Cart`}
            </Button>
          </div>
        </Card>

        {/* 2. LENZGLOW PLUS */}
        <Card hoverEffect className="p-6 sm:p-8 flex flex-col justify-between space-y-6 border-[#E4E8EF] relative overflow-hidden">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-[#F26A21] bg-[#FFF9F5] px-3 py-1 rounded-full border border-[#F26A21]/30">
                SKU: LENZ-PLUS
              </span>
              <span className="text-[11px] font-bold text-[#1E8E5A] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#A7F3D0]">
                In Stock (Ready to dispatch)
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-black text-[#002050] tracking-tight flex items-center gap-2">
                LENZGLOW PLUS
                <Sparkles className="w-5 h-5 text-[#F26A21]" />
              </h2>
              <p className="text-sm font-bold text-[#F26A21] mt-0.5">
                &ldquo;Make Every Lens Glow&rdquo;
              </p>
            </div>

            {/* Product Image */}
            <div className="rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF] p-4 flex items-center justify-center h-52">
              <Image
                src="/images/product-combo.png"
                alt="LENZGLOW PLUS Premium Bottle"
                width={180}
                height={180}
                className="object-contain max-h-full max-w-full drop-shadow transition-transform hover:scale-105 duration-200"
              />
            </div>

            <p className="text-xs text-[#44546C] leading-relaxed">
              Advanced hydrophobic nano-coating spray. Creates an ultra-smooth hydrophobic barrier that repels water droplets, heavy grease fingerprints, and facial oil.
            </p>

            {/* Size Options (Chips) */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-[#2C4868] uppercase tracking-wider block">
                Bottle Size & Pack:
              </label>
              <div className="p-3 rounded-xl border border-[#F26A21] bg-[#FFF9F5]">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold text-[#002050]">100 ml Premium Amber Dispenser</span>
                  <span className="text-sm font-black text-[#F26A21]">₹100.00</span>
                </div>
                <div className="text-[10px] text-[#6B7A90] mt-0.5 line-through">Retail Benchmark MRP: ₹180</div>
              </div>
            </div>

            {/* Feature Bullets */}
            <div className="space-y-1.5 text-xs text-[#44546C] pt-2 border-t border-[#E4E8EF]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#F26A21] flex-shrink-0" />
                <span>Dual-Action Hydrophobic & Oleophobic Shield</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#F26A21] flex-shrink-0" />
                <span>Prevents fogging in AC environments</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#F26A21] flex-shrink-0" />
                <span>Premium UV-blocking bottle prevents formulation degradation</span>
              </div>
            </div>
          </div>

          {/* Add to Cart Actions */}
          <div className="pt-4 border-t border-[#E4E8EF] flex items-center gap-3">
            <div className="w-28">
              <label className="text-[10px] uppercase font-bold text-[#2C4868] block mb-1">
                Qty (Units)
              </label>
              <input
                type="number"
                min={1}
                value={plusQty}
                onChange={(e) => setPlusQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full px-3 py-2 text-center text-sm font-bold border border-[#E4E8EF] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </div>

            <Button
              variant="primary"
              onClick={() => handleAddLenzglow(true)}
              disabled={addingProduct === "plus"}
              className="flex-1 mt-4"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              {addingProduct === "plus" ? "Adding..." : `Add ${plusQty} to Cart`}
            </Button>
          </div>
        </Card>
      </div>

      {/* Bulk Purchase Tier Table */}
      <Card id="pricing-table" className="p-6 sm:p-8 border-[#E4E8EF] space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2C4868] block">
            TIERED BATCH PRICING
          </span>
          <h3 className="text-xl font-black text-[#002050] tracking-tight">
            Wholesale Merchant <span className="text-[#F26A21]">Rate Card</span>
          </h3>
          <p className="text-xs text-[#6B7A90] mt-1">
            Orders combine toward your overall minimum order quantity (MOQ) and automatically trigger volume tier discount bands (₹20,000+ and ₹50,000+).
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E4E8EF]">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F5F8FC] border-b border-[#E4E8EF] text-[#2C4868] uppercase font-bold text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Product Variant</th>
                <th className="py-3.5 px-4">SKU</th>
                <th className="py-3.5 px-4">MRP</th>
                <th className="py-3.5 px-4">Merchant Rate</th>
                <th className="py-3.5 px-4">GST Rate</th>
                <th className="py-3.5 px-4 text-right">Instant Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E8EF] bg-white">
              <tr className="hover:bg-[#F5F8FC] transition-colors">
                <td className="py-3.5 px-4 font-bold text-[#002050]">LENZGLOW Standard 50 ml</td>
                <td className="py-3.5 px-4 font-mono text-[#6B7A90]">LENZ-STD-50</td>
                <td className="py-3.5 px-4 line-through text-[#6B7A90]">₹120.00</td>
                <td className="py-3.5 px-4 font-black text-[#002050]">₹75.00</td>
                <td className="py-3.5 px-4 text-[#44546C]">18% GST</td>
                <td className="py-3.5 px-4 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedStandardSize("50ml");
                      handleAddLenzglow(false);
                    }}
                  >
                    + Add 50 Units
                  </Button>
                </td>
              </tr>
              <tr className="hover:bg-[#F5F8FC] transition-colors">
                <td className="py-3.5 px-4 font-bold text-[#002050]">LENZGLOW Standard 100 ml</td>
                <td className="py-3.5 px-4 font-mono text-[#6B7A90]">LENZ-STD-100</td>
                <td className="py-3.5 px-4 line-through text-[#6B7A90]">₹150.00</td>
                <td className="py-3.5 px-4 font-black text-[#002050]">₹90.00</td>
                <td className="py-3.5 px-4 text-[#44546C]">18% GST</td>
                <td className="py-3.5 px-4 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedStandardSize("100ml");
                      handleAddLenzglow(false);
                    }}
                  >
                    + Add 50 Units
                  </Button>
                </td>
              </tr>
              <tr className="hover:bg-[#F5F8FC] transition-colors">
                <td className="py-3.5 px-4 font-bold text-[#002050]">LENZGLOW PLUS 100 ml</td>
                <td className="py-3.5 px-4 font-mono text-[#6B7A90]">LENZ-PLS-100</td>
                <td className="py-3.5 px-4 line-through text-[#6B7A90]">₹180.00</td>
                <td className="py-3.5 px-4 font-black text-[#F26A21]">₹100.00</td>
                <td className="py-3.5 px-4 text-[#44546C]">18% GST</td>
                <td className="py-3.5 px-4 text-right">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleAddLenzglow(true)}
                  >
                    + Add 50 Units
                  </Button>
                </td>
              </tr>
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
