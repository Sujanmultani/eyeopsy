"use client";

import { useEffect, useState } from "react";
import {
  Package,
  ShoppingCart,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ShieldCheck,
  Loader2,
  RefreshCw,
  Zap,
} from "lucide-react";

interface OrderRules {
  requiredMinQty: number;
  isFirstOrder: boolean;
  minQtyScope: "cart_total" | "per_product";
  currentCartQty: number;
}

interface CartItem {
  id: string;
  name: string;
  category: string;
  variant: string;
  unitPricePaise: number;
  quantity: number;
}

const DEFAULT_SAMPLE_PRODUCTS: CartItem[] = [
  {
    id: "prod-lens-sv-156",
    name: "Single Vision 1.56 Anti-Reflective Lens",
    category: "Lenses",
    variant: "Clear / Green EMI Coating",
    unitPricePaise: 35000, // Rs 350.00
    quantity: 50,
  },
  {
    id: "prod-lens-blue-161",
    name: "Blue-Cut Hydrophobic 1.61 Hi-Index Lens",
    category: "Lenses",
    variant: "UV420 Blue Block",
    unitPricePaise: 75000, // Rs 750.00
    quantity: 0,
  },
  {
    id: "prod-cloth-microfiber",
    name: "LENZGLOW Microfiber Optical Wipes (Pack of 50)",
    category: "Accessories",
    variant: "Lint-free 220 GSM",
    unitPricePaise: 4500, // Rs 45.00
    quantity: 0,
  },
];

export default function BulkOrderCartPage() {
  const [rules, setRules] = useState<OrderRules | null>(null);
  const [loadingRules, setLoadingRules] = useState(true);
  const [items, setItems] = useState<CartItem[]>(DEFAULT_SAMPLE_PRODUCTS);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<{
    message: string;
    code?: string;
    required?: number;
    current?: number;
  } | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    orderId: string;
    message: string;
  } | null>(null);

  // Fetch server order rules
  async function fetchRules() {
    setLoadingRules(true);
    try {
      const res = await fetch("/api/merchant/order-rules");
      if (!res.ok) throw new Error("Failed to load order rules");
      const data: OrderRules = await res.json();
      setRules(data);

      // Default the primary item's quantity to requiredMinQty
      setItems((prev) =>
        prev.map((item, idx) =>
          idx === 0 ? { ...item, quantity: data.requiredMinQty } : item
        )
      );
    } catch {
      // Fallback defaults
      setRules({
        requiredMinQty: 50,
        isFirstOrder: true,
        minQtyScope: "cart_total",
        currentCartQty: 0,
      });
    } finally {
      setLoadingRules(false);
    }
  }

  useEffect(() => {
    fetchRules();
  }, []);

  // Compute live cart totals
  const totalQuantity = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const requiredMin = rules?.requiredMinQty ?? 50;
  const isFirstOrder = rules?.isFirstOrder ?? true;
  const scope = rules?.minQtyScope ?? "cart_total";

  // Check if minimum criteria is met
  const isScopePerProduct = scope === "per_product";
  const meetsMinCriteria = isScopePerProduct
    ? items.filter((i) => i.quantity > 0).length > 0 &&
      items.filter((i) => i.quantity > 0).every((i) => i.quantity >= requiredMin)
    : totalQuantity >= requiredMin;

  const progressPercent = Math.min(100, Math.round((totalQuantity / requiredMin) * 100));

  function updateQuantity(id: string, delta: number) {
    setServerError(null);
    setOrderSuccess(null);
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const next = Math.max(0, item.quantity + delta);
          return { ...item, quantity: next };
        }
        return item;
      })
    );
  }

  function setDirectQuantity(id: string, val: number) {
    setServerError(null);
    setOrderSuccess(null);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: Math.max(0, val) } : item))
    );
  }

  // Handle Order Submit
  async function handleProceedToOrder() {
    setServerError(null);
    setOrderSuccess(null);
    setSubmitting(true);

    const activeLines = items
      .filter((i) => i.quantity > 0)
      .map((i) => ({
        productId: i.id,
        name: i.name,
        quantity: i.quantity,
        unitPricePaise: i.unitPricePaise,
      }));

    try {
      const res = await fetch("/api/merchant/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: activeLines }),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError({
          message: data.error || "Order validation failed",
          code: data.code,
          required: data.required,
          current: data.current,
        });
        return;
      }

      setOrderSuccess({
        orderId: data.orderId,
        message: data.message,
      });
    } catch (err: unknown) {
      const e = err as Error;
      setServerError({ message: e.message || "Failed to submit order" });
    } finally {
      setSubmitting(false);
    }
  }

  // Security Demonstration: Simulate tampered API call with qty=1
  async function handleSimulateTamperedCall() {
    setServerError(null);
    setOrderSuccess(null);
    setSubmitting(true);

    try {
      // Intentionally bypassed frontend check sending qty=1
      const res = await fetch("/api/merchant/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: [{ productId: "tampered-item", name: "Tampered Lens", quantity: 1 }],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError({
          message: `[Security Test 422]: ${data.error}`,
          code: data.code,
          required: data.required,
          current: data.current,
        });
      } else {
        alert("Unexpected success");
      }
    } catch (err: unknown) {
      const e = err as Error;
      setServerError({ message: e.message });
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingRules) {
    return (
      <div className="p-12 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2A5B]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0B2A5B] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#F26A21]" />
            Wholesale Bulk Orders Cart
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            B2B Optical purchasing with mandatory quantity minimums.
          </p>
        </div>

        {/* Test simulation button */}
        <button
          onClick={handleSimulateTamperedCall}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[11px] font-semibold text-amber-900 transition-colors"
          title="Sends quantity=1 to server API to verify 422 HTTP rejection"
        >
          <Zap className="w-3.5 h-3.5 text-amber-600" />
          <span>Test Tampered API (Qty = 1)</span>
        </button>
      </div>

      {/* Progress Banner */}
      <div
        className={`rounded-2xl p-5 border transition-all ${
          meetsMinCriteria
            ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
            : "bg-orange-50/80 border-orange-200 text-orange-950"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/70 border border-current">
                {isFirstOrder ? "Pehla order: minimum 50 units" : "Repeat order: minimum 100 units"}
              </span>
              <span className="text-xs font-medium opacity-80">
                Scope: {scope === "per_product" ? "Per Product Line" : "Cart Total Aggregate"}
              </span>
            </div>
            <p className="text-sm font-semibold">
              {meetsMinCriteria ? (
                <span className="text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Wholesale minimum quantity criteria satisfied! Ready to proceed.
                </span>
              ) : (
                <span className="text-orange-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#F26A21]" />
                  Add {Math.max(0, requiredMin - totalQuantity)} more units to meet the minimum required for this order.
                </span>
              )}
            </p>
          </div>

          <div className="text-right sm:min-w-[140px]">
            <div className="text-xs text-slate-500 font-medium">Cart Total Quantity</div>
            <div className="text-2xl font-black font-mono">
              {totalQuantity}{" "}
              <span className="text-xs font-normal text-slate-500">/ {requiredMin} min</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              meetsMinCriteria ? "bg-emerald-600" : "bg-[#F26A21]"
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Server Error Message Alert (422) */}
      {serverError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold block text-sm">
              Server Rejection (HTTP 422 - {serverError.code || "MIN_QTY_NOT_MET"})
            </span>
            <p className="text-red-800">{serverError.message}</p>
            {serverError.required !== undefined && (
              <p className="font-mono text-[11px] text-red-600">
                Enforced by server: Required = {serverError.required} units | Current Cart = {serverError.current} units
              </p>
            )}
          </div>
        </div>
      )}

      {/* Order Success Screen */}
      {orderSuccess && (
        <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold">Order Initialized Successfully!</h3>
          </div>
          <p className="text-xs text-emerald-800">{orderSuccess.message}</p>
          <div className="p-3 bg-white rounded-xl border border-emerald-200 font-mono text-xs">
            <strong>Order Reference ID:</strong> {orderSuccess.orderId}
          </div>
          <p className="text-[11px] text-emerald-700">
            Next milestone will connect live Razorpay payment capture to advance order status.
          </p>
        </div>
      )}

      {/* Cart Items Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0B2A5B] flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-[#F26A21]" />
            Cart Line Items
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            {items.filter((i) => i.quantity > 0).length} active items
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const isZero = item.quantity === 0;
            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  isZero ? "opacity-60 bg-slate-50/50" : ""
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{item.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                      {item.category}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">{item.variant}</div>
                  <div className="text-xs font-mono text-[#0B2A5B] font-semibold">
                    ₹{(item.unitPricePaise / 100).toFixed(2)} / unit (excl. GST)
                  </div>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -10)}
                      className="p-2 hover:bg-slate-100 text-slate-600 active:bg-slate-200"
                      title="Decrease by 10"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      value={item.quantity}
                      onChange={(e) => setDirectQuantity(item.id, parseInt(e.target.value, 10) || 0)}
                      className="w-20 text-center text-sm font-bold font-mono py-1.5 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 10)}
                      className="p-2 hover:bg-slate-100 text-slate-600 active:bg-slate-200"
                      title="Increase by 10"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {item.quantity > 0 && (
                    <button
                      onClick={() => setDirectQuantity(item.id, 0)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      title="Remove from cart"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Checkout Bar */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            {!meetsMinCriteria ? (
              <span className="text-orange-700 font-medium">
                • Minimum order quantity of <strong>{requiredMin} units</strong> must be satisfied to place order.
              </span>
            ) : (
              <span className="text-emerald-700 font-medium">
                ✓ Ready to proceed. Order meets wholesale MOQ threshold.
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleProceedToOrder}
              disabled={!meetsMinCriteria || submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0B2A5B] hover:bg-[#071C3D] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#F26A21]" />
              )}
              <span>Proceed to Order ({totalQuantity} Units)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
