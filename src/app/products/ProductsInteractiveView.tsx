"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { RetailCheckoutModal } from "@/components/checkout/RetailCheckoutModal";
import {
  Sparkles,
  ShieldCheck,
  Droplets,
  Eye,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
  Store,
  Search,
  MessageCircle,
  Truck,
  FileCheck2,
  BadgePercent,
  Check,
  FlaskConical,
  X,
  Grid3X3,
  Layers,
  Calculator,
  Star,
  PhoneCall,
  Building2,
} from "lucide-react";

export interface SerializedTier {
  minQty: number;
  unitPrice: number;
  marginPercent?: number;
}

export interface SerializedVariant {
  sku: string;
  label: string;
  pack?: string;
  weightGrams?: number;
  mrp: number; // in rupees
  retailPrice: number; // in rupees
  wholesaleEstPrice?: number;
  sprayCount?: string;
  popular?: boolean;
  hasTiers: boolean;
}

export interface SerializedProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  tagline: string;
  description: string;
  specs: string[];
  image: string;
  badge: string;
  variants: SerializedVariant[];
  rating?: number;
  reviewsCount?: number;
  hsn?: string;
  gstRate?: string;
  leadTime?: string;
  coatingSafe?: string[];
  formulationHighlights?: string[];
  wholesaleTiers?: SerializedTier[];
}

interface ProductsInteractiveViewProps {
  products: SerializedProduct[];
}

function formatInr(val: number): string {
  const str = Math.round(val).toString();
  if (str.length <= 3) return str;
  const lastThree = str.substring(str.length - 3);
  const otherNumbers = str.substring(0, str.length - 3);
  return otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
}

export function ProductsInteractiveView({ products }: ProductsInteractiveViewProps) {
  // Procurement Channel Mode: 'retail' (single unit 1+) or 'wholesale' (dispensary 50+ MOQ)
  const [procurementMode, setProcurementMode] = useState<"retail" | "wholesale">("retail");

  // Filtering & View States: default to modern 3-column storefront grid
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"showcase" | "grid">("grid");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "rating">("featured");

  // Selected Variant index per product
  const [selectedVariants, setSelectedVariants] = useState<Record<string, number>>({});

  // Quick View / Full Inspection Drawer State
  const [inspectProduct, setInspectProduct] = useState<SerializedProduct | null>(null);
  const [inspectTab, setInspectTab] = useState<"overview" | "formulation" | "compatibility" | "wholesale">("overview");

  // 2 Purchase Options (Single Buy & Bulk Purchase) Checkout State
  const [checkoutItem, setCheckoutItem] = useState<{
    product: SerializedProduct;
    variantIndex: number;
    mode?: "single" | "bulk";
  } | null>(null);

  // Auto-trigger direct checkout if arriving with ?action=buy or ?variant=...
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get("action");
    const mode = params.get("mode") === "bulk" ? "bulk" : "single";
    const sku = params.get("variant") || params.get("sku");
    if (action === "buy" || sku || params.get("mode")) {
      if (sku) {
        for (const p of products) {
          const vIdx = p.variants.findIndex(
            (v) => v.sku.toLowerCase() === sku.toLowerCase()
          );
          if (vIdx !== -1) {
            setCheckoutItem({ product: p, variantIndex: vIdx, mode });
            return;
          }
        }
      }
      if (products.length > 0) {
        setCheckoutItem({ product: products[0], variantIndex: 0, mode });
      }
    }
  }, [products]);

  // Interactive Wholesale ROI Calculator State
  const [calcVolume, setCalcVolume] = useState<number>(100);

  // Extract unique categories with item counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: products.length };
    products.forEach((p) => {
      const cat = p.category || "General";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [products]);

  const categories = useMemo(() => {
    return Object.keys(categoryCounts);
  }, [categoryCounts]);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      const matchesCategory =
        selectedCategory === "all" ||
        p.category.toLowerCase() === selectedCategory.toLowerCase() ||
        p.brand.toLowerCase() === selectedCategory.toLowerCase();

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === "" ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.specs.some((s) => s.toLowerCase().includes(q)) ||
        p.variants.some((v) => v.label.toLowerCase().includes(q) || v.sku.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });

    return list.sort((a, b) => {
      const priceA = a.variants[0]?.retailPrice || 0;
      const priceB = b.variants[0]?.retailPrice || 0;
      if (sortBy === "price-asc") return priceA - priceB;
      if (sortBy === "price-desc") return priceB - priceA;
      if (sortBy === "rating") return (b.rating || 5) - (a.rating || 5);
      return 0; // featured default
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleVariantSelect = (productId: string, variantIndex: number) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: variantIndex,
    }));
  };

  const getWhatsAppOrderUrl = (
    productName: string,
    variantLabel: string,
    sku: string,
    mrp: number,
    isWholesale = false
  ) => {
    const text = isWholesale
      ? encodeURIComponent(
          `Hello EYEOPSY! I am an optical dispensary / clinic manager inquiring about wholesale batch supply for:\n\nProduct: ${productName}\nVariant: ${variantLabel} (SKU: ${sku})\nEstimated Volume: 50+ Units\n\nPlease share your official wholesale rate card, tax invoice details, and dispatch schedule.`
        )
      : encodeURIComponent(
          `Hello EYEOPSY! I want to order a single unit of:\n\nProduct: ${productName}\nVariant: ${variantLabel} (SKU: ${sku})\nMRP: Rs. ${mrp}\n\nPlease confirm availability and payment/dispatch details.`
        );
    return `https://wa.me/919909934786?text=${text}`;
  };

  // ROI Calculator Calculations
  const calculatedMetrics = useMemo(() => {
    const unitMrp = 149;
    let wholesaleRate = 88;
    if (calcVolume >= 250) wholesaleRate = 69;
    else if (calcVolume >= 100) wholesaleRate = 79;
    else wholesaleRate = 88;

    const totalCost = calcVolume * wholesaleRate;
    const totalRevenue = calcVolume * unitMrp;
    const grossProfit = totalRevenue - totalCost;
    const marginPercent = Math.round((grossProfit / totalRevenue) * 100);
    const gstItcSavings = Math.round(totalCost * 0.18);

    return {
      wholesaleRate,
      unitMrp,
      totalCost,
      totalRevenue,
      grossProfit,
      marginPercent,
      gstItcSavings,
    };
  }, [calcVolume]);

  return (
    <div suppressHydrationWarning className="relative bg-[#FAFBFD] text-[#44546C] antialiased" data-ui="product-catalog">
      {/* 1. TOP DUAL-CHANNEL PROCUREMENT NOTICE STRIP */}
      <div suppressHydrationWarning className="bg-[#001738] text-white py-3 px-4 sm:px-6 relative z-30">
        <div suppressHydrationWarning className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div suppressHydrationWarning className="flex items-center gap-2.5 text-center sm:text-left flex-wrap justify-center">
            <span suppressHydrationWarning className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
              <span>Lab Certified</span>
            </span>
            <span className="text-white/80 font-medium">
              100% Safe for Multi-Layer AR Nanocoatings &bull; Direct Single Bottle Web Checkout &bull; Free Nationwide Delivery &bull; COD Available
            </span>
          </div>

          <div suppressHydrationWarning className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-white/60 hidden sm:inline">
              Catalog View:
            </span>
            <div suppressHydrationWarning className="inline-flex p-1 rounded-full bg-white/10">
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setProcurementMode("retail")}
                className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-colors ${
                  procurementMode === "retail"
                    ? "bg-white text-[#002050]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Single Buyer (1+)</span>
              </button>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setProcurementMode("wholesale")}
                className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-colors ${
                  procurementMode === "wholesale"
                    ? "bg-[#F26A21] text-white"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Dispensary Wholesale (50+)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. EDITORIAL HERO SECTION */}
      <section suppressHydrationWarning className="relative py-14 sm:py-16 bg-[#F4F7FB]">
        <div suppressHydrationWarning className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div suppressHydrationWarning className="max-w-3xl mx-auto text-center space-y-4">
            <div suppressHydrationWarning className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white text-xs font-bold text-[#002050]">
              <span className="w-2 h-2 rounded-full bg-[#F26A21] inline-block" />
              <span>Ophthalmic Formulations &bull; Finished Optics &bull; Workshop Tools</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#002050] tracking-tight leading-[1.12]">
              Precision Optical Care. <span className="text-[#F26A21]">Prescribed by Optometrists.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#44546C] leading-relaxed max-w-2xl mx-auto font-normal">
              Abrasive household cleaners strip fragile anti-reflective nanocoatings. EYEOPSY formulates laboratory-grade deionized micellar solutions to protect prescription optics for life.
            </p>

            <div suppressHydrationWarning className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <div suppressHydrationWarning className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-xs font-bold text-[#002050]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>100% AR Coating Safe</span>
              </div>
              <div suppressHydrationWarning className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-xs font-bold text-[#002050]">
                <Droplets className="w-4 h-4 text-blue-600" />
                <span>Deionized H₂O Base</span>
              </div>
              <div suppressHydrationWarning className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-xs font-bold text-[#002050]">
                <Sparkles className="w-4 h-4 text-[#F26A21]" />
                <span>Anti-Static Micro-Shield</span>
              </div>
              <div suppressHydrationWarning className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-xs font-bold text-[#002050]">
                <Truck className="w-4 h-4 text-[#002050]" />
                <span>24h Express Dispatch</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2.5 DUAL-CHANNEL BUYER SELECTOR (High Visibility 2 Options: Single vs Bulk) */}
      <section suppressHydrationWarning className="bg-[#FAFBFD] py-8 px-4 sm:px-6 lg:px-8 border-b border-[#E4E8EF]">
        <div suppressHydrationWarning className="max-w-7xl mx-auto">
          <div className="text-center mb-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21] block">
              2 Direct Website Buying Channels
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-1">
              Select Your Buyer Category
            </h2>
            <p className="text-xs sm:text-sm text-[#5E6E82] mt-1 max-w-xl mx-auto">
              Choose Single Product Buy for individual spectacle wearers, or Bulk Purchase for optical showroom dispensary supply.
            </p>
          </div>

          <div suppressHydrationWarning className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {/* Option 1: Single Product Buyer */}
            <div
              suppressHydrationWarning
              role="button"
              tabIndex={0}
              onClick={() => setProcurementMode("retail")}
              className={`p-6 rounded-3xl border-2 transition-all cursor-pointer relative text-left ${
                procurementMode === "retail"
                  ? "bg-white border-[#002050] shadow-md ring-2 ring-[#002050]/10"
                  : "bg-white/80 border-[#E4E8EF] hover:border-slate-300 hover:bg-white"
              }`}
            >
              <div suppressHydrationWarning className="flex items-start gap-4">
                <div
                  suppressHydrationWarning
                  className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${
                    procurementMode === "retail"
                      ? "bg-[#002050] text-emerald-400"
                      : "bg-slate-100 text-[#002050]"
                  }`}
                >
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md">
                      Option 1 &bull; Retail
                    </span>
                    {procurementMode === "retail" && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200">
                        <Check className="w-3 h-3 text-emerald-600" /> Active Selection
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#002050] mt-1.5">
                    Single Product Buy (1+)
                  </h3>
                  <p className="text-xs text-[#5E6E82] mt-1 leading-relaxed">
                    Personal spectacle wearers &amp; trial bottles. Zero minimum quantity, instant website checkout, COD &amp; online payment available.
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-[#002050]">Starts at ₹99 / bottle (MRP)</span>
                <span className={`font-bold ${procurementMode === "retail" ? "text-blue-700" : "text-slate-400"}`}>
                  {procurementMode === "retail" ? "✓ Viewing Retail Catalog" : "Click to View Retail →"}
                </span>
              </div>
            </div>

            {/* Option 2: Bulk Wholesale Buyer */}
            <div
              suppressHydrationWarning
              role="button"
              tabIndex={0}
              onClick={() => setProcurementMode("wholesale")}
              className={`p-6 rounded-3xl border-2 transition-all cursor-pointer relative text-left ${
                procurementMode === "wholesale"
                  ? "bg-white border-[#F26A21] shadow-md ring-2 ring-[#F26A21]/15"
                  : "bg-white/80 border-[#E4E8EF] hover:border-slate-300 hover:bg-white"
              }`}
            >
              <div suppressHydrationWarning className="flex items-start gap-4">
                <div
                  suppressHydrationWarning
                  className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${
                    procurementMode === "wholesale"
                      ? "bg-[#F26A21] text-white"
                      : "bg-orange-50 text-[#F26A21]"
                  }`}
                >
                  <Store className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#F26A21] bg-orange-50 px-2.5 py-0.5 rounded-md">
                      Option 2 &bull; Wholesale
                    </span>
                    {procurementMode === "wholesale" && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200">
                        <Check className="w-3 h-3 text-emerald-600" /> Active Selection
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#002050] mt-1.5">
                    Bulk Purchase (50+ Units)
                  </h3>
                  <p className="text-xs text-[#5E6E82] mt-1 leading-relaxed">
                    Optical retail showrooms, optometrists &amp; eye clinics. Tiered volume rates (up to 54% profit margin) with 18% GST invoice for input tax credit.
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-700">From ₹69 / unit &bull; 18% ITC Invoice</span>
                <span className={`font-bold ${procurementMode === "wholesale" ? "text-[#F26A21]" : "text-slate-400"}`}>
                  {procurementMode === "wholesale" ? "✓ Viewing Wholesale Tiers" : "Click to View Wholesale →"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. STICKY COMMAND BAR (Filter, Search, Sort & View Mode) */}
      <section suppressHydrationWarning data-ui="command-bar" className="sticky top-16 sm:top-20 z-40 bg-white py-3.5 px-4 sm:px-6 lg:px-8 border-b border-[#E4E8EF]">
        <div suppressHydrationWarning className="max-w-7xl mx-auto flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Category Tabs */}
          <div suppressHydrationWarning className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {categories.map((cat) => {
              const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
              const count = categoryCounts[cat] || 0;
              const label = cat === "all" ? "All Formulations & Optics" : cat;

              return (
                <button
                  suppressHydrationWarning
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-colors shrink-0 flex items-center gap-2 ${
                    isActive
                      ? "bg-[#002050] text-white"
                      : "bg-[#F5F8FC] text-[#44546C] hover:bg-[#EBF1F9] hover:text-[#002050]"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    suppressHydrationWarning
                    className={`px-1.5 py-0.2 rounded-full text-[11px] font-semibold ${
                      isActive ? "bg-white/20 text-white" : "bg-[#E4E8EF] text-[#6B7A90]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Sort, View Toggle */}
          <div suppressHydrationWarning className="flex items-center gap-2 sm:gap-3 justify-between lg:justify-end">
            <div suppressHydrationWarning className="relative flex-1 sm:w-60 lg:w-68">
              <Search className="w-3.5 h-3.5 text-[#8A99AD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                suppressHydrationWarning
                type="text"
                placeholder="Search formulations, SKUs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-2 rounded-full bg-[#F5F8FC] text-xs font-semibold text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 transition-colors"
              />
              {searchQuery && (
                <button
                  suppressHydrationWarning
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              suppressHydrationWarning
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3.5 py-2 rounded-full bg-[#F5F8FC] text-xs font-bold text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#002050]/20 cursor-pointer shrink-0"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>

            <div suppressHydrationWarning className="inline-flex p-1 rounded-full bg-[#F5F8FC]">
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setViewMode("showcase")}
                title="Studio Showcase View"
                className={`p-1.5 rounded-full transition-colors ${
                  viewMode === "showcase"
                    ? "bg-white text-[#002050]"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setViewMode("grid")}
                title="Storefront Grid View"
                className={`p-1.5 rounded-full transition-colors ${
                  viewMode === "grid"
                    ? "bg-white text-[#002050]"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. REDESIGNED PRODUCT CARDS SHOWCASE */}
      <section suppressHydrationWarning className="py-12 sm:py-16 lg:py-20">
        <div suppressHydrationWarning className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {filteredProducts.length === 0 ? (
            <div suppressHydrationWarning className="py-20 text-center max-w-md mx-auto p-8 rounded-3xl bg-white">
              <FlaskConical className="w-12 h-12 text-[#8A99AD] mx-auto mb-4 stroke-[1.5]" />
              <h3 className="text-base font-black text-[#002050]">No Formulations Found</h3>
              <p className="text-xs text-[#6B7A90] mt-2 leading-relaxed">
                No items match &ldquo;{searchQuery}&rdquo;. Try clearing your search query or selecting another category.
              </p>
              <button
                suppressHydrationWarning
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchQuery("");
                }}
                className="mt-5 px-5 py-2 rounded-full bg-[#002050] text-white text-xs font-bold hover:bg-[#003882] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : viewMode === "showcase" ? (
            /* VIEW A: LUXURY ATELIER EDITORIAL SHOWCASE CARDS */
            <div suppressHydrationWarning className="space-y-10 lg:space-y-14" data-ui="catalog-showcase">
              {filteredProducts.map((p) => {
                const currentVariantIdx = selectedVariants[p.id] ?? 0;
                const activeVariant = p.variants[currentVariantIdx] || p.variants[0];

                return (
                  <div
                    suppressHydrationWarning
                    key={p.id}
                    data-ui="product-card"
                    className="relative rounded-[2.5rem] bg-white border border-[#E6EAF2] hover:border-[#002050]/20 transition-colors duration-300 overflow-hidden group"
                  >
                    <div suppressHydrationWarning className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                      {/* Left: Sculptural Studio Pedestal Stage */}
                      <div suppressHydrationWarning className="lg:col-span-5 bg-[#F4F7FC] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
                        <div suppressHydrationWarning className="flex items-center justify-between gap-2 relative z-10 w-full">
                          <span suppressHydrationWarning className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#002050] text-xs font-bold">
                            <span className="w-2 h-2 rounded-full bg-[#F26A21] inline-block" />
                            <span>{p.badge}</span>
                          </span>

                          <span suppressHydrationWarning className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 text-xs font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                            <span>In Stock &bull; 24h Dispatch</span>
                          </span>
                        </div>

                        <div suppressHydrationWarning className="my-8 sm:my-10 flex items-center justify-center min-h-[280px] sm:min-h-[320px] relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.image}
                            alt={p.name}
                            className="max-h-64 sm:max-h-76 w-auto object-contain group-hover:scale-105 transition-transform duration-500 relative z-10"
                          />
                        </div>

                        <div suppressHydrationWarning className="flex items-center justify-between text-xs text-[#6B7A90] relative z-10 pt-4" data-ui="stage-bar">
                          <span className="text-xs font-semibold text-slate-500">SKU: {activeVariant?.sku || p.id}</span>
                          <button
                            suppressHydrationWarning
                            type="button"
                            onClick={() => {
                              setInspectProduct(p);
                              setInspectTab("overview");
                            }}
                            className="text-[#002050] hover:text-[#F26A21] font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <Eye className="w-4 h-4 text-blue-600" />
                            <span>Inspect Technical Dossier &rarr;</span>
                          </button>
                        </div>
                      </div>

                      {/* Right: Atelier Editorial Terminal */}
                      <div suppressHydrationWarning className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
                        <div>
                          <div suppressHydrationWarning className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                            <span className="text-xs font-bold text-[#8A99AD]">
                              {p.brand} &bull; {p.category}
                            </span>
                            <div suppressHydrationWarning className="flex items-center gap-1.5 text-xs font-bold text-[#002050]">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                              <span className="text-sm">{p.rating || 4.9}</span>
                              <span className="text-slate-400 font-normal">({p.reviewsCount || 180}+ Verified Dispensaries)</span>
                            </div>
                          </div>

                          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#002050] tracking-tight leading-tight">
                            {p.name}
                          </h2>
                          <p className="text-sm font-bold text-[#F26A21] mt-1.5">
                            &ldquo;{p.tagline}&rdquo;
                          </p>

                          <p className="text-sm text-[#5E6E82] mt-3.5 leading-relaxed font-normal">
                            {p.description}
                          </p>

                          {/* Minimalist Segmented Volume Selector */}
                          {p.variants && p.variants.length > 0 && (
                            <div suppressHydrationWarning className="mt-7 pt-6">
                              <div suppressHydrationWarning className="flex items-center justify-between text-xs font-bold text-slate-500 mb-3">
                                <span>Select Dispensing Volume:</span>
                                {activeVariant?.sprayCount && (
                                  <span suppressHydrationWarning className="text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full text-xs font-bold">
                                    {activeVariant.sprayCount}
                                  </span>
                                )}
                              </div>

                              <div suppressHydrationWarning className="flex flex-wrap gap-2.5">
                                {p.variants.map((v, vIdx) => {
                                  const isSelected = vIdx === currentVariantIdx;
                                  return (
                                    <button
                                      suppressHydrationWarning
                                      key={v.sku}
                                      type="button"
                                      onClick={() => handleVariantSelect(p.id, vIdx)}
                                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-2 ${
                                        isSelected
                                          ? "bg-[#002050] text-white"
                                          : "bg-[#F4F7FC] text-[#002050] hover:bg-[#EAEFF7]"
                                      }`}
                                    >
                                      <span>{v.label}</span>
                                      {v.popular && !isSelected && (
                                        <span suppressHydrationWarning className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#F26A21]/15 text-[#F26A21] font-bold">
                                          Popular
                                        </span>
                                      )}
                                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Optical Compatibility Matrix Checklist */}
                          <div suppressHydrationWarning className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-6 pt-5">
                            {p.specs.slice(0, 4).map((spec, i) => (
                              <div suppressHydrationWarning key={i} className="flex items-start gap-2 text-xs font-semibold text-[#002050]">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{spec}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Commercial Pricing & Procurement Dock */}
                        <div suppressHydrationWarning className="mt-8 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-[#F8FAFD] p-6 rounded-2xl" data-ui="pricing-dock">
                          <div suppressHydrationWarning>
                            <span className="text-xs font-bold text-slate-500 block">
                              {procurementMode === "retail" ? "Single Unit Retail MRP" : "Dispensary Rate (50+ MOQ)"}
                            </span>
                            <div suppressHydrationWarning className="flex items-baseline gap-2 mt-1">
                              <span className="text-3xl sm:text-4xl font-black text-[#002050]">
                                ₹
                                {procurementMode === "retail"
                                  ? activeVariant.mrp.toFixed(2)
                                  : (activeVariant.wholesaleEstPrice || Math.round(activeVariant.mrp * 0.6)).toFixed(2)}
                              </span>
                              <span className="text-xs text-slate-500 font-medium">
                                per {activeVariant.label} (incl. taxes)
                              </span>
                            </div>
                            {procurementMode === "retail" ? (
                              <button
                                suppressHydrationWarning
                                type="button"
                                onClick={() => setProcurementMode("wholesale")}
                                className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline mt-1 inline-block"
                              >
                                Need 50+ bulk units? View wholesale rates &rarr;
                              </button>
                            ) : (
                              <span className="text-xs text-emerald-700 font-bold mt-1 block">
                                41% Gross Margin &bull; 18% GST ITC Claimable
                              </span>
                            )}
                          </div>

                          {/* Action Buttons: 2 Options (Single Buy or Bulk Purchase) */}
                          <div suppressHydrationWarning className="flex flex-wrap items-center gap-2.5">
                            <button
                              suppressHydrationWarning
                              type="button"
                              onClick={() => {
                                setCheckoutItem({
                                  product: p,
                                  variantIndex: selectedVariants[p.id] || 0,
                                  mode: "single",
                                });
                              }}
                              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#002050] hover:bg-[#003882] text-white text-xs font-bold transition-all shadow-sm active:scale-[0.98] group/cta cursor-pointer"
                            >
                              <ShoppingBag className="w-4 h-4 text-emerald-400" />
                              <span>Single Buy (₹{activeVariant.retailPrice || activeVariant.mrp})</span>
                              <ArrowRight className="w-3.5 h-3.5 group-hover/cta:translate-x-1 transition-transform" />
                            </button>

                            <button
                              suppressHydrationWarning
                              type="button"
                              onClick={() => {
                                setCheckoutItem({
                                  product: p,
                                  variantIndex: selectedVariants[p.id] || 0,
                                  mode: "bulk",
                                });
                              }}
                              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold transition-all shadow-sm active:scale-[0.98] group/bulk cursor-pointer"
                            >
                              <Store className="w-4 h-4 text-white" />
                              <span>Bulk Purchase (50+)</span>
                              <ArrowRight className="w-3.5 h-3.5 group-hover/bulk:translate-x-1 transition-transform" />
                            </button>

                            <button
                              suppressHydrationWarning
                              type="button"
                              onClick={() => {
                                setInspectProduct(p);
                                setInspectTab(procurementMode === "wholesale" ? "wholesale" : "formulation");
                              }}
                              className="px-4 py-3 rounded-full bg-white hover:bg-slate-100 text-[#002050] text-xs font-bold transition-colors border border-[#E4E8EF]"
                            >
                              Specs
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* VIEW B: 3-COLUMN STOREFRONT CATALOG GRID */
            <div suppressHydrationWarning className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8" data-ui="catalog-grid">
              {filteredProducts.map((p) => {
                const currentVariantIdx = selectedVariants[p.id] ?? 0;
                const activeVariant = p.variants[currentVariantIdx] || p.variants[0];

                return (
                  <div
                    suppressHydrationWarning
                    key={p.id}
                    data-ui="product-card"
                    className="group relative rounded-[2rem] bg-white border border-[#E6EAF2] hover:border-[#002050]/20 hover:-translate-y-1 transition-[transform,border-color] duration-300 ease-out flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      {/* Studio Stage Canvas */}
                      <div
                        suppressHydrationWarning
                        className="relative p-6 bg-[#F4F7FC] rounded-t-[2rem] flex flex-col justify-between min-h-[300px] overflow-hidden"
                      >
                        {/* Top Badges */}
                        <div suppressHydrationWarning className="flex items-center justify-between gap-2 relative z-10 w-full">
                          <span
                            suppressHydrationWarning
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#002050] text-[11px] font-bold"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#F26A21] inline-block" />
                            <span>{p.badge}</span>
                          </span>

                          <span
                            suppressHydrationWarning
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 text-[11px] font-semibold"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                            <span>In Stock &bull; 24h</span>
                          </span>
                        </div>

                        {/* Hero Visual on Pedestal */}
                        <div
                          suppressHydrationWarning
                          className="my-3 flex items-center justify-center h-48 sm:h-52 w-full relative"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.image}
                            alt={p.name}
                            className="max-h-44 sm:max-h-48 w-auto object-contain group-hover:scale-105 transition-transform duration-500 relative z-10"
                          />
                        </div>

                        {/* Floating Bottom Island Bar on Stage */}
                        <div
                          suppressHydrationWarning
                          className="flex items-center justify-between text-xs text-[#6B7A90] relative z-10 pt-2"
                          data-ui="stage-bar"
                        >
                          <span className="text-[11px] font-semibold text-[#8A99AD]">
                            SKU: {activeVariant?.sku || p.id}
                          </span>
                          <button
                            suppressHydrationWarning
                            type="button"
                            onClick={() => {
                              setInspectProduct(p);
                              setInspectTab("overview");
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#002050] hover:text-[#F26A21] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" />
                            <span>Dossier &rarr;</span>
                          </button>
                        </div>
                      </div>

                      {/* Card Content Area */}
                      <div suppressHydrationWarning className="p-6 space-y-4">
                        {/* Brand & Rating Header */}
                        <div suppressHydrationWarning className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-xs font-bold text-[#8A99AD]">
                            {p.brand} &bull; {p.category}
                          </span>
                          <div suppressHydrationWarning className="flex items-center gap-1 text-xs font-bold text-[#002050]">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{p.rating || 4.9}</span>
                            <span className="text-slate-400 font-normal">({p.reviewsCount || 180}+)</span>
                          </div>
                        </div>

                        {/* Title & Tagline */}
                        <div>
                          <h3 className="text-lg font-black text-[#002050] tracking-tight leading-snug group-hover:text-[#F26A21] transition-colors line-clamp-1">
                            {p.name}
                          </h3>
                          <p className="text-xs font-bold text-[#F26A21] mt-0.5">
                            &ldquo;{p.tagline}&rdquo;
                          </p>
                          <p className="text-xs text-[#5E6E82] mt-2 line-clamp-2 leading-relaxed">
                            {p.description}
                          </p>
                        </div>

                        {/* Tactile Variant Selector */}
                        {p.variants && p.variants.length > 0 && (
                          <div suppressHydrationWarning className="pt-1">
                            <div suppressHydrationWarning className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
                              <span>Packaging &amp; Volume:</span>
                              {activeVariant?.sprayCount && (
                                <span
                                  suppressHydrationWarning
                                  className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[11px] font-bold"
                                >
                                  {activeVariant.sprayCount}
                                </span>
                              )}
                            </div>
                            <div suppressHydrationWarning className="flex flex-wrap gap-1.5">
                              {p.variants.map((v, vIdx) => {
                                const isSelected = vIdx === currentVariantIdx;
                                return (
                                  <button
                                    suppressHydrationWarning
                                    key={v.sku}
                                    type="button"
                                    onClick={() => handleVariantSelect(p.id, vIdx)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-1.5 ${
                                      isSelected
                                        ? "bg-[#002050] text-white"
                                        : "bg-[#F4F7FC] text-[#002050] hover:bg-[#EAEFF7]"
                                    }`}
                                  >
                                    <span>{v.label}</span>
                                    {isSelected && <Check className="w-3 h-3 text-white" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Certified Optical Compatibility Badges */}
                        <div suppressHydrationWarning className="flex flex-wrap gap-1.5 pt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>100% AR Safe</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-800 bg-blue-50 px-2.5 py-1 rounded-lg">
                            <Droplets className="w-3 h-3 text-blue-600 shrink-0" />
                            <span>Zero Mineral Salt</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Bottom Pricing & Actions */}
                    <div suppressHydrationWarning className="p-6 pt-0">
                      <div suppressHydrationWarning className="pt-4 mb-4 bg-[#F8FAFD] p-4 rounded-2xl" data-ui="pricing-dock">
                        <div suppressHydrationWarning className="flex items-baseline justify-between">
                          <div>
                            <span className="text-[11px] font-bold text-slate-500 block">
                              {procurementMode === "retail" ? "Single Unit Retail" : "Dispensary Rate (50+ MOQ)"}
                            </span>
                            <div suppressHydrationWarning className="flex items-baseline gap-1 mt-0.5">
                              <span className="text-2xl font-black text-[#002050]">
                                ₹
                                {procurementMode === "retail"
                                  ? activeVariant.mrp.toFixed(2)
                                  : (activeVariant.wholesaleEstPrice || Math.round(activeVariant.mrp * 0.6)).toFixed(2)}
                              </span>
                              <span className="text-xs text-slate-500 font-medium">
                                /{activeVariant.pack || "bottle"}
                              </span>
                            </div>
                          </div>

                          {procurementMode === "retail" ? (
                            <button
                              suppressHydrationWarning
                              type="button"
                              onClick={() => setProcurementMode("wholesale")}
                              className="text-[11px] font-bold text-[#F26A21] hover:underline text-right leading-tight"
                            >
                              Bulk 50+ MOQ:
                              <span className="block font-black text-[#002050]">
                                Save 40% &rarr;
                              </span>
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                              41% Margin (ITC OK)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 2 Buy Options: Single Product Buy or Bulk Purchase */}
                      <div suppressHydrationWarning className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          suppressHydrationWarning
                          type="button"
                          onClick={() => {
                            setCheckoutItem({
                              product: p,
                              variantIndex: selectedVariants[p.id] || 0,
                              mode: "single",
                            });
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-full bg-[#002050] hover:bg-[#003882] text-white text-[11px] font-bold transition-all shadow-xs active:scale-[0.98] group/cta cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Single (₹{activeVariant.retailPrice || activeVariant.mrp})</span>
                        </button>

                        <button
                          suppressHydrationWarning
                          type="button"
                          onClick={() => {
                            setCheckoutItem({
                              product: p,
                              variantIndex: selectedVariants[p.id] || 0,
                              mode: "bulk",
                            });
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-[11px] font-bold transition-all shadow-xs active:scale-[0.98] group/bulk cursor-pointer"
                        >
                          <Store className="w-3.5 h-3.5 text-white shrink-0" />
                          <span>Bulk (50+)</span>
                        </button>
                      </div>

                      <div className="pt-2 text-center">
                        <button
                          suppressHydrationWarning
                          type="button"
                          onClick={() => {
                            setInspectProduct(p);
                            setInspectTab("formulation");
                          }}
                          className="text-[11px] font-semibold text-[#5E6E82] hover:text-[#002050] transition-colors"
                        >
                          View Laboratory Specs &rarr;
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. INTERACTIVE WHOLESALE MARGIN & ROI CALCULATOR */}
      <section suppressHydrationWarning className="py-16 sm:py-20 lg:py-24 bg-white relative overflow-hidden" data-ui="calculator">
        <div suppressHydrationWarning className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div suppressHydrationWarning className="text-center max-w-3xl mx-auto mb-12">
            <div suppressHydrationWarning className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F26A21]/10 text-[#F26A21] text-xs font-bold mb-3">
              <Calculator className="w-3.5 h-3.5" />
              <span>Optical Dispensary Profit Simulator</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#002050] tracking-tight">
              Calculate Your Dispensary&apos;s Retail Margin
            </h2>
            <p className="text-sm text-[#44546C] mt-2 max-w-xl mx-auto">
              Simulate monthly bottle turnover for your retail counter. Discover gross margin earnings and 18% GST Input Tax Credit (ITC) savings.
            </p>
          </div>

          <div suppressHydrationWarning className="max-w-3xl mx-auto rounded-3xl bg-[#F8FAFD] p-6 sm:p-8">
            <div suppressHydrationWarning className="space-y-5">
              <div suppressHydrationWarning className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div suppressHydrationWarning>
                  <label htmlFor="dispensary-volume-calc" className="text-xs font-bold text-[#002050] block">
                    Select Monthly Dispensary Volume:
                  </label>
                  <span className="text-xs text-[#6B7A90]">
                    Simulating LENZGLOW™ 100ml Daily Practice Spray (MRP Rs. 149)
                  </span>
                </div>
                <div suppressHydrationWarning className="text-2xl font-black text-[#F26A21]">
                  {calcVolume} <span className="text-xs text-slate-500 font-bold">Bottles / Month</span>
                </div>
              </div>

              <input
                suppressHydrationWarning
                id="dispensary-volume-calc"
                type="range"
                min="50"
                max="1000"
                step="25"
                value={calcVolume}
                onChange={(e) => setCalcVolume(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#F26A21]"
              />

              <div suppressHydrationWarning className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400 mr-1">
                  Presets:
                </span>
                {[
                  { label: "50 Units (Counter Starter)", val: 50 },
                  { label: "100 Units (Practice Standard)", val: 100 },
                  { label: "250 Units (High Turnover)", val: 250 },
                  { label: "500 Units (Chain)", val: 500 },
                ].map((p) => (
                  <button
                    suppressHydrationWarning
                    key={p.val}
                    type="button"
                    onClick={() => setCalcVolume(p.val)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                      calcVolume === p.val
                        ? "bg-[#002050] text-white"
                        : "bg-white text-[#44546C] hover:bg-slate-100"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div suppressHydrationWarning className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mt-6 pt-6">
              <div suppressHydrationWarning className="p-3.5 rounded-xl bg-white">
                <span className="text-xs font-bold text-slate-500 block">
                  Wholesale Rate
                </span>
                <div className="text-xl font-black text-[#002050] mt-0.5">
                  ₹{calculatedMetrics.wholesaleRate}
                </div>
                <span className="text-xs text-emerald-700 font-semibold block">
                  vs MRP ₹{calculatedMetrics.unitMrp}
                </span>
              </div>

              <div suppressHydrationWarning className="p-3.5 rounded-xl bg-white">
                <span className="text-xs font-bold text-slate-500 block">
                  Gross Margin
                </span>
                <div className="text-xl font-black text-emerald-600 mt-0.5">
                  {calculatedMetrics.marginPercent}%
                </div>
                <span className="text-xs text-slate-500 block">
                  Factory direct margin
                </span>
              </div>

              <div suppressHydrationWarning className="p-3.5 rounded-xl bg-white">
                <span className="text-xs font-bold text-slate-500 block">
                  Monthly Profit
                </span>
                <div className="text-xl font-black text-[#F26A21] mt-0.5">
                  ₹{formatInr(calculatedMetrics.grossProfit)}
                </div>
                <span className="text-xs text-slate-500 block">
                  Revenue: ₹{formatInr(calculatedMetrics.totalRevenue)}
                </span>
              </div>

              <div suppressHydrationWarning className="p-3.5 rounded-xl bg-white">
                <span className="text-xs font-bold text-slate-500 block">
                  18% GST ITC Credit
                </span>
                <div className="text-xl font-black text-blue-600 mt-0.5">
                  ₹{formatInr(calculatedMetrics.gstItcSavings)}
                </div>
                <span className="text-xs text-slate-500 block">
                  Claimable tax credit
                </span>
              </div>
            </div>

            <div suppressHydrationWarning className="mt-6 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-[#5E6E82]">
                Onboarding takes less than 3 minutes. Zero registration fees.
              </span>
              <div suppressHydrationWarning className="flex items-center gap-2.5 w-full sm:w-auto">
                <a
                  href={`https://wa.me/919909934786?text=${encodeURIComponent(
                    `Hello EYEOPSY! I am interested in wholesale procurement of ${calcVolume} bottles of LENZGLOW. Please share official quotation and dispatch details.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-slate-100 text-[#002050] font-bold text-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp Quote</span>
                </a>
                <Link
                  href="/merchant/signup"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-xs transition-colors"
                >
                  <span>Register Store</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SCIENTIFIC COATING SAFETY & BENCHMARK COMPARISON MATRIX */}
      <section suppressHydrationWarning className="py-16 sm:py-20 bg-[#FAFBFD] relative overflow-hidden" data-ui="matrix">
        <div suppressHydrationWarning className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div suppressHydrationWarning className="text-center max-w-2xl mx-auto mb-10">
            <div suppressHydrationWarning className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#002050]/[0.05] text-xs font-bold text-[#002050] mb-3">
              <FlaskConical className="w-3.5 h-3.5 text-[#F26A21]" />
              <span>Laboratory Benchmark Data</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
              Why Standard Cleaners Ruin Prescription Lenses
            </h2>
            <p className="text-xs sm:text-sm text-[#44546C] mt-2">
              Household glass sprays and harsh alcoholic wipes cause micro-crazing and peel nanocoatings. See how LENZGLOW™ compares:
            </p>
          </div>

          <div suppressHydrationWarning className="max-w-4xl mx-auto overflow-x-auto rounded-2xl bg-white">
            <table suppressHydrationWarning className="w-full text-left text-xs" data-ui="benchmark-table">
              <thead className="bg-[#001738] text-white">
                <tr>
                  <th className="py-3 px-4 font-bold text-xs">Optical Parameter</th>
                  <th className="py-3 px-4 font-black text-xs text-[#FFA372] bg-[#002050]">
                    LENZGLOW™ Ophthalmic
                  </th>
                  <th className="py-3 px-4 font-semibold text-white/70 text-xs">Household Glass Cleaner</th>
                  <th className="py-3 px-4 font-semibold text-white/70 text-xs">Alcoholic Lens Wipes</th>
                </tr>
              </thead>
              <tbody data-ui="benchmark-tbody" className="divide-y divide-[#E4E8EF]">
                <tr>
                  <td className="py-3 px-4 font-bold text-[#002050]">Multi-Layer AR Safe</td>
                  <td className="py-3 px-4 bg-blue-50/50 font-bold text-emerald-700 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600 inline" />
                    <span>100% Certified Safe</span>
                  </td>
                  <td className="py-3 px-4 text-rose-600 font-medium">Strips nanocoatings</td>
                  <td className="py-3 px-4 text-amber-600 font-medium">Causes micro-crazing</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[#002050]">UV420 Blue-Cut Filter Protection</td>
                  <td className="py-3 px-4 bg-blue-50/50 font-bold text-emerald-700">
                    <Check className="w-4 h-4 text-emerald-600 inline mr-1" />
                    <span>Preserves substrate tint</span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">Degrades monomer tint</td>
                  <td className="py-3 px-4 text-slate-500">Dry brittle haze</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[#002050]">Carrier Purity Matrix</td>
                  <td className="py-3 px-4 bg-blue-50/50 font-bold text-[#002050]">
                    Deionized H₂O (&gt;99.2%)
                  </td>
                  <td className="py-3 px-4 text-slate-500">Ammoniated solvent</td>
                  <td className="py-3 px-4 text-slate-500">70% Isopropyl alcohol</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[#002050]">Anti-Static Dust Repulsion</td>
                  <td className="py-3 px-4 bg-blue-50/50 font-bold text-emerald-700">
                    <Check className="w-4 h-4 text-emerald-600 inline mr-1" />
                    <span>Active Polar Shield</span>
                  </td>
                  <td className="py-3 px-4 text-rose-600 font-medium">Attracts friction static</td>
                  <td className="py-3 px-4 text-slate-500">Temporary only</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[#002050]">Frame Hinge &amp; Screw Safety</td>
                  <td className="py-3 px-4 bg-blue-50/50 font-bold text-emerald-700">
                    <Check className="w-4 h-4 text-emerald-600 inline mr-1" />
                    <span>pH 7.0 Neutral (Zero Rust)</span>
                  </td>
                  <td className="py-3 px-4 text-rose-600 font-medium">Corrodes screws</td>
                  <td className="py-3 px-4 text-amber-600 font-medium">Bleaches luxury acetate</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[#002050]">Evaporation Velocity</td>
                  <td className="py-3 px-4 bg-blue-50/50 font-bold text-[#002050]">
                    3-5s Micro-Mist Flash Dry
                  </td>
                  <td className="py-3 px-4 text-slate-500">Leaves wet streaks</td>
                  <td className="py-3 px-4 text-slate-500">Instant dry-out</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 7. DISPENSARY PROCUREMENT ASSURANCE RIBBON */}
      <section suppressHydrationWarning className="py-12 bg-[#002050] text-white">
        <div suppressHydrationWarning className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div suppressHydrationWarning className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div suppressHydrationWarning className="flex items-start gap-3">
              <div suppressHydrationWarning className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#FFA372] shrink-0">
                <BadgePercent className="w-4 h-4" />
              </div>
              <div suppressHydrationWarning>
                <h4 className="font-bold text-sm text-white">Factory Direct Margins</h4>
                <p className="text-xs text-white/70 mt-0.5">Up to 54% gross margin for registered optical retailers.</p>
              </div>
            </div>

            <div suppressHydrationWarning className="flex items-start gap-3">
              <div suppressHydrationWarning className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#FFA372] shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div suppressHydrationWarning>
                <h4 className="font-bold text-sm text-white">18% GST Invoicing</h4>
                <p className="text-xs text-white/70 mt-0.5">Automated tax invoices with itemized HSN codes for ITC claims.</p>
              </div>
            </div>

            <div suppressHydrationWarning className="flex items-start gap-3">
              <div suppressHydrationWarning className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#FFA372] shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div suppressHydrationWarning>
                <h4 className="font-bold text-sm text-white">Dispatch Within 24h</h4>
                <p className="text-xs text-white/70 mt-0.5">Insured central cargo dispatch across all Indian pincodes.</p>
              </div>
            </div>

            <div suppressHydrationWarning className="flex items-start gap-3">
              <div suppressHydrationWarning className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#FFA372] shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div suppressHydrationWarning>
                <h4 className="font-bold text-sm text-white">Batch Certificate (COA)</h4>
                <p className="text-xs text-white/70 mt-0.5">Quality inspection report dispatched with every batch.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. BOTTOM CONVERSION FOOTER BANNER */}
      <section suppressHydrationWarning className="py-16 sm:py-20 bg-white">
        <div suppressHydrationWarning className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div suppressHydrationWarning className="rounded-3xl bg-[#001738] text-white p-8 sm:p-12 text-center">
            <div suppressHydrationWarning className="relative z-10 max-w-xl mx-auto space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#FFA372] text-xs font-bold">
                Ready to Stock LENZGLOW™?
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                Equip Your Dispensary with India&apos;s Preferred Ophthalmic Formula
              </h3>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Join hundreds of verified optometrists and optical retail chains. Apply for your merchant wholesale account in under 3 minutes with zero onboarding fees.
              </p>

              <div suppressHydrationWarning className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/merchant/signup"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white font-bold text-xs tracking-wide transition-colors"
                >
                  <span>Register Merchant Account</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <a
                  href="https://wa.me/919909934786?text=Hello%20EYEOPSY%20Team!%20I%20am%20an%20optician%20inquiring%20about%20dispensary%20supply."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>WhatsApp Dispensary Desk</span>
                </a>
              </div>

              <div suppressHydrationWarning className="pt-2 text-xs text-white/60 flex items-center justify-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5 text-[#FFA372]" />
                <span>Direct Hotline: +91 99099 34786 (Mon–Sat, 10am–7pm IST)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. TECHNICAL DOSSIER / SPECIFICATIONS SLIDE-OVER DRAWER MODAL */}
      {inspectProduct && (
        <div suppressHydrationWarning className="fixed inset-0 z-50 overflow-hidden" data-ui="inspect-modal">
          <div
            onClick={() => setInspectProduct(null)}
            className="absolute inset-0 bg-black/60 transition-opacity"
          />

          <div suppressHydrationWarning className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div suppressHydrationWarning className="w-screen max-w-lg bg-white flex flex-col">
              {/* Drawer Header */}
              <div suppressHydrationWarning className="p-5 bg-[#001738] text-white flex items-center justify-between">
                <div suppressHydrationWarning className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#F26A21] inline-block" />
                  <span className="text-xs font-bold text-white/80">
                    Ophthalmic Specification Dossier
                  </span>
                </div>
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() => setInspectProduct(null)}
                  className="p-1 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Content */}
              <div suppressHydrationWarning className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Product Snapshot */}
                <div suppressHydrationWarning className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#F8FAFD]">
                  <div suppressHydrationWarning className="w-16 h-16 rounded-xl bg-white flex items-center justify-center p-2 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={inspectProduct.image}
                      alt={inspectProduct.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div suppressHydrationWarning>
                    <span className="text-xs font-bold text-[#8A99AD] block">
                      {inspectProduct.brand} &bull; {inspectProduct.category}
                    </span>
                    <h3 className="text-sm font-black text-[#002050] tracking-tight mt-0.5">
                      {inspectProduct.name}
                    </h3>
                    <div className="text-xs font-bold text-[#002050] mt-1">
                      MRP ₹{inspectProduct.variants[0]?.mrp.toFixed(2)}
                      <span className="text-slate-400 font-normal"> / unit</span>
                    </div>
                  </div>
                </div>

                {/* Dossier Tabs */}
                <div suppressHydrationWarning className="flex items-center gap-1 pb-2">
                  {[
                    { id: "overview", label: "Overview" },
                    { id: "formulation", label: "Formulation" },
                    { id: "compatibility", label: "Compatibility" },
                    { id: "wholesale", label: "Wholesale Tiers" },
                  ].map((tab) => (
                    <button
                      suppressHydrationWarning
                      key={tab.id}
                      type="button"
                      onClick={() => setInspectTab(tab.id as typeof inspectTab)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                        inspectTab === tab.id
                          ? "bg-[#002050] text-white"
                          : "text-[#6B7A90] hover:text-[#002050] hover:bg-slate-100"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Tab 1: Overview */}
                {inspectTab === "overview" && (
                  <div suppressHydrationWarning className="space-y-4 text-xs text-[#44546C] leading-relaxed">
                    <p>{inspectProduct.description}</p>

                    <div suppressHydrationWarning>
                      <h4 className="text-xs font-bold text-[#002050] mb-2">
                        Lab Specifications:
                      </h4>
                      <ul className="space-y-1.5">
                        {inspectProduct.specs.map((s, idx) => (
                          <li key={idx} className="flex items-start gap-2 font-medium text-[#002050]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div suppressHydrationWarning className="p-3.5 rounded-xl bg-slate-50">
                      <div suppressHydrationWarning className="grid grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">HSN Classification</span>
                          <span className="font-bold text-[#002050]">{inspectProduct.hsn || "3402 90 99"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">GST Rate</span>
                          <span className="font-bold text-[#002050]">{inspectProduct.gstRate || "18% GST"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">Fulfillment</span>
                          <span className="font-bold text-[#002050]">{inspectProduct.leadTime || "24h Insured"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">Quality Assurance</span>
                          <span className="font-bold text-emerald-700">COA Verified Lot</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Formulation & Chemistry */}
                {inspectTab === "formulation" && (
                  <div suppressHydrationWarning className="space-y-3.5 text-xs text-[#44546C] leading-relaxed">
                    <p>
                      Precision ophthalmic formulation engineered specifically to remove organic facial skin lipids without leaching coating polymers:
                    </p>
                    <div suppressHydrationWarning className="space-y-2.5">
                      {(
                        inspectProduct.formulationHighlights || [
                          "Deionized Pure Carrier H2O (>99%)",
                          "Non-Ionic Plant Surfactants",
                          "Anti-Static Polarity Inhibitor",
                          "pH Neutral 7.0 (Non-Corrosive to Frame Screws)",
                        ]
                      ).map((item, idx) => (
                        <div suppressHydrationWarning key={idx} className="p-2.5 rounded-xl bg-[#F8FAFD] flex items-start gap-2">
                          <Droplets className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-[#002050] block">{item}</span>
                            <span className="text-xs text-[#5E6E82]">
                              Non-ionic micellar agents lift debris without creating micro-abrasion or residual streaks.
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab 3: Optical Compatibility */}
                {inspectTab === "compatibility" && (
                  <div suppressHydrationWarning className="space-y-3.5 text-xs text-[#44546C] leading-relaxed">
                    <p>
                      Certified 100% safe across all major domestic and international lens laboratories:
                    </p>
                    <div suppressHydrationWarning className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        inspectProduct.coatingSafe || [
                          "Multi-Layer AR (Crizal, Hoya, Zeiss)",
                          "UV420 Blue-Cut Filters",
                          "Photochromic Transitions",
                          "Polarized Sunglasses",
                          "Polycarbonate High-Index",
                          "Acetate, Titanium & Rimless Mounts",
                        ]
                      ).map((coat, idx) => (
                        <div suppressHydrationWarning key={idx} className="p-2 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{coat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab 4: Wholesale Tiers Schedule */}
                {inspectTab === "wholesale" && (
                  <div suppressHydrationWarning className="space-y-3.5 text-xs text-[#44546C] leading-relaxed">
                    <p>
                      Official wholesale rate tiers for registered optical dispensaries and optometric clinics:
                    </p>

                    <div suppressHydrationWarning className="overflow-hidden rounded-xl">
                      <table suppressHydrationWarning className="w-full text-left" data-ui="tiers-table">
                        <thead className="bg-[#002050] text-white text-xs font-bold">
                          <tr>
                            <th className="p-2.5">Order MOQ</th>
                            <th className="p-2.5">Unit Rate</th>
                            <th className="p-2.5">Margin</th>
                          </tr>
                        </thead>
                        <tbody data-ui="tiers-tbody" className="divide-y divide-[#E4E8EF] text-xs">
                          {(
                            inspectProduct.wholesaleTiers || [
                              { minQty: 50, unitPrice: 88, marginPercent: 41 },
                              { minQty: 100, unitPrice: 79, marginPercent: 47 },
                              { minQty: 250, unitPrice: 69, marginPercent: 54 },
                            ]
                          ).map((tier, idx) => (
                            <tr key={idx} className={idx % 2 === 1 ? "bg-slate-50" : ""}>
                              <td className="p-2.5 font-bold text-[#002050]">{tier.minQty}+ Units</td>
                              <td className="p-2.5 font-bold text-[#F26A21]">₹{tier.unitPrice.toFixed(2)}</td>
                              <td className="p-2.5 text-emerald-700 font-bold">{tier.marginPercent || 40}% Profit</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50 text-blue-900 text-xs">
                      All bulk orders include 18% GST itemized tax invoices with valid HSN codes for instant input credit.
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Bottom Actions: 2 Options (Single Buy & Bulk Purchase) */}
              <div suppressHydrationWarning className="p-4 bg-[#FAFBFD] border-t border-[#E4E8EF] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const item = inspectProduct;
                    const vIdx = selectedVariants[item.id] || 0;
                    setInspectProduct(null);
                    setCheckoutItem({
                      product: item,
                      variantIndex: vIdx,
                      mode: "single",
                    });
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#002050] text-[#002050] hover:bg-slate-50 font-bold text-xs transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                >
                  <ShoppingBag className="w-4 h-4 text-[#002050]" />
                  <span>
                    Single Buy (₹
                    {(
                      inspectProduct.variants[selectedVariants[inspectProduct.id] || 0]?.mrp ||
                      inspectProduct.variants[0]?.mrp ||
                      99
                    ).toFixed(0)}
                    )
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const item = inspectProduct;
                    const vIdx = selectedVariants[item.id] || 0;
                    setInspectProduct(null);
                    setCheckoutItem({
                      product: item,
                      variantIndex: vIdx,
                      mode: "bulk",
                    });
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#002050] hover:bg-[#003882] text-white font-bold text-xs transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                >
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Bulk Purchase (50+)</span>
                </button>

                <Link
                  href="/merchant/signup"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#D95612] font-bold text-xs transition-colors border border-orange-200"
                  title="Dispensary Partner Sign-up"
                >
                  <span>Partner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Direct Website Checkout Modal (Supports both Single Product Buy and Bulk Wholesale Purchase) */}
      <RetailCheckoutModal
        isOpen={Boolean(checkoutItem)}
        onClose={() => setCheckoutItem(null)}
        product={checkoutItem?.product || null}
        initialVariantIndex={checkoutItem?.variantIndex || 0}
        initialMode={checkoutItem?.mode || "single"}
      />
    </div>
  );
}
