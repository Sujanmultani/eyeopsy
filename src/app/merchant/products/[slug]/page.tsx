"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatPaiseToINR } from "@/lib/format";
import {
  ArrowLeft,
  Package,
  CheckCircle2,
  Plus,
  Minus,
  ShoppingCart,
  Sparkles,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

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

interface ProductDetail {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  category: { id: string; name: string; slug: string } | null;
  tagline?: string;
  description?: string;
  features: string[];
  images: Array<{ url: string; publicId: string }>;
  variants: Variant[];
  hsn: string;
  gstRatePercent: number;
  trialEligible: boolean;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const router = useRouter();
  const { slug } = use(params);

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedVariantSku, setSelectedVariantSku] = useState<string>("");
  const [qty, setQty] = useState<number>(20);
  const [addingToCart, setAddingToCart] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      try {
        const res = await fetch(`/api/merchant/products/${slug}`);
        if (!res.ok) {
          router.push("/merchant/products");
          return;
        }
        const data = await res.json();
        if (active) {
          setProduct(data.product);
          if (data.product?.variants?.length > 0) {
            setSelectedVariantSku(data.product.variants[0].variantSku);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [slug, router]);

  const activeVariant =
    product?.variants.find((v) => v.variantSku === selectedVariantSku) ||
    product?.variants[0];

  const stock = activeVariant?.availableStock ?? 0;
  const isOutOfStock = stock <= 0;

  async function handleAddToCart() {
    if (!product || !activeVariant || qty <= 0) return;
    setAddingToCart(true);

    try {
      const cartRes = await fetch("/api/merchant/cart");
      const cartData = await cartRes.json();
      const currentLines = cartData.cart?.lines || [];

      const existingIdx = currentLines.findIndex(
        (l: { productId: string; variantSku: string }) =>
          l.productId === product.id && l.variantSku === activeVariant.variantSku
      );

      let updatedLines;
      if (existingIdx >= 0) {
        updatedLines = currentLines.map((l: { productId: string; variantSku: string; qty: number }, i: number) =>
          i === existingIdx ? { ...l, qty: l.qty + qty } : l
        );
      } else {
        updatedLines = [
          ...currentLines,
          { productId: product.id, variantSku: activeVariant.variantSku, qty },
        ];
      }

      const putRes = await fetch("/api/merchant/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: updatedLines }),
      });

      if (putRes.ok) {
        setToast(`Added ${qty} units of ${product.name} to your Bulk Cart`);
        setTimeout(() => setToast(null), 3500);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingToCart(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-5xl mx-auto">
        <div className="h-6 w-32 bg-[#F5F8FC] rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="h-96 bg-[#F5F8FC] rounded-2xl" />
          <div className="space-y-4">
            <div className="h-8 bg-[#F5F8FC] rounded w-3/4" />
            <div className="h-4 bg-[#F5F8FC] rounded w-1/2" />
            <div className="h-24 bg-[#F5F8FC] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-in fade-in duration-300">
      {/* Toast Alert */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#002050] text-white px-5 py-3.5 rounded-2xl shadow-xl border border-white/20 animate-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 text-[#1E8E5A]" />
          <span className="text-sm font-semibold">{toast}</span>
          <Link href="/merchant/bulk-orders">
            <Button variant="primary" size="sm" className="ml-2 py-1 px-3 text-xs">
              View Cart
            </Button>
          </Link>
        </div>
      )}

      {/* Navigation Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/merchant/products"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#2C4868] hover:text-[#002050] transition uppercase tracking-wider"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalogue</span>
        </Link>
        <Link href="/merchant/bulk-orders">
          <Button variant="outline" size="sm">
            <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
            Bulk Cart
          </Button>
        </Link>
      </div>

      {/* Product Detail Card */}
      <Card className="grid grid-cols-1 lg:grid-cols-2 gap-10 p-6 sm:p-10 border-[#E4E8EF]">
        {/* Gallery / Main Image */}
        <div className="flex flex-col items-center justify-center bg-[#F5F8FC] rounded-2xl p-8 border border-[#E4E8EF] min-h-[360px]">
          {product.images && product.images[0]?.url ? (
            <Image
              src={product.images[0].url}
              alt={product.name}
              width={280}
              height={280}
              className="max-h-72 object-contain drop-shadow-md"
              priority
            />
          ) : (
            <div className="text-center text-[#6B7A90]">
              <Package className="w-20 h-20 mx-auto stroke-1 text-[#6B7A90]" />
              <p className="text-xs font-mono mt-3 uppercase tracking-wider">EYEOPSY FORMULATION</p>
            </div>
          )}

          {product.trialEligible && (
            <div className="mt-6 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-[#ECFDF5] text-[#1E8E5A] border border-[#A7F3D0]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Trial Pack Eligible (10 Units Exemption)</span>
            </div>
          )}
        </div>

        {/* Details & Purchase Box */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#6B7A90] mb-1">
              <span className="font-bold text-[#002050] uppercase tracking-wider text-[11px]">
                {product.brand}
              </span>
              <span>•</span>
              <span className="font-mono text-[11px]">SKU: {product.sku}</span>
              <span>•</span>
              <span className="font-mono text-[11px]">HSN: {product.hsn}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
              {product.name}
            </h1>

            {product.tagline && (
              <p className="text-sm font-bold text-[#F26A21] mt-1">
                {product.tagline}
              </p>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <p className="text-xs sm:text-sm text-[#44546C] leading-relaxed">
              {product.description}
            </p>
          )}

          {/* Features */}
          {product.features && product.features.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-[10px] font-bold text-[#2C4868] uppercase tracking-wider">
                Formulation Specifications
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#44546C]">
                {product.features.map((f, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1E8E5A] flex-shrink-0" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Variant Selector */}
          <div className="space-y-2 pt-3 border-t border-[#E4E8EF]">
            <label className="text-[10px] font-bold text-[#2C4868] uppercase tracking-wider block">
              Select Variant Size / Pack:
            </label>
            <div className="grid grid-cols-2 gap-3">
              {product.variants.map((v) => {
                const isSelected = v.variantSku === activeVariant?.variantSku;
                return (
                  <button
                    key={v.variantSku}
                    type="button"
                    onClick={() => setSelectedVariantSku(v.variantSku)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "border-[#F26A21] bg-[#FFF9F5] shadow-xs"
                        : "border-[#E4E8EF] hover:border-[#6B7A90] bg-white"
                    }`}
                  >
                    <div className="text-xs font-bold text-[#002050]">{v.label}</div>
                    <div className="text-[11px] text-[#6B7A90] mt-0.5">
                      {v.pack || "Standard Unit"}
                    </div>
                    <div className="text-xs font-black text-[#002050] mt-1">
                      {v.merchantPricePaise !== null
                        ? formatPaiseToINR(v.merchantPricePaise)
                        : formatPaiseToINR(v.mrpPaise)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pricing & Stock Card */}
          <div className="p-5 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF] space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                {activeVariant?.merchantPricePaise !== null ? (
                  <>
                    <div className="text-[10px] uppercase font-bold text-[#2C4868] tracking-wider">
                      Merchant Rate (Excl. {product.gstRatePercent}% GST)
                    </div>
                    <div className="text-2xl font-black text-[#002050]">
                      {formatPaiseToINR(activeVariant?.merchantPricePaise)}
                      <span className="text-xs font-normal text-[#6B7A90] ml-1">/ unit</span>
                    </div>
                    <div className="text-xs text-[#6B7A90] line-through">
                      MRP: {formatPaiseToINR(activeVariant?.mrpPaise)}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-[10px] uppercase font-bold text-[#2C4868] tracking-wider">
                      Retail Benchmark MRP
                    </div>
                    <div className="text-2xl font-black text-[#002050]">
                      {formatPaiseToINR(activeVariant?.mrpPaise)}
                    </div>
                  </>
                )}
              </div>

              <div className="text-right">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    isOutOfStock
                      ? "bg-[#FEF2F2] text-[#D64545] border border-[#FECACA]"
                      : "bg-[#ECFDF5] text-[#1E8E5A] border border-[#A7F3D0]"
                  }`}
                >
                  {isOutOfStock ? "Out of Stock" : `${stock} Units In Stock`}
                </span>
                <div className="text-[10px] text-[#6B7A90] mt-1 font-mono">
                  SKU: {activeVariant?.variantSku}
                </div>
              </div>
            </div>

            {/* Minimum Order Quantity (MOQ) Note */}
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#E4E8EF] text-[11px] text-[#44546C]">
              <Info className="w-4 h-4 text-[#F26A21] flex-shrink-0" />
              <span>
                <strong>MOQ Rule:</strong> First order minimum 50 units total. Repeat orders minimum 100 units.
              </span>
            </div>

            {/* Quantity Controls & Add to Cart */}
            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center border border-[#E4E8EF] rounded-full bg-white overflow-hidden p-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 10))}
                  disabled={qty <= 1}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#44546C] hover:bg-[#F5F8FC] disabled:opacity-30"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-16 text-center font-bold text-sm text-[#002050] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 10)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#44546C] hover:bg-[#F5F8FC]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <Button
                variant="primary"
                onClick={handleAddToCart}
                disabled={isOutOfStock || addingToCart}
                className="flex-1"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                {addingToCart ? "Adding to Cart..." : `Add ${qty} Units to Order`}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
