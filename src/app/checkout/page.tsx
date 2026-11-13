"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useMerchantAuth } from "@/lib/useMerchantAuth";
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
  Sparkles,
  Printer,
  AlertCircle,
  Phone,
  Mail,
  User,
  MapPin,
  ArrowLeft,
  Building2,
  BadgePercent,
  MessageCircle,
} from "lucide-react";

interface VariantOption {
  sku: string;
  edition: "PEARL" | "MAGIC BLUE" | "LENZ PRO";
  size: "50ml" | "100ml";
  label: string;
  mrp: number;
  retailPrice: number;
  bulk50: number;
  bulk100: number;
  bulk250: number;
  sprayCount: string;
  description: string;
  tag: string;
}

const AVAILABLE_VARIANTS: VariantOption[] = [
  // 1. PEARL (Everyday Edition)
  {
    sku: "LZG-PEARL-50ML",
    edition: "PEARL",
    size: "50ml",
    label: "PEARL Everyday Edition — 50 ml",
    mrp: 120,
    retailPrice: 99,
    bulk50: 75,
    bulk100: 68,
    bulk250: 60,
    sprayCount: "350+ Sprays",
    description: "Everyday pocket spray. Safe for AR, photochromic, and blue-cut lenses.",
    tag: "Everyday Edition",
  },
  {
    sku: "LZG-PEARL-100ML",
    edition: "PEARL",
    size: "100ml",
    label: "PEARL Everyday Edition — 100 ml",
    mrp: 150,
    retailPrice: 149,
    bulk50: 90,
    bulk100: 82,
    bulk250: 75,
    sprayCount: "700+ Sprays",
    description: "Daily spectacle care bottle. Ultra-fine streak-free mist.",
    tag: "Everyday Edition",
  },
  // 2. MAGIC BLUE (Everyday Edition)
  {
    sku: "LZG-MBLUE-50ML",
    edition: "MAGIC BLUE",
    size: "50ml",
    label: "MAGIC BLUE Everyday Edition — 50 ml",
    mrp: 120,
    retailPrice: 99,
    bulk50: 75,
    bulk100: 68,
    bulk250: 60,
    sprayCount: "350+ Sprays",
    description: "Convenient pocket choice for regular spectacle lens care routine.",
    tag: "Everyday Edition",
  },
  {
    sku: "LZG-MBLUE-100ML",
    edition: "MAGIC BLUE",
    size: "100ml",
    label: "MAGIC BLUE Everyday Edition — 100 ml",
    mrp: 150,
    retailPrice: 149,
    bulk50: 90,
    bulk100: 82,
    bulk250: 75,
    sprayCount: "700+ Sprays",
    description: "Popular optical practice bottle for clean, bright vision everyday.",
    tag: "Everyday Edition",
  },
  // 3. LENZ PRO (Premium Offering)
  {
    sku: "LZG-PRO-50ML",
    edition: "LENZ PRO",
    size: "50ml",
    label: "LENZ PRO Premium Edition — 50 ml",
    mrp: 150,
    retailPrice: 129,
    bulk50: 85,
    bulk100: 78,
    bulk250: 70,
    sprayCount: "350+ Sprays",
    description: "High-index hydrophobic & oleophobic nano-shield formula.",
    tag: "Premium Offering",
  },
  {
    sku: "LZG-PRO-100ML",
    edition: "LENZ PRO",
    size: "100ml",
    label: "LENZ PRO Premium Edition — 100 ml",
    mrp: 180,
    retailPrice: 179,
    bulk50: 100,
    bulk100: 92,
    bulk250: 85,
    sprayCount: "750+ Sprays",
    description: "Our premium lens-care offering for customers who prefer a premium experience.",
    tag: "Premium Offering",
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

function CheckoutContent() {
  const searchParams = useSearchParams();
  const rawSkuParam = searchParams.get("sku") || searchParams.get("variant") || "LZG-PEARL-100ML";
  const modeParam = searchParams.get("mode") === "bulk" ? "bulk" : "single";

  // Merchant authentication state
  const { isMerchant, user } = useMerchantAuth();

  const [buyMode, setBuyMode] = useState<"single" | "bulk">("single");
  const [selectedSku, setSelectedSku] = useState(rawSkuParam);
  const [editionFilter, setEditionFilter] = useState<string>("ALL");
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

  useEffect(() => {
    if (rawSkuParam) {
      const match = AVAILABLE_VARIANTS.find(
        (v) =>
          v.sku.toLowerCase() === rawSkuParam.toLowerCase() ||
          v.label.toLowerCase().includes(rawSkuParam.toLowerCase())
      );
      if (match) setSelectedSku(match.sku);
    }
  }, [rawSkuParam]);

  // Adjust buyMode based on merchant status
  useEffect(() => {
    const desiredMode = (isMerchant && modeParam === "bulk") ? "bulk" : "single";
    setBuyMode(desiredMode);
    setQty(desiredMode === "bulk" ? 50 : 1);
    setPaymentMethod(desiredMode === "bulk" ? "online" : "cod");
  }, [modeParam, isMerchant]);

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

  // When switching modes, adjust payment method & quantity rules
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

  const activeVariant =
    AVAILABLE_VARIANTS.find((v) => v.sku === selectedSku) || AVAILABLE_VARIANTS[1];

  // Wholesale bulk pricing is active ONLY when buyer is verified merchant and in bulk mode
  const isBulk = buyMode === "bulk" && isMerchant;

  // Calculate unit price based on tiers (only for merchants in bulk mode)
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

  const shippingCharge = 0; // FREE nationwide express dispatch
  const totalPayable = subtotal + shippingCharge;

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const filteredVariants =
    editionFilter === "ALL"
      ? AVAILABLE_VARIANTS
      : AVAILABLE_VARIANTS.filter((v) => v.edition === editionFilter);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (formData.name.trim().length < 2) {
      setErrorMessage("Please enter your full contact name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      setErrorMessage("Please enter a valid 10-digit Indian mobile number (e.g. 9876543210).");
      return;
    }
    if (!formData.email.trim() || !formData.email.includes("@")) {
      setErrorMessage("Please enter a valid email address for your order confirmation receipt.");
      return;
    }
    if (isBulk && formData.businessName.trim().length < 2) {
      setErrorMessage("Please enter your Optical Store / Clinic / Practice Name.");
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
      setErrorMessage("Please enter your detailed delivery address / shop number.");
      return;
    }
    if (!formData.city.trim()) {
      setErrorMessage("Please enter your delivery city.");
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
          variantSku: activeVariant.sku,
          productName: `LENZGLOW™ ${activeVariant.edition}`,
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
                  window.scrollTo({ top: 0, behavior: "smooth" });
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

      // If COD or fallback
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
            <span>Official Platform Checkout</span>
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
                {confirmedOrder.orderMode === "bulk"
                  ? "Bulk Wholesale Order Confirmed"
                  : "Single Order Confirmed"}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#002050] mt-3">
                Thank You! Your Order is Placed.
              </h1>
              <p className="text-xs sm:text-sm text-[#5E6E82] mt-1 max-w-md mx-auto">
                Order details and itemized invoice receipt have been sent to{" "}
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
                    Payment Status
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      confirmedOrder.paymentStatus === "paid"
                        ? "text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200"
                        : "text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200"
                    }`}
                  >
                    {confirmedOrder.paymentStatus === "paid"
                      ? "Paid (Online Verified)"
                      : confirmedOrder.paymentMethod === "cod"
                      ? `Cash on Delivery (₹${confirmedOrder.grandTotal})`
                      : "Pending Payment"}
                  </span>
                </div>
              </div>

              <div className="text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#5E6E82]">Item:</span>
                  <span className="font-bold text-[#002050]">
                    {confirmedOrder.productName} ({confirmedOrder.variantLabel}) &times;{" "}
                    {confirmedOrder.qty}
                  </span>
                </div>
                {confirmedOrder.customer?.businessName && (
                  <div className="flex justify-between">
                    <span className="text-[#5E6E82]">Optical Practice:</span>
                    <span className="font-bold text-[#002050]">
                      {confirmedOrder.customer.businessName}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#5E6E82]">Delivery Address:</span>
                  <span className="font-medium text-[#002050] text-right max-w-xs">
                    {confirmedOrder.shippingAddress?.line1}
                    {confirmedOrder.shippingAddress?.landmark
                      ? `, Landmark: ${confirmedOrder.shippingAddress.landmark}`
                      : ""}
                    , {confirmedOrder.shippingAddress?.city},{" "}
                    {confirmedOrder.shippingAddress?.state} -{" "}
                    {confirmedOrder.shippingAddress?.pin}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5E6E82]">Estimated Delivery:</span>
                  <span className="font-bold text-emerald-600">3 to 5 Business Days</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href={`https://wa.me/919909934786?text=${encodeURIComponent(
                  `Hello EYEOPSY! I have placed order #${confirmedOrder.orderNo} for ${confirmedOrder.productName} (${confirmedOrder.qty} units). Please confirm.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Confirm on WhatsApp</span>
              </a>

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
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#F26A21] bg-white/10 px-2.5 py-0.5 rounded-full">
                  Official Website Checkout
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white mt-2">
                  Complete Your Order
                </h1>
                <p className="text-xs sm:text-sm text-white/70 mt-1">
                  Choose Single Product Buy or Bulk Wholesale Consignment with authentic optical formulations.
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
                        buyMode === "single"
                          ? "bg-white/20 text-emerald-300"
                          : "bg-[#002050]/10 text-[#002050]"
                      }`}
                    >
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="block text-sm font-black leading-tight">
                        1. Single Product Buy
                      </span>
                      <span className="text-[11px] font-normal opacity-80">
                        1–10 Bottles &bull; Retail Single Units
                      </span>
                    </div>
                  </button>

                  {/* Option 2: Bulk Purchase */}
                  <button
                    type="button"
                    onClick={() => handleModeChange("bulk")}
                    className={`flex items-center gap-3 p-4 rounded-xl text-xs font-bold transition-all text-left ${
                      buyMode === "bulk" && isMerchant
                        ? "bg-[#F26A21] text-white shadow-md ring-1 ring-[#F26A21]"
                        : !isMerchant
                        ? "text-[#44546C] hover:text-[#002050] hover:bg-white/80 opacity-80"
                        : "text-[#44546C] hover:text-[#002050] hover:bg-white/80"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        buyMode === "bulk" && isMerchant
                          ? "bg-white/20 text-white"
                          : "bg-[#F26A21]/10 text-[#F26A21]"
                      }`}
                    >
                      {isMerchant ? <Store className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    </div>
                    <div>
                      <span className="block text-sm font-black leading-tight">
                        {isMerchant ? "2. Bulk Purchase (50+)" : "2. Bulk Purchase (Merchant)"}
                      </span>
                      <span className="text-[11px] font-normal opacity-80">
                        {isMerchant
                          ? "Dispensary Tiered Rates \u2022 Advance Prepaid"
                          : "\uD83D\uDD12 Sign In to Unlock Wholesale Rates"}
                      </span>
                    </div>
                  </button>
                </div>

                {!isMerchant && (
                  <div className="p-3.5 rounded-xl bg-orange-50/80 border border-orange-200 text-xs text-[#002050] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mt-3">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#F26A21] shrink-0" />
                      <span>
                        Wholesale volume pricing (50+ units) is restricted to verified optical stores &amp; clinics.
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href="/login?redirect=/checkout?mode=bulk"
                        className="px-3 py-1 rounded-full bg-[#002050] hover:bg-[#002F6C] text-white font-bold text-xs transition-colors"
                      >
                        Sign In as Merchant
                      </Link>
                      <Link
                        href="/merchant/signup"
                        className="px-3 py-1 rounded-full bg-white hover:bg-slate-50 border border-orange-300 text-[#002050] font-bold text-xs transition-colors"
                      >
                        Register
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Bulk Banner */}
              {isBulk && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 text-xs flex items-start gap-3">
                  <BadgePercent className="w-5 h-5 text-[#F26A21] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#002050] text-sm block">
                      Wholesale Batch Rates Active (50+ Units)
                    </span>
                    <p className="text-[#5E6E82] text-xs mt-0.5 leading-relaxed">
                      Wholesale pricing automatically scales by volume (50+, 100+, 250+ units).
                      Includes 18% GST Input Tax Credit itemized invoices.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 1: Formulation Edition & Size Selection */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#002050] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#F26A21]" />
                    <span>1. Select LENZGLOW™ Edition &amp; Size</span>
                  </h3>

                  {/* Filter chips */}
                  <div className="flex items-center gap-1 bg-[#F1F5FA] p-1 rounded-xl text-[11px] font-bold">
                    {(["ALL", "PEARL", "MAGIC BLUE", "LENZ PRO"] as const).map((ed) => (
                      <button
                        key={ed}
                        type="button"
                        onClick={() => setEditionFilter(ed)}
                        className={`px-2.5 py-1 rounded-lg transition-colors ${
                          editionFilter === ed
                            ? "bg-[#002050] text-white"
                            : "text-[#5E6E82] hover:text-[#002050]"
                        }`}
                      >
                        {ed}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredVariants.map((v) => {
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
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#002050]/5 text-[#002050]">
                            {v.edition}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">
                            MRP ₹{v.mrp}
                          </span>
                        </div>

                        <span className="text-xs font-bold text-[#002050] block mt-1">
                          {v.label}
                        </span>

                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="text-base font-black text-[#002050]">
                            ₹{displayPrice}
                            <span className="text-[11px] font-normal text-[#5E6E82]">
                              {" "}
                              / unit
                            </span>
                          </span>
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md font-bold">
                            {v.sprayCount}
                          </span>
                        </div>

                        <p className="text-[11px] text-[#5E6E82] mt-2 line-clamp-2 leading-snug">
                          {v.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Quantity Controls */}
                <div className="mt-4 p-4 rounded-2xl bg-[#F8FAFD] border border-[#E4E8EF] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#002050] block">
                        Order Quantity (Bottles)
                      </span>
                      <span className="text-[11px] text-[#5E6E82]">
                        {isBulk
                          ? "Wholesale batch MOQ: 50 bottles"
                          : "Single buy: 1–20 bottles"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setQty((prev) =>
                            isBulk ? Math.max(50, prev - 10) : Math.max(1, prev - 1)
                          )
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
                          setQty((prev) =>
                            isBulk ? Math.min(5000, prev + 10) : Math.min(20, prev + 1)
                          )
                        }
                        disabled={isBulk ? qty >= 5000 : qty >= 20}
                        className="w-8 h-8 rounded-full border border-[#E4E8EF] bg-white text-[#002050] font-bold text-sm flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Bulk volume preset chips */}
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
                  <span>
                    2. {isBulk ? "Optical Dispensary & Contact Details" : "Customer Contact Details"}
                  </span>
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
                        placeholder="e.g. Vision Care Optical Dispensary"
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
                      placeholder="e.g. Sujan Multani"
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
                        placeholder="9909934786"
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
                      placeholder="contact@example.com"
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
                        placeholder="24AAAAA0000A1Z5"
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
                      placeholder="113P/114, Shiv Society, Mandvi"
                      value={formData.line1}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-[#5E6E82] block mb-1">
                        Nearby Landmark (Optional)
                      </label>
                      <input
                        type="text"
                        name="landmark"
                        placeholder="Near Bus Station / Main Road"
                        value={formData.landmark}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>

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
                        Postal PIN Code *
                      </label>
                      <input
                        type="text"
                        name="pin"
                        required
                        maxLength={6}
                        placeholder="394160"
                        value={formData.pin}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E8EF] bg-[#FAFBFD] text-xs font-medium text-[#002050] placeholder-[#8A99AD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#002050]/20"
                      />
                    </div>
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
                </div>
              </div>

              {/* Step 4: Payment Option */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#002050] mb-3 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#F26A21]" />
                  <span>4. Payment Option</span>
                </h3>

                {isBulk ? (
                  /* B2B Bulk Mode: Advance Prepaid Only */
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                    <div className="flex items-center gap-2 text-[#002050] font-bold">
                      <Lock className="w-4 h-4 text-[#F26A21]" />
                      <span>Prepaid Advance Payment Only (Wholesale Bulk)</span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Per Section 4.1 of the EYEOPSY Merchant Terms, wholesale bulk orders are
                      prepaid only. Cash on Delivery is disabled for 50+ bulk quantities. Pay
                      securely via UPI, Cards, or Net Banking.
                    </p>
                  </div>
                ) : (
                  /* Retail Single Buy: COD vs Online */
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
                            Single Buy
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5E6E82] mt-1">
                          Pay cash or UPI upon courier arrival. Zero advance risk.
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
                          Instant payment via UPI (GPay/PhonePe), Net Banking, or Cards.
                        </p>
                      </div>
                    </label>
                  </div>
                )}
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
                  <span>Nationwide Insured Courier Dispatch</span>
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
                      <span>Processing Your {isBulk ? "Bulk Order" : "Order"}...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>
                        {paymentMethod === "cod"
                          ? `Confirm Order — ₹${totalPayable} (COD)`
                          : `Pay Online & Confirm — ₹${totalPayable}`}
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
