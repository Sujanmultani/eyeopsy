"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMerchantAuth } from "@/lib/useMerchantAuth";
import {
  X,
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
  Clock,
  Phone,
  Mail,
  User,
  MapPin,
  Building2,
  BadgePercent,
  Receipt,
  MessageCircle,
} from "lucide-react";

export interface CheckoutVariant {
  sku: string;
  label: string;
  pack?: string;
  mrp: number;
  retailPrice: number;
  sprayCount?: string;
}

export interface CheckoutProduct {
  id: string;
  name: string;
  brand: string;
  image: string;
  category?: string;
  tagline?: string;
  variants: CheckoutVariant[];
}

interface RetailCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: CheckoutProduct | null;
  initialVariantIndex?: number;
  initialMode?: "single" | "bulk";
}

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

function calculateWholesaleRate(
  mrp: number,
  quantity: number,
  variantLabel: string
): number {
  const is50ml = variantLabel.includes("50");
  const is250ml = variantLabel.includes("250");

  if (is50ml) {
    if (quantity >= 250) return 45;
    if (quantity >= 100) return 52;
    return 58;
  }
  if (is250ml) {
    if (quantity >= 250) return 140;
    if (quantity >= 100) return 160;
    return 180;
  }
  // Standard 100ml
  if (quantity >= 250) return 69;
  if (quantity >= 100) return 79;
  return 88;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as unknown as { Razorpay?: unknown }).Razorpay) {
      return resolve(true);
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RetailCheckoutModal({
  isOpen,
  onClose,
  product,
  initialVariantIndex = 0,
  initialMode = "single",
}: RetailCheckoutModalProps) {
  // Merchant authentication state
  const { isMerchant, user } = useMerchantAuth();

  // 2 Options: "single" product buy OR "bulk" purchase
  // Wholesale bulk purchasing is strictly restricted to authenticated merchants
  const [buyMode, setBuyMode] = useState<"single" | "bulk">("single");
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(initialVariantIndex);
  const [qty, setQty] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    businessName: "",
    gstin: "",
    line1: "",
    landmark: "",
    city: "",
    state: "Gujarat",
    pin: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  // Sync initial state when product or mode opens
  useEffect(() => {
    if (initialVariantIndex !== undefined) {
      setSelectedVariantIndex(initialVariantIndex);
    }
    const mode = (isMerchant && initialMode === "bulk") ? "bulk" : "single";
    setBuyMode(mode);
    setQty(mode === "bulk" ? 50 : 1);
    setPaymentMethod(mode === "bulk" ? "online" : "cod");
    setErrorMessage(null);
    setConfirmedOrder(null);
  }, [product, initialVariantIndex, initialMode, isOpen, isMerchant]);

  // Pre-fill merchant credentials if authenticated
  useEffect(() => {
    if (isMerchant && user) {
      setFormData((prev) => ({
        ...prev,
        businessName: prev.businessName || user.merchant?.businessName || "",
        email: prev.email || user.email || "",
        phone: prev.phone || user.mobile || "",
      }));
    }
  }, [isMerchant, user]);

  const handleModeChange = (mode: "single" | "bulk") => {
    if (mode === "bulk" && !isMerchant) {
      setErrorMessage(
        "Wholesale bulk purchasing (50+ units) requires a verified optical merchant account. Please sign in as a merchant or register your practice to unlock wholesale rates."
      );
      return;
    }
    setErrorMessage(null);
    setBuyMode(mode);
    if (mode === "bulk") {
      if (qty < 50) setQty(50);
      setPaymentMethod("online"); // Enforce advance prepaid payment for wholesale bulk per Section 4.1
    } else {
      if (qty >= 50) setQty(1);
    }
  };

  // Prevent background scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen || !product) return null;

  const activeVariant =
    product.variants[selectedVariantIndex] || product.variants[0] || {
      sku: "LZG-STD-100ML",
      label: "100 ML Daily Practice Spray",
      mrp: 149,
      retailPrice: 149,
      sprayCount: "650+ Sprays",
    };

  // Wholesale bulk pricing is active ONLY when buyer is verified merchant and in bulk mode
  const isBulk = buyMode === "bulk" && isMerchant;

  const singleUnitPrice = activeVariant.retailPrice || activeVariant.mrp || 149;
  const bulkUnitPrice = isMerchant
    ? calculateWholesaleRate(activeVariant.mrp, qty, activeVariant.label)
    : singleUnitPrice;
  const unitPrice = isBulk ? bulkUnitPrice : singleUnitPrice;

  const subtotal = unitPrice * qty;
  const retailComparison = singleUnitPrice * qty;
  const savings = Math.max(0, retailComparison - subtotal);
  const marginPercent = Math.round((savings / retailComparison) * 100);

  const shippingCharge = 0; // FREE Nationwide Express Delivery
  const totalPayable = subtotal + shippingCharge;

  const handleQtyChange = (delta: number) => {
    if (isBulk) {
      setQty((prev) => Math.min(5000, Math.max(50, prev + delta * 10)));
    } else {
      setQty((prev) => Math.min(20, Math.max(1, prev + delta)));
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (formData.name.trim().length < 2) {
      setErrorMessage("Please enter your full contact name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      setErrorMessage("Please enter a valid 10-digit Indian mobile number (e.g., 9876543210).");
      return;
    }
    if (!formData.email.trim() || !formData.email.includes("@")) {
      setErrorMessage("Please enter a valid email address for your order confirmation receipt.");
      return;
    }
    if (isBulk && formData.businessName.trim().length < 2) {
      setErrorMessage("Please enter your Optical Store / Dispensary / Practice Name.");
      return;
    }
    if (
      formData.gstin.trim() &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
        formData.gstin.trim().toUpperCase()
      )
    ) {
      setErrorMessage("Please enter a valid 15-character GSTIN (e.g. 24AAAAA0000A1Z5) or leave it empty.");
      return;
    }
    if (formData.line1.trim().length < 4) {
      setErrorMessage("Please enter your detailed delivery street address / flat number.");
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
    if (buyMode === "bulk" && !isMerchant) {
      setErrorMessage("Wholesale bulk purchases (50+ units) require a verified optical merchant account. Please sign in as a merchant.");
      return;
    }
    if (isBulk && qty < 50) {
      setErrorMessage("Minimum order quantity for Bulk Purchase is 50 bottles.");
      return;
    }
    if (isBulk && paymentMethod === "cod") {
      setErrorMessage("Advance payment is required for bulk wholesale consignments per Section 4.1 of the Merchant Terms.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/orders/retail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          variantSku: activeVariant.sku,
          productName: product.name,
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
            landmark: formData.landmark.trim() || undefined,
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

      // If online payment with Razorpay Order returned, trigger Razorpay modal
      if (paymentMethod === "online" && data.razorpayOrder) {
        const loaded = await loadRazorpayScript();
        if (loaded && typeof window !== "undefined" && (window as any).Razorpay) {
          const options = {
            key: data.razorpayOrder.key,
            amount: data.razorpayOrder.amount,
            currency: data.razorpayOrder.currency,
            name: "EYEOPSY",
            description: `${activeVariant.label} (Qty: ${qty})`,
            image: "/images/eyeopsy-logo.png",
            order_id: data.razorpayOrder.id,
            handler: async function (response: any) {
              try {
                const verifyRes = await fetch("/api/orders/retail/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderId: data.order.id,
                    razorpayOrderId: response.razorpay_order_id,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySignature: response.razorpay_signature,
                  }),
                });
                const verifyData = await verifyRes.json();
                if (verifyRes.ok) {
                  setConfirmedOrder({
                    ...data.order,
                    status: "confirmed",
                    paymentStatus: "paid",
                  });
                } else {
                  setErrorMessage(
                    "Payment verification failed: " +
                      (verifyData.error || "Please contact support.")
                  );
                }
              } catch (verifyErr) {
                console.error("Verification error:", verifyErr);
                setConfirmedOrder(data.order);
              }
            },
            prefill: {
              name: formData.name,
              email: formData.email,
              contact: formData.phone,
            },
            theme: {
              color: "#002050",
            },
            modal: {
              ondismiss: function () {
                setConfirmedOrder(data.order);
              },
            },
          };

          const rzp = new (window as any).Razorpay(options);
          rzp.open();
          return;
        }
      }

      setConfirmedOrder(data.order);
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 lg:p-6 animate-in fade-in duration-200"
    >
      <div onClick={onClose} className="fixed inset-0" aria-hidden="true" />

      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#E4E8EF] overflow-hidden z-10 flex flex-col max-h-[92vh]">
        {/* Header Bar */}
        <div className="bg-[#001738] text-white px-5 sm:px-7 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#F26A21] flex items-center justify-center text-white">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base leading-tight">
                  {confirmedOrder
                    ? "Order Confirmation"
                    : isBulk
                    ? "Dispensary Bulk Purchase"
                    : "Single Product Instant Checkout"}
                </h3>
                <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                  Lab Certified
                </span>
              </div>
              <p className="text-[11px] text-white/70">
                {confirmedOrder
                  ? "Your order has been recorded and scheduled for dispatch"
                  : isBulk
                  ? "Wholesale Tiered Rates &bull; 18% GST Input Credit Invoice"
                  : "Zero Registration Required &bull; Free Nationwide Delivery"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            aria-label="Close checkout"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-6">
          {/* ================= SUCCESS CONFIRMATION STATE ================= */}
          {confirmedOrder ? (
            <div className="space-y-6 text-center py-2 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  {confirmedOrder.orderMode === "bulk" ? "Bulk Wholesale Order Confirmed" : "Single Order Confirmed"}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-[#002050] mt-3">
                  Thank You for Your Order!
                </h2>
                <p className="text-xs sm:text-sm text-[#5E6E82] mt-1 max-w-md mx-auto">
                  Your order has been scheduled for central lab packing and dispatch. We have sent the confirmation receipt and GST invoice to{" "}
                  <strong className="text-[#002050]">{confirmedOrder.customer?.email}</strong>.
                </p>
              </div>

              {/* Order Details Card */}
              <div className="bg-[#FAFBFD] border border-[#E4E8EF] rounded-2xl p-5 text-left space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E4E8EF]">
                  <div>
                    <span className="text-[11px] text-[#6B7A90] uppercase tracking-wider font-semibold block">
                      Order Reference ID
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-[#002050]">
                      {confirmedOrder.orderNo}
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[11px] text-[#6B7A90] uppercase tracking-wider font-semibold block">
                      Payment Status
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        confirmedOrder.paymentStatus === "paid"
                          ? "text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200"
                          : "text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200"
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                      {confirmedOrder.paymentStatus === "paid"
                        ? "Prepaid Online (Verified)"
                        : confirmedOrder.paymentMethod === "cod"
                        ? `Cash on Delivery (₹${confirmedOrder.grandTotal} upon arrival)`
                        : "Payment Pending"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[11px] text-[#6B7A90] uppercase tracking-wider font-semibold block mb-1">
                      Item &amp; Volume
                    </span>
                    <p className="font-bold text-[#002050]">{confirmedOrder.productName}</p>
                    <p className="text-[#5E6E82]">
                      {confirmedOrder.variantLabel} &times; {confirmedOrder.qty} Unit{confirmedOrder.qty > 1 ? "s" : ""}
                    </p>
                    <p className="text-emerald-700 font-semibold mt-1">
                      Rate: ₹{confirmedOrder.unitPrice} / bottle
                    </p>
                  </div>

                  <div>
                    <span className="text-[11px] text-[#6B7A90] uppercase tracking-wider font-semibold block mb-1">
                      Delivery Destination
                    </span>
                    {confirmedOrder.customer?.businessName && (
                      <p className="font-bold text-[#002050]">{confirmedOrder.customer.businessName}</p>
                    )}
                    <p className="text-[#002050] font-medium leading-relaxed">
                      {confirmedOrder.shippingAddress?.line1}
                      {confirmedOrder.shippingAddress?.landmark
                        ? `, Landmark: ${confirmedOrder.shippingAddress.landmark}`
                        : ""}
                      , {confirmedOrder.shippingAddress?.city},{" "}
                      {confirmedOrder.shippingAddress?.state} - {confirmedOrder.shippingAddress?.pin}
                    </p>
                    <p className="text-[#5E6E82] mt-0.5">Phone: +91 {confirmedOrder.customer?.phone}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E8EF] flex items-center justify-between text-xs font-semibold">
                  <div className="flex items-center gap-1.5 text-emerald-600">
                    <Truck className="w-4 h-4" />
                    <span>Estimated Delivery: 3 to 5 Business Days</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#5E6E82] mr-2">Total Amount:</span>
                    <span className="text-base font-bold text-[#002050]">₹{confirmedOrder.grandTotal}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/919909934786?text=${encodeURIComponent(
                    `Hello EYEOPSY! I have placed order #${confirmedOrder.orderNo} for ${confirmedOrder.productName} (${confirmedOrder.qty} units). Please confirm.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Confirm on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#FAFBFD] hover:bg-slate-100 border border-[#E4E8EF] text-[#002050] text-xs font-bold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Order Receipt</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#002050] hover:bg-[#002F6C] text-white text-xs font-bold transition-colors shadow-sm"
                >
                  <span>Continue Browsing</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            /* ================= ACTIVE CHECKOUT FORM ================= */
            <form onSubmit={handleSubmitOrder} className="space-y-6">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* 1. TOP 2-OPTION MODE SELECTOR: SINGLE PRODUCT BUY vs BULK PURCHASE */}
              <div>
                <label className="text-[11px] font-bold text-[#002050] uppercase tracking-wider block mb-2">
                  Choose Purchase Option:
                </label>
                <div className="p-1 rounded-2xl bg-[#001738]/5 border border-[#001738]/10 grid grid-cols-2 gap-1.5">
                  {/* Option 1: Single Product Buy */}
                  <button
                    type="button"
                    onClick={() => handleModeChange("single")}
                    className={`flex items-center gap-2.5 p-3 rounded-xl text-xs font-bold transition-all text-left ${
                      buyMode === "single"
                        ? "bg-[#002050] text-white shadow-md ring-1 ring-[#002050]"
                        : "text-[#44546C] hover:text-[#002050] hover:bg-white/70"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        buyMode === "single" ? "bg-white/20 text-emerald-300" : "bg-[#002050]/10 text-[#002050]"
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block font-black leading-tight">1. Single Product Buy</span>
                      <span className="text-[10px] font-normal opacity-80">1+ Bottles &bull; Retail</span>
                    </div>
                  </button>

                  {/* Option 2: Bulk Purchase */}
                  <button
                    type="button"
                    onClick={() => handleModeChange("bulk")}
                    className={`flex items-center gap-2.5 p-3 rounded-xl text-xs font-bold transition-all text-left ${
                      buyMode === "bulk" && isMerchant
                        ? "bg-[#F26A21] text-white shadow-md ring-1 ring-[#F26A21]"
                        : !isMerchant
                        ? "text-[#44546C] hover:text-[#002050] hover:bg-white/70 opacity-80"
                        : "text-[#44546C] hover:text-[#002050] hover:bg-white/70"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        buyMode === "bulk" && isMerchant
                          ? "bg-white/20 text-white"
                          : "bg-[#F26A21]/10 text-[#F26A21]"
                      }`}
                    >
                      {isMerchant ? <Store className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div>
                      <span className="block font-black leading-tight">
                        {isMerchant ? "2. Bulk Purchase" : "2. Bulk Purchase (Merchant)"}
                      </span>
                      <span className="text-[10px] font-normal opacity-80">
                        {isMerchant ? "50+ Wholesale &bull; Tiers" : "🔒 Sign In to Unlock"}
                      </span>
                    </div>
                  </button>
                </div>

                {!isMerchant && (
                  <p className="text-[11px] text-[#5E6E82] mt-2 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#F26A21] shrink-0" />
                    <span>
                      Wholesale pricing (50+ units) is restricted to verified optical stores.{" "}
                      <Link href="/login" className="text-[#F26A21] font-bold hover:underline">
                        Sign In as Merchant &rarr;
                      </Link>
                    </span>
                  </p>
                )}
              </div>

              {/* Bulk Purchase Benefit Banner (When in Bulk Mode) */}
              {isBulk && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 text-xs flex items-start gap-2.5">
                  <BadgePercent className="w-4 h-4 text-[#F26A21] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-bold text-[#002050] block">
                      Dispensary Wholesale Tier Active
                    </span>
                    <p className="text-[#5E6E82] text-[11px]">
                      50+ Units: ₹88/unit &bull; 100+ Units: ₹79/unit &bull; 250+ Units: ₹69/unit (Tax invoice with HSN 3402 90 99 included for 18% GST Input Credit).
                    </p>
                  </div>
                </div>
              )}

              {/* 2. PRODUCT PREVIEW & BOTTLE SIZE */}
              <div className="p-4 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF] space-y-3.5">
                <div className="flex items-start gap-3.5">
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border border-[#E4E8EF] shrink-0">
                    <Image
                      src={product.image || "/images/lenzglow-hero-pedestal.jpg"}
                      alt={product.name}
                      fill
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                        {product.brand}
                      </span>
                      <span className="text-[10px] font-semibold text-[#8A99AD]">&bull;</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                        {isBulk ? "Wholesale Consignment" : "Retail Unit"}
                      </span>
                    </div>

                    <h4 className="font-black text-sm sm:text-base text-[#002050] truncate mt-0.5">
                      {product.name}
                    </h4>

                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-base sm:text-lg font-black text-[#002050]">
                        ₹{unitPrice}
                        <span className="text-xs font-normal text-[#5E6E82]"> / bottle</span>
                      </span>
                      {isBulk && savings > 0 && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Save {marginPercent}% vs MRP
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Variant Selector */}
                {product.variants.length > 1 && (
                  <div className="pt-2 border-t border-[#E4E8EF]">
                    <span className="text-[11px] font-bold text-[#002050] uppercase tracking-wider block mb-2">
                      Choose Bottle Size:
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {product.variants.map((v, idx) => {
                        const isSelected = idx === selectedVariantIndex;
                        const vSinglePrice = v.retailPrice || v.mrp || 149;
                        const vBulkPrice = calculateWholesaleRate(v.mrp, qty, v.label);
                        const displayPrice = isBulk ? vBulkPrice : vSinglePrice;

                        return (
                          <button
                            key={v.sku}
                            type="button"
                            onClick={() => setSelectedVariantIndex(idx)}
                            className={`p-2.5 rounded-xl border text-left transition-all ${
                              isSelected
                                ? "bg-white border-[#002050] ring-2 ring-[#002050]/20 shadow-xs"
                                : "bg-white/60 hover:bg-white border-[#E4E8EF] text-[#5E6E82]"
                            }`}
                          >
                            <span className="text-[11px] font-bold text-[#002050] block truncate">
                              {v.label}
                            </span>
                            <div className="flex items-center justify-between mt-1 text-[11px]">
                              <span className="font-bold text-[#002050]">₹{displayPrice}</span>
                              {v.sprayCount && (
                                <span className="text-[10px] text-[#8A99AD] truncate">
                                  {v.sprayCount}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity Controls */}
                <div className="pt-2 border-t border-[#E4E8EF] space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#002050] block">
                        Order Quantity (Bottles)
                      </span>
                      <span className="text-[10px] text-[#5E6E82]">
                        {isBulk ? "Wholesale minimum: 50 bottles" : "Retail unit: 1–20 bottles"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(-1)}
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
                        className="w-14 text-center font-bold text-sm text-[#002050] py-1 bg-white border border-[#E4E8EF] rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleQtyChange(1)}
                        disabled={isBulk ? qty >= 5000 : qty >= 20}
                        className="w-8 h-8 rounded-full border border-[#E4E8EF] bg-white text-[#002050] font-bold text-sm flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Bulk Quick Volume Chips */}
                  {isBulk && (
                    <div className="flex items-center gap-1.5 pt-1">
                      {[50, 100, 250, 500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setQty(preset)}
                          className={`flex-1 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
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

              {/* 3. CUSTOMER / BUSINESS DETAILS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#002050] flex items-center gap-1.5">
                    {isBulk ? (
                      <Building2 className="w-3.5 h-3.5 text-[#F26A21]" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-[#F26A21]" />
                    )}
                    <span>{isBulk ? "Optical Dispensary & Contact Details" : "Customer Contact Details"}</span>
                  </h4>
                  <span className="text-[11px] text-[#8A99AD]">Instant website placement</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Business Name (for Bulk mode) */}
                  {isBulk && (
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                        Optical Store / Clinic / Practice Name *
                      </label>
                      <input
                        type="text"
                        name="businessName"
                        required={isBulk}
                        placeholder="e.g. Vision Care Optical &amp; Eye Clinic"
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
                      placeholder="e.g. Rahul Sharma"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                      Mobile Number (for Courier Dispatch updates) *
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
                      Email Address (for Dispatch &amp; Tax Invoice Receipt) *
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

                  {/* GSTIN (for Bulk mode) */}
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

              {/* 4. SHIPPING ADDRESS */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#002050] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F26A21]" />
                  <span>{isBulk ? "Consignment Delivery Address" : "Doorstep Delivery Address"}</span>
                </h4>

                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                      Flat / Shop No., Building &amp; Street Address *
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

                  <div>
                    <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                      Landmark / Area (Optional)
                    </label>
                    <input
                      type="text"
                      name="landmark"
                      placeholder="e.g. Near City Hospital / Opp. Metro Station"
                      value={formData.landmark}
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
                        placeholder="Ahmedabad"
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
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        name="pin"
                        required
                        maxLength={6}
                        placeholder="380001"
                        value={formData.pin}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. PAYMENT METHOD */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#002050] flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#F26A21]" />
                  <span>Select Payment Method</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    onClick={() => {
                      if (!isBulk) setPaymentMethod("cod");
                    }}
                    className={`relative p-3.5 rounded-2xl border flex items-start gap-3 transition-all ${
                      isBulk
                        ? "opacity-50 cursor-not-allowed bg-slate-50 border-[#E4E8EF]"
                        : paymentMethod === "cod"
                        ? "bg-white border-[#002050] ring-2 ring-[#002050]/20 shadow-xs cursor-pointer"
                        : "bg-[#FAFBFD] border-[#E4E8EF] hover:bg-white text-[#5E6E82] cursor-pointer"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      disabled={isBulk}
                      checked={paymentMethod === "cod"}
                      onChange={() => {
                        if (!isBulk) setPaymentMethod("cod");
                      }}
                      className="mt-0.5 accent-[#002050]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-bold text-[#002050]">
                          Cash on Delivery (COD)
                        </span>
                        {isBulk ? (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded-full border border-amber-200">
                            Retail Only
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200">
                            Available
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5E6E82] mt-1 leading-snug">
                        {isBulk
                          ? "Unavailable for wholesale orders. Section 4.1 requires 100% advance payment."
                          : "Pay cash or scan UPI directly to courier upon arrival. Zero advance fee."}
                      </p>
                    </div>
                  </label>

                  <label
                    onClick={() => setPaymentMethod("online")}
                    className={`relative p-3.5 rounded-2xl border cursor-pointer flex items-start gap-3 transition-all ${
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
                          Online Payment / UPI / Net Banking
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5E6E82] mt-1 leading-snug">
                        Instant secure checkout with Google Pay, PhonePe, Paytm, or Card.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* 6. PRICING BREAKDOWN */}
              <div className="bg-[#FAFBFD] border border-[#E4E8EF] rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex justify-between text-[#5E6E82]">
                  <span>
                    Item Rate ({qty} &times; ₹{unitPrice})
                  </span>
                  <span className="font-semibold text-[#002050]">₹{subtotal}</span>
                </div>
                {isBulk && savings > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Wholesale Bulk Discount ({marginPercent}% Off MRP)</span>
                    <span>-₹{savings}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5E6E82]">
                  <span>Nationwide Courier Dispatch</span>
                  <span className="font-bold text-emerald-600">FREE</span>
                </div>
                <div className="flex justify-between text-[#5E6E82]">
                  <span>18% GST (HSN 3402 90 99)</span>
                  <span className="text-[#8A99AD]">Included in Price</span>
                </div>
                <div className="pt-2 border-t border-[#E4E8EF] flex justify-between items-center text-sm font-black text-[#002050]">
                  <span>Total Amount Payable</span>
                  <span className="text-base sm:text-lg text-[#002050]">₹{totalPayable}</span>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-[#5E6E82]">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>100% AR Safe</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>24h Dispatch</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5 text-[#F26A21]" />
                  <span>Transit Guarantee</span>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full text-white font-bold text-sm tracking-wide transition-all shadow-md active:scale-[0.99] cursor-pointer ${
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
                        : `Pay & Confirm ${isBulk ? "Bulk Order" : "Order"} — ₹${totalPayable}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
