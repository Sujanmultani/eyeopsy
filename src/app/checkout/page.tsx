"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  ShoppingBag,
  Store,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Lock,
  ArrowRight,
  CreditCard,
  Banknote,
  RotateCcw,
  Sparkles,
  Printer,
  ChevronRight,
  AlertCircle,
  Phone,
  Mail,
  User,
  MapPin,
  ArrowLeft,
  Building2,
  BadgePercent,
} from "lucide-react";

interface VariantOption {
  sku: string;
  label: string;
  mrp: number;
  retailPrice: number;
  bulk50: number;
  bulk100: number;
  bulk250: number;
  sprayCount: string;
  description: string;
}

const AVAILABLE_VARIANTS: VariantOption[] = [
  {
    sku: "LZG-STD-50ML",
    label: "50 ML Pocket Atomizer",
    mrp: 99,
    retailPrice: 99,
    bulk50: 58,
    bulk100: 52,
    bulk250: 45,
    sprayCount: "300+ Sprays",
    description: "Compact travel & pocket size spray. Fits in spectacle case.",
  },
  {
    sku: "LZG-STD-100ML",
    label: "100 ML Daily Practice Spray",
    mrp: 149,
    retailPrice: 149,
    bulk50: 88,
    bulk100: 79,
    bulk250: 69,
    sprayCount: "650+ Sprays",
    description: "Most popular daily vision care size. Micro-mist atomizer.",
  },
  {
    sku: "LZG-STD-250ML",
    label: "250 ML Dispensary Refill",
    mrp: 299,
    retailPrice: 299,
    bulk50: 180,
    bulk100: 160,
    bulk250: 140,
    sprayCount: "1,600+ Sprays",
    description: "High-capacity clinic & family refill bottle.",
  },
];

const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

function CheckoutContent() {
  const searchParams = useSearchParams();
  const skuParam = searchParams.get("sku") || searchParams.get("variant") || "LZG-STD-100ML";
  const modeParam = searchParams.get("mode") === "bulk" ? "bulk" : "single";

  // 2 options: Single Product Buy vs Bulk Purchase
  const [buyMode, setBuyMode] = useState<"single" | "bulk">(modeParam);
  const [selectedSku, setSelectedSku] = useState(skuParam);
  const [qty, setQty] = useState(modeParam === "bulk" ? 50 : 1);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    businessName: "",
    gstin: "",
    line1: "",
    city: "",
    state: "Gujarat",
    pin: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  useEffect(() => {
    if (skuParam) {
      const match = AVAILABLE_VARIANTS.find(
        (v) => v.sku.toLowerCase() === skuParam.toLowerCase()
      );
      if (match) setSelectedSku(match.sku);
    }
  }, [skuParam]);

  const activeVariant =
    AVAILABLE_VARIANTS.find((v) => v.sku === selectedSku) || AVAILABLE_VARIANTS[1];

  const isBulk = buyMode === "bulk";

  // Calculate pricing based on single vs bulk mode
  let unitPrice = activeVariant.retailPrice;
  if (isBulk) {
    if (qty >= 250) unitPrice = activeVariant.bulk250;
    else if (qty >= 100) unitPrice = activeVariant.bulk100;
    else unitPrice = activeVariant.bulk50;
  }

  const subtotal = unitPrice * qty;
  const retailComparison = activeVariant.retailPrice * qty;
  const savings = Math.max(0, retailComparison - subtotal);
  const marginPercent = Math.round((savings / retailComparison) * 100);

  const shippingCharge = 0;
  const totalPayable = subtotal + shippingCharge;

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleModeChange = (mode: "single" | "bulk") => {
    setBuyMode(mode);
    if (mode === "bulk" && qty < 50) {
      setQty(50);
    } else if (mode === "single" && qty >= 50) {
      setQty(1);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (formData.name.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      setErrorMessage("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!formData.email.trim() || !formData.email.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (isBulk && formData.businessName.trim().length < 2) {
      setErrorMessage("Please enter your Optical Store / Clinic / Practice Name.");
      return;
    }
    if (formData.line1.trim().length < 4) {
      setErrorMessage("Please enter your detailed delivery address.");
      return;
    }
    if (!formData.city.trim()) {
      setErrorMessage("Please enter your city.");
      return;
    }
    if (!/^\d{6}$/.test(formData.pin.trim())) {
      setErrorMessage("Please enter a valid 6-digit postal PIN code.");
      return;
    }
    if (isBulk && qty < 50) {
      setErrorMessage("Minimum order quantity for Bulk Purchase is 50 bottles.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/orders/retail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantSku: activeVariant.sku,
          productName: "LENZGLOW™ Spectacle Lens Cleaner",
          variantLabel: activeVariant.label,
          orderMode: buyMode,
          qty,
          customer: {
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
            businessName: formData.businessName.trim() || undefined,
            gstin: formData.gstin.trim() || undefined,
          },
          shippingAddress: {
            line1: formData.line1.trim(),
            city: formData.city.trim(),
            state: formData.state.trim(),
            pin: formData.pin.trim(),
          },
          paymentMethod,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to place order. Please try again.");
      }

      setConfirmedOrder(data.order);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] text-[#44546C] py-10 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002050] hover:text-[#F26A21] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products</span>
          </Link>

          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Direct Website Checkout</span>
          </span>
        </div>

        {/* ================= ORDER CONFIRMATION VIEW ================= */}
        {confirmedOrder ? (
          <div className="bg-white rounded-3xl border border-[#E4E8EF] shadow-lg p-6 sm:p-10 text-center space-y-6 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {confirmedOrder.orderMode === "bulk" ? "Bulk Wholesale Order Confirmed" : "Single Order Confirmed"}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#002050] mt-3">
                Thank You! Your Order is Placed.
              </h1>
              <p className="text-xs sm:text-sm text-[#5E6E82] mt-1 max-w-md mx-auto">
                Order details and itemized invoice have been sent to{" "}
                <strong className="text-[#002050]">{confirmedOrder.customer?.email}</strong>.
              </p>
            </div>

            <div className="bg-[#FAFBFD] border border-[#E4E8EF] rounded-2xl p-5 text-left space-y-4 max-w-xl mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E4E8EF]">
                <div>
                  <span className="text-[11px] text-[#6B7A90] uppercase tracking-wider font-semibold block">
                    Order Reference
                  </span>
                  <span className="font-mono text-base font-bold text-[#002050]">
                    {confirmedOrder.orderNo}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#6B7A90] uppercase tracking-wider font-semibold block">
                    Payment Method
                  </span>
                  <span className="text-xs font-bold text-emerald-700">
                    {confirmedOrder.paymentMethod === "cod"
                      ? "Cash on Delivery (₹" + confirmedOrder.grandTotal + ")"
                      : "Prepaid Online"}
                  </span>
                </div>
              </div>

              <div className="text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#5E6E82]">Item:</span>
                  <span className="font-bold text-[#002050]">
                    {confirmedOrder.productName} ({confirmedOrder.variantLabel}) &times; {confirmedOrder.qty}
                  </span>
                </div>
                {confirmedOrder.customer?.businessName && (
                  <div className="flex justify-between">
                    <span className="text-[#5E6E82]">Optical Practice:</span>
                    <span className="font-bold text-[#002050]">{confirmedOrder.customer.businessName}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#5E6E82]">Delivery Address:</span>
                  <span className="font-medium text-[#002050] text-right max-w-xs">
                    {confirmedOrder.shippingAddress?.line1}, {confirmedOrder.shippingAddress?.city},{" "}
                    {confirmedOrder.shippingAddress?.state} - {confirmedOrder.shippingAddress?.pin}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5E6E82]">Estimated Delivery:</span>
                  <span className="font-bold text-emerald-600">3 to 5 Business Days</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FAFBFD] hover:bg-slate-100 border border-[#E4E8EF] text-[#002050] text-xs font-bold transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>

              <Link
                href="/products"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#002050] hover:bg-[#002F6C] text-white text-xs font-bold transition-colors shadow-sm"
              >
                <span>Browse More Products</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          /* ================= ACTIVE CHECKOUT FORM ================= */
          <div className="bg-white rounded-3xl border border-[#E4E8EF] shadow-lg overflow-hidden">
            <div className="bg-[#001738] text-white p-6 sm:p-8">
              <div className="max-w-2xl">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/20 px-2.5 py-0.5 rounded-full">
                  Official Website Checkout
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white mt-2">
                  Complete Your Order
                </h1>
                <p className="text-xs sm:text-sm text-white/70 mt-1">
                  Enjoy streak-free lens clarity. Choose Single Product Buy or Bulk Wholesale Consignment.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitOrder} className="p-6 sm:p-8 space-y-8">
              {errorMessage && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* 2-OPTION MODE SELECTOR: SINGLE PRODUCT BUY vs BULK PURCHASE */}
              <div>
                <label className="text-xs font-bold text-[#002050] uppercase tracking-wider block mb-2.5">
                  Choose Buying Option:
                </label>
                <div className="p-1 rounded-2xl bg-[#001738]/5 border border-[#001738]/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Option 1: Single Product Buy */}
                  <button
                    type="button"
                    onClick={() => handleModeChange("single")}
                    className={`flex items-center gap-3 p-4 rounded-xl text-xs font-bold transition-all text-left ${
                      buyMode === "single"
                        ? "bg-[#002050] text-white shadow-md ring-1 ring-[#002050]"
                        : "text-[#44546C] hover:text-[#002050] hover:bg-white/80"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        buyMode === "single" ? "bg-white/20 text-emerald-300" : "bg-[#002050]/10 text-[#002050]"
                      }`}
                    >
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="block text-sm font-black leading-tight">1. Single Product Buy</span>
                      <span className="text-[11px] font-normal opacity-80">1–10 Bottles &bull; Retail</span>
                    </div>
                  </button>

                  {/* Option 2: Bulk Purchase */}
                  <button
                    type="button"
                    onClick={() => handleModeChange("bulk")}
                    className={`flex items-center gap-3 p-4 rounded-xl text-xs font-bold transition-all text-left ${
                      buyMode === "bulk"
                        ? "bg-[#F26A21] text-white shadow-md ring-1 ring-[#F26A21]"
                        : "text-[#44546C] hover:text-[#002050] hover:bg-white/80"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        buyMode === "bulk" ? "bg-white/20 text-white" : "bg-[#F26A21]/10 text-[#F26A21]"
                      }`}
                    >
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="block text-sm font-black leading-tight">2. Bulk Purchase</span>
                      <span className="text-[11px] font-normal opacity-80">50+ Wholesale &bull; Tiered Rates</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Bulk Banner */}
              {isBulk && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 text-xs flex items-start gap-3">
                  <BadgePercent className="w-5 h-5 text-[#F26A21] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#002050] text-sm block">
                      Dispensary Wholesale Rates Active
                    </span>
                    <p className="text-[#5E6E82] text-xs mt-0.5">
                      50+ Units: ₹88/unit &bull; 100+ Units: ₹79/unit &bull; 250+ Units: ₹69/unit. All bulk orders include official GST tax invoices for input credit.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 1: Bottle Selection */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#002050] mb-3 flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-[#F26A21]" />
                  <span>1. Select Formulation Format</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {AVAILABLE_VARIANTS.map((v) => {
                    const isSelected = v.sku === selectedSku;
                    let displayPrice = v.retailPrice;
                    if (isBulk) {
                      if (qty >= 250) displayPrice = v.bulk250;
                      else if (qty >= 100) displayPrice = v.bulk100;
                      else displayPrice = v.bulk50;
                    }

                    return (
                      <button
                        key={v.sku}
                        type="button"
                        onClick={() => setSelectedSku(v.sku)}
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? "bg-white border-[#002050] ring-2 ring-[#002050]/20 shadow-md"
                            : "bg-[#FAFBFD] hover:bg-white border-[#E4E8EF]"
                        }`}
                      >
                        <span className="text-xs font-bold text-[#002050] block">
                          {v.label}
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-base font-black text-[#002050]">
                            ₹{displayPrice}
                            <span className="text-[11px] font-normal text-[#5E6E82]"> / bottle</span>
                          </span>
                          <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded-full font-bold">
                            {v.sprayCount}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5E6E82] mt-2 line-clamp-2">
                          {v.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Quantity */}
                <div className="mt-4 p-4 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#002050] block">
                        Order Quantity (Bottles)
                      </span>
                      <span className="text-[11px] text-[#5E6E82]">
                        {isBulk ? "Wholesale minimum: 50 bottles" : "Single unit: 1–20 bottles"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setQty((prev) => (isBulk ? Math.max(50, prev - 10) : Math.max(1, prev - 1)))
                        }
                        disabled={isBulk ? qty <= 50 : qty <= 1}
                        className="w-8 h-8 rounded-full border border-[#E4E8EF] bg-white text-[#002050] font-bold text-sm flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={isBulk ? 50 : 1}
                        max={isBulk ? 5000 : 20}
                        value={qty}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) setQty(val);
                        }}
                        className="w-16 text-center font-bold text-sm text-[#002050] py-1 bg-white border border-[#E4E8EF] rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setQty((prev) => (isBulk ? Math.min(5000, prev + 10) : Math.min(20, prev + 1)))
                        }
                        disabled={isBulk ? qty >= 5000 : qty >= 20}
                        className="w-8 h-8 rounded-full border border-[#E4E8EF] bg-white text-[#002050] font-bold text-sm flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Bulk volume chips */}
                  {isBulk && (
                    <div className="flex items-center gap-2 pt-1">
                      {[50, 100, 250, 500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setQty(preset)}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                            qty === preset
                              ? "bg-[#F26A21] text-white border-[#F26A21]"
                              : "bg-white text-[#002050] border-[#E4E8EF] hover:bg-slate-50"
                          }`}
                        >
                          {preset} Units
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Contact Information */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#002050] mb-3 flex items-center gap-1.5">
                  {isBulk ? (
                    <Building2 className="w-4 h-4 text-[#F26A21]" />
                  ) : (
                    <User className="w-4 h-4 text-[#F26A21]" />
                  )}
                  <span>2. {isBulk ? "Optical Dispensary & Contact Details" : "Customer Contact Details"}</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {isBulk && (
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                        Optical Store / Clinic / Hospital Name *
                      </label>
                      <input
                        type="text"
                        name="businessName"
                        required={isBulk}
                        placeholder="e.g. Vision Plus Optical Dispensary"
                        value={formData.businessName}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                      {isBulk ? "Contact Person Name *" : "Full Name *"}
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder="e.g. Ramesh Patel"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                      Mobile Number (for Courier updates) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#8A99AD]">
                        +91
                      </span>
                      <input
                        type="tel"
                        name="phone"
                        required
                        maxLength={10}
                        placeholder="9876543210"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="w-full pl-11 pr-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>
                  </div>

                  <div className={isBulk ? "" : "sm:col-span-2"}>
                    <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                      Email Address (for Invoice &amp; Dispatch Receipt) *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="contact@optics.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                    />
                  </div>

                  {isBulk && (
                    <div>
                      <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                        GSTIN (Optional — for 18% Input Tax Credit)
                      </label>
                      <input
                        type="text"
                        name="gstin"
                        maxLength={15}
                        placeholder="24AAACE1234F1Z5"
                        value={formData.gstin}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Step 3: Delivery Address */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#002050] mb-3 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#F26A21]" />
                  <span>3. {isBulk ? "Dispensary Consignment Address" : "Delivery Address"}</span>
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                      Street Address, Shop / Flat / Building No. *
                    </label>
                    <input
                      type="text"
                      name="line1"
                      required
                      placeholder="Shop #12, Market Complex, Station Road"
                      value={formData.line1}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        name="city"
                        required
                        placeholder="Surat"
                        value={formData.city}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                        State *
                      </label>
                      <select
                        name="state"
                        value={formData.state}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20 cursor-pointer"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                        Postal PIN Code *
                      </label>
                      <input
                        type="text"
                        name="pin"
                        required
                        maxLength={6}
                        placeholder="395001"
                        value={formData.pin}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 4: Payment Method */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#002050] mb-3 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#F26A21]" />
                  <span>4. Payment Option</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    onClick={() => setPaymentMethod("cod")}
                    className={`p-4 rounded-2xl border cursor-pointer flex items-start gap-3 transition-all ${
                      paymentMethod === "cod"
                        ? "bg-white border-[#002050] ring-2 ring-[#002050]/20 shadow-xs"
                        : "bg-[#FAFBFD] border-[#E4E8EF] hover:bg-white text-[#5E6E82]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="mt-0.5 accent-[#002050]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-bold text-[#002050]">
                          Cash on Delivery (COD)
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200">
                          Recommended
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5E6E82] mt-1">
                        Pay cash or UPI directly upon courier delivery. Zero advance risk.
                      </p>
                    </div>
                  </label>

                  <label
                    onClick={() => setPaymentMethod("online")}
                    className={`p-4 rounded-2xl border cursor-pointer flex items-start gap-3 transition-all ${
                      paymentMethod === "online"
                        ? "bg-white border-[#002050] ring-2 ring-[#002050]/20 shadow-xs"
                        : "bg-[#FAFBFD] border-[#E4E8EF] hover:bg-white text-[#5E6E82]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online"
                      checked={paymentMethod === "online"}
                      onChange={() => setPaymentMethod("online")}
                      className="mt-0.5 accent-[#002050]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-bold text-[#002050]">
                          Online Payment / UPI
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5E6E82] mt-1">
                        Instant payment via UPI (GPay/PhonePe), Net Banking, Cards.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Order Summary & Submit */}
              <div className="p-5 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF] space-y-3">
                <div className="flex justify-between text-xs text-[#5E6E82]">
                  <span>Item Rate ({qty} &times; ₹{unitPrice})</span>
                  <span className="font-semibold text-[#002050]">₹{subtotal}</span>
                </div>
                {isBulk && savings > 0 && (
                  <div className="flex justify-between text-xs text-emerald-600 font-bold">
                    <span>Wholesale Bulk Discount ({marginPercent}% Off)</span>
                    <span>-₹{savings}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-[#5E6E82]">
                  <span>Nationwide Courier Dispatch</span>
                  <span className="font-bold text-emerald-600">FREE</span>
                </div>
                <div className="flex justify-between text-xs text-[#5E6E82]">
                  <span>18% GST (HSN 3402 90 99)</span>
                  <span className="text-[#8A99AD]">Included in Price</span>
                </div>
                <div className="pt-3 border-t border-[#E4E8EF] flex justify-between items-center text-sm font-black text-[#002050]">
                  <span>Total Amount Payable</span>
                  <span className="text-xl text-[#002050]">₹{totalPayable}</span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full mt-2 inline-flex items-center justify-center gap-2 py-4 px-6 rounded-full text-white font-bold text-sm tracking-wide transition-all shadow-md active:scale-[0.99] cursor-pointer ${
                    isBulk
                      ? "bg-[#F26A21] hover:bg-[#D95612]"
                      : "bg-[#002050] hover:bg-[#002F6C]"
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Placing Your {isBulk ? "Bulk Order" : "Order"}...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>
                        {paymentMethod === "cod"
                          ? `Confirm ${isBulk ? "Bulk Order" : "Order"} — ₹${totalPayable} (COD)`
                          : `Pay Online & Confirm ${isBulk ? "Bulk Order" : "Order"} — ₹${totalPayable}`}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD]">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="min-h-[50vh] flex items-center justify-center">
              <div className="w-8 h-8 border-3 border-[#002050] border-t-transparent rounded-full animate-spin" />
            </div>
          }
        >
          <CheckoutContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
