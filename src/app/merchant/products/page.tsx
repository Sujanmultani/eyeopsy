"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatPaiseToINR } from "@/lib/format";
import {
  Search,
  Package,
  CheckCircle2,
  Eye,
  Plus,
  ShoppingCart,
  ShieldAlert,
  Layers,
  Sparkles,
  Glasses,
  SprayCan,
  Box,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";

interface Variant {
  variantSku: string;
  label: string;
  pack?: string;
  retailPricePaise: number;
  mrpPaise: number;
  merchantPricePaise: number | null;
  availableStock: number;
  stockTracked: boolean;
}

interface ProductItem {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  categoryId: string;
  tagline?: string;
  description?: string;
  features: string[];
  images: Array<{ url: string; publicId: string }>;
  variants: Variant[];
  hsn: string;
  gstRatePercent: number;
  trialEligible: boolean;
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
}

export default function MerchantProductsPage() {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [isApprovedMerchant, setIsApprovedMerchant] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("all");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [addingToCart, setAddingToCart] = useState<Record<string, boolean>>({});
  const [addedToast, setAddedToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchCatalogue() {
      try {
        const res = await fetch("/api/merchant/catalogue");
        if (!res.ok) throw new Error("Failed to load catalogue");
        const data = await res.json();
        if (active) {
          setCategories(data.categories || []);
          setProducts(data.products || []);
          setBrands(data.brands || []);
          setIsApprovedMerchant(data.isApprovedMerchant);

          const initialVariants: Record<string, string> = {};
          const initialQty: Record<string, number> = {};
          for (const p of data.products || []) {
            if (p.variants && p.variants.length > 0) {
              initialVariants[p.id] = p.variants[0].variantSku;
              initialQty[p.id] = 10;
            }
          }
          setSelectedVariants(initialVariants);
          setCartQuantities(initialQty);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    fetchCatalogue();
    return () => {
      active = false;
    };
  }, []);

  const rootCategories = categories.filter((c) => !c.parentId);
  const subcategories = categories.filter((c) => c.parentId);

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== "all") {
      const cat = categories.find((c) => c.slug === selectedCategory);
      if (cat && p.categoryId !== cat.id) return false;
    }
    if (selectedSubcategory !== "all") {
      const sub = categories.find((c) => c.slug === selectedSubcategory);
      if (sub && p.categoryId !== sub.id) return false;
    }
    if (selectedBrand !== "all" && p.brand !== selectedBrand) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchSku = p.sku.toLowerCase().includes(q);
      const matchTag = p.tagline?.toLowerCase().includes(q);
      const matchBrand = p.brand.toLowerCase().includes(q);
      if (!matchName && !matchSku && !matchTag && !matchBrand) return false;
    }
    return true;
  });

  async function handleAddToCart(product: ProductItem) {
    const variantSku = selectedVariants[product.id] || product.variants[0]?.variantSku;
    const qty = cartQuantities[product.id] || 10;
    if (!variantSku || qty <= 0) return;

    setAddingToCart((prev) => ({ ...prev, [product.id]: true }));

    try {
      const cartRes = await fetch("/api/merchant/cart");
      const cartData = await cartRes.json();
      const currentLines = cartData.cart?.lines || [];

      const existingIdx = currentLines.findIndex(
        (l: { productId: string; variantSku: string }) =>
          l.productId === product.id && l.variantSku === variantSku
      );

      let updatedLines;
      if (existingIdx >= 0) {
        updatedLines = currentLines.map((l: { productId: string; variantSku: string; qty: number }, i: number) =>
          i === existingIdx ? { ...l, qty: l.qty + qty } : l
        );
      } else {
        updatedLines = [...currentLines, { productId: product.id, variantSku, qty }];
      }

      const putRes = await fetch("/api/merchant/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: updatedLines }),
      });

      if (putRes.ok) {
        setAddedToast(`Added ${qty} units of ${product.name} to your Bulk Cart`);
        setTimeout(() => setAddedToast(null), 3500);
      }
    } catch (err) {
      console.error("Cart error:", err);
    } finally {
      setAddingToCart((prev) => ({ ...prev, [product.id]: false }));
    }
  }

  const getCategoryIcon = (slug: string) => {
    if (slug.includes("cleaner") || slug.includes("lenz")) return Sparkles;
    if (slug.includes("lens") || slug.includes("frame")) return Glasses;
    if (slug.includes("spray")) return SprayCan;
    return Box;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {addedToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#002050] text-white px-5 py-3.5 rounded-2xl shadow-xl border border-white/20 animate-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-[#1E8E5A]" />
          <span className="text-sm font-semibold">{addedToast}</span>
          <Link href="/merchant/bulk-orders">
            <Button variant="primary" size="sm" className="ml-2 py-1 px-3 text-xs">
              Go to Cart
            </Button>
          </Link>
        </div>
      )}

      {/* Page Header */}
      <PageHeader
        eyebrow="B2B CATALOGUE"
        title="Products & Categories"
        titleAccent="Wholesale Hub"
        subtitle="Browse verified prescription optical care formulations, dispensers, and accessories with instant batch ordering."
        action={
          <Link href="/merchant/bulk-orders">
            <Button variant="primary" showArrow>
              <ShoppingCart className="w-4 h-4 mr-2" />
              Bulk Order Cart
            </Button>
          </Link>
        }
      />

      {/* KYC Warning Banner */}
      {!isApprovedMerchant && (
        <div className="p-4 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#D98A00] flex-shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm">
            <span className="font-bold">KYC Verification In Progress:</span> Wholesale merchant prices are masked until your optical store trade license and GST certificate are verified by compliance. Currently displaying benchmark MRP.
          </div>
        </div>
      )}

      {/* Category Cards as IconCircle Tiles */}
      <div className="space-y-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2C4868] block">
          SELECT CATEGORY
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {/* All Categories Tile */}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSelectedSubcategory("all");
            }}
            className={`p-4 rounded-2xl border text-center flex flex-col items-center gap-2.5 transition-all ${
              selectedCategory === "all"
                ? "bg-[#002050] text-white border-[#002050] shadow-sm"
                : "bg-white text-[#44546C] border-[#E4E8EF] hover:border-[#F26A21]/50 hover:bg-[#F5F8FC]"
            }`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                selectedCategory === "all"
                  ? "bg-white/10 border-white/20 text-[#F26A21]"
                  : "bg-[#F5F8FC] border-[#E4E4E8] text-[#002050]"
              }`}
            >
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold truncate">All Products</div>
              <div className={`text-[10px] ${selectedCategory === "all" ? "text-slate-300" : "text-[#6B7A90]"}`}>
                Full catalogue
              </div>
            </div>
          </button>

          {rootCategories.map((c) => {
            const IconComp = getCategoryIcon(c.slug);
            const isSelected = selectedCategory === c.slug;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(c.slug);
                  setSelectedSubcategory("all");
                }}
                className={`p-4 rounded-2xl border text-center flex flex-col items-center gap-2.5 transition-all ${
                  isSelected
                    ? "bg-[#002050] text-white border-[#002050] shadow-sm"
                    : "bg-white text-[#44546C] border-[#E4E8EF] hover:border-[#F26A21]/50 hover:bg-[#F5F8FC]"
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                    isSelected
                      ? "bg-white/10 border-white/20 text-[#F26A21]"
                      : "bg-[#F5F8FC] border-[#E4E4E8] text-[#002050]"
                  }`}
                >
                  <IconComp className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold truncate">{c.name}</div>
                  <div className={`text-[10px] ${isSelected ? "text-slate-300" : "text-[#6B7A90]"}`}>
                    Verified Optical
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subcategory Chips */}
      {subcategories.length > 0 && selectedCategory !== "all" && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-bold text-[#2C4868] uppercase tracking-wider whitespace-nowrap">
            Subcategories:
          </span>
          <button
            type="button"
            onClick={() => setSelectedSubcategory("all")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
              selectedSubcategory === "all"
                ? "bg-[#F26A21] text-white shadow-xs"
                : "bg-white border border-[#E4E8EF] text-[#44546C] hover:bg-[#F5F8FC]"
            }`}
          >
            All Subcategories
          </button>
          {subcategories.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSelectedSubcategory(sub.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                selectedSubcategory === sub.slug
                  ? "bg-[#F26A21] text-white shadow-xs"
                  : "bg-white border border-[#E4E8EF] text-[#44546C] hover:bg-[#F5F8FC]"
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* Sticky Filter Bar */}
      <div className="sticky top-20 z-10 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-[#E4E8EF] shadow-[0_4px_16px_rgba(0,32,80,0.04)] flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A90]" />
          <input
            type="text"
            placeholder="Search by product name, SKU, brand, or formula..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs sm:text-sm text-[#002050] placeholder-[#6B7A90] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21] transition-all"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="px-3.5 py-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs sm:text-sm font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
          >
            <option value="all">All Brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="p-5 space-y-4 animate-pulse">
              <div className="h-48 bg-[#F5F8FC] rounded-xl" />
              <div className="h-4 bg-[#F5F8FC] rounded w-3/4" />
              <div className="h-3 bg-[#F5F8FC] rounded w-1/2" />
              <div className="h-8 bg-[#F5F8FC] rounded" />
            </Card>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-[#E4E8EF]">
          <Package className="w-12 h-12 text-[#6B7A90] mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#002050]">No matching products found</h3>
          <p className="text-xs text-[#6B7A90] mt-1">
            Try adjusting your search keywords, brand selection, or category filters.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((p) => {
            const currentVariantSku = selectedVariants[p.id] || p.variants[0]?.variantSku;
            const currentVariant =
              p.variants.find((v) => v.variantSku === currentVariantSku) || p.variants[0];
            const stock = currentVariant?.availableStock ?? 0;
            const isOutOfStock = stock <= 0;
            const qty = cartQuantities[p.id] || 10;

            return (
              <Card
                key={p.id}
                hoverEffect
                className="overflow-hidden flex flex-col justify-between border-[#E4E8EF] group"
              >
                <div>
                  {/* Image on soft background */}
                  <div className="relative h-48 bg-[#F5F8FC] flex items-center justify-center p-4 border-b border-[#E4E8EF] overflow-hidden">
                    {p.images && p.images[0]?.url ? (
                      <Image
                        src={p.images[0].url}
                        alt={p.name}
                        width={200}
                        height={180}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300 drop-shadow"
                      />
                    ) : (
                      <div className="text-center text-[#6B7A90]">
                        <Package className="w-12 h-12 mx-auto stroke-1" />
                        <span className="text-[11px] font-mono mt-1 block">EYEOPSY LAB</span>
                      </div>
                    )}

                    {p.trialEligible && (
                      <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#1E8E5A] text-white shadow-xs">
                        Trial Eligible
                      </span>
                    )}

                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#002050] text-white">
                      {p.sku}
                    </span>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#6B7A90]">
                      <span className="font-bold text-[#002050] uppercase tracking-wider text-[11px]">
                        {p.brand}
                      </span>
                      <span className="font-mono text-[11px]">GST {p.gstRatePercent}%</span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#002050] group-hover:text-[#F26A21] transition-colors line-clamp-1">
                        {p.name}
                      </h3>
                      {p.tagline && (
                        <p className="text-xs font-semibold text-[#F26A21] mt-0.5 line-clamp-1">
                          {p.tagline}
                        </p>
                      )}
                    </div>

                    {/* Variant Select */}
                    {p.variants.length > 1 && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#2C4868] uppercase tracking-wider">
                          Select Variant / Pack
                        </label>
                        <select
                          value={currentVariantSku}
                          onChange={(e) =>
                            setSelectedVariants((prev) => ({
                              ...prev,
                              [p.id]: e.target.value,
                            }))
                          }
                          className="w-full text-xs font-medium px-2.5 py-1.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#F26A21]"
                        >
                          {p.variants.map((v) => (
                            <option key={v.variantSku} value={v.variantSku}>
                              {v.label} {v.pack ? `(${v.pack})` : ""} - Stock: {v.availableStock}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Pricing in Navy Bold */}
                    <div className="pt-2 border-t border-[#E4E8EF] flex items-baseline justify-between">
                      <div>
                        {currentVariant?.merchantPricePaise !== null && currentVariant?.merchantPricePaise !== undefined ? (
                          <>
                            <div className="text-[10px] uppercase font-bold text-[#2C4868] tracking-wider">
                              Merchant Rate
                            </div>
                            <div className="text-xl font-black text-[#002050]">
                              {formatPaiseToINR(currentVariant.merchantPricePaise)}
                              <span className="text-xs font-medium text-[#6B7A90] ml-1">/ unit</span>
                            </div>
                            <div className="text-xs text-[#6B7A90] line-through">
                              MRP: {formatPaiseToINR(currentVariant.mrpPaise)}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-[10px] uppercase font-bold text-[#2C4868] tracking-wider">
                              Retail Benchmark MRP
                            </div>
                            <div className="text-lg font-bold text-[#002050]">
                              {formatPaiseToINR(currentVariant?.retailPricePaise || currentVariant?.mrpPaise)}
                            </div>
                            <div className="text-[11px] text-[#D98A00] font-bold">
                              KYC required for wholesale rate
                            </div>
                          </>
                        )}
                      </div>

                      {/* Availability Chip */}
                      <div className="text-right">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isOutOfStock
                              ? "bg-[#FEF2F2] text-[#D64545] border border-[#FECACA]"
                              : stock < 50
                              ? "bg-[#FFFBEB] text-[#D98A00] border border-[#FDE68A]"
                              : "bg-[#ECFDF5] text-[#1E8E5A] border border-[#A7F3D0]"
                          }`}
                        >
                          {isOutOfStock ? "Out of Stock" : `${stock} Available`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-4 bg-[#F5F8FC] border-t border-[#E4E8EF] flex items-center gap-2">
                  <Link href={`/merchant/products/${p.slug}`}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="px-2.5 bg-white"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </Link>

                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="number"
                      min={1}
                      value={qty}
                      onChange={(e) =>
                        setCartQuantities((prev) => ({
                          ...prev,
                          [p.id]: Math.max(1, parseInt(e.target.value, 10) || 1),
                        }))
                      }
                      className="w-16 px-2 py-1.5 text-center text-xs font-bold border border-[#E4E8EF] rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#F26A21]"
                      disabled={isOutOfStock}
                    />

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleAddToCart(p)}
                      disabled={isOutOfStock || addingToCart[p.id]}
                      className="flex-1 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      {addingToCart[p.id] ? "Adding..." : "Add to Bulk"}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
