"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPaiseToINR } from "@/lib/format";
import {
  Package,
  ShoppingCart,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Loader2,
  Tag,
  FileText,
  CreditCard,
  TrendingUp,
  Boxes,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { OrderMinProgress } from "@/components/ui/OrderMinProgress";

interface CalculatedLine {
  productId: string;
  variantSku: string;
  name: string;
  sku: string;
  hsn: string;
  qty: number;
  unitPricePaise: number;
  gstRatePercent: number;
  lineSubtotalPaise: number;
  lineGstPaise: number;
  lineTotalPaise: number;
}

interface AppliedOffer {
  offerId: string;
  title: string;
  discountPaise: number;
}

interface CalculatedSummary {
  lines: CalculatedLine[];
  subtotalPaise: number;
  discountPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  gstBreakup: {
    isInterState: boolean;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
  };
  appliedOffers: AppliedOffer[];
  eligibleOfferBands?: Array<{
    minPaise: number;
    maxPaise: number | null;
    offerTitle?: string;
  }>;
}

interface OrderRules {
  requiredMinQty: number;
  isFirstOrder: boolean;
  minQtyScope: "cart_total" | "per_product";
  trialEnabled: boolean;
  trialQty: number;
  isTrialEligible: boolean;
}

export default function BulkOrderCartPage() {
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [rules, setRules] = useState<OrderRules | null>(null);
  const [cartLines, setCartLines] = useState<Array<{ productId: string; variantSku: string; qty: number }>>([]);
  const [calculated, setCalculated] = useState<CalculatedSummary | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<{
    message: string;
    code?: string;
    required?: number;
    current?: number;
  } | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    orderId: string;
    orderNo: string;
    message: string;
  } | null>(null);
  const [requestingQuote, setRequestingQuote] = useState(false);
  const [quotationSuccess, setQuotationSuccess] = useState<{
    quotationId: string;
    quotationNo: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [rulesRes, cartRes] = await Promise.all([
          fetch("/api/merchant/order-rules"),
          fetch("/api/merchant/cart"),
        ]);

        if (rulesRes.ok) {
          const rulesData = await rulesRes.json();
          if (active) {
            setRules(rulesData);
          }
        }

        if (cartRes.ok) {
          const cartData = await cartRes.json();
          if (active) {
            setCartLines(cartData.cart?.lines || []);
            setCalculated(cartData.calculated || null);
          }
        }
      } catch (err) {
        console.error("Cart fetch error:", err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function loadCartAndRules() {
    try {
      setLoading(true);
      const [rulesRes, cartRes] = await Promise.all([
        fetch("/api/merchant/order-rules"),
        fetch("/api/merchant/cart"),
      ]);

      if (rulesRes.ok) {
        const rulesData = await rulesRes.json();
        setRules(rulesData);
      }

      if (cartRes.ok) {
        const cartData = await cartRes.json();
        setCartLines(cartData.cart?.lines || []);
        setCalculated(cartData.calculated || null);
      }
    } catch (err) {
      console.error("Cart fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  async function syncCart(newLines: Array<{ productId: string; variantSku: string; qty: number }>) {
    setUpdating(true);
    setServerError(null);
    try {
      const res = await fetch("/api/merchant/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: newLines }),
      });

      if (res.ok) {
        const data = await res.json();
        setCartLines(data.cart?.lines || []);
        setCalculated(data.calculated || null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  }

  function handleDirectQuantity(productId: string, variantSku: string, val: number) {
    const updated = cartLines
      .map((l) => {
        if (l.productId === productId && l.variantSku === variantSku) {
          return { ...l, qty: Math.max(0, val) };
        }
        return l;
      })
      .filter((l) => l.qty > 0);

    setCartLines(updated);
    syncCart(updated);
  }

  function handleRemoveLine(productId: string, variantSku: string) {
    const updated = cartLines.filter(
      (l) => !(l.productId === productId && l.variantSku === variantSku)
    );
    setCartLines(updated);
    syncCart(updated);
  }

  const totalQuantity = cartLines.reduce((sum, l) => sum + (l.qty || 0), 0);
  const requiredMin = rules?.requiredMinQty ?? 50;
  const isFirstOrder = rules?.isFirstOrder ?? true;
  const isTrialEligible = Boolean(rules?.isTrialEligible && totalQuantity <= (rules?.trialQty || 10));

  const meetsMinCriteria = totalQuantity >= requiredMin || isTrialEligible;

  async function handleProceedToOrder() {
    setServerError(null);
    setOrderSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/merchant/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: cartLines,
          isTrial: isTrialEligible && totalQuantity <= (rules?.trialQty || 10),
        }),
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
        orderId: data.order._id,
        orderNo: data.order.orderNo,
        message: data.message || "Order placed successfully! Stock reserved.",
      });

      setCartLines([]);
      setCalculated(null);
    } catch (err: unknown) {
      const e = err as Error;
      setServerError({ message: e.message || "Failed to submit order" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestQuotation() {
    setServerError(null);
    setQuotationSuccess(null);
    setRequestingQuote(true);

    try {
      const res = await fetch("/api/merchant/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: cartLines,
          remarks: "Quotation requested from Bulk Order cart",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError({ message: data.error || "Failed to request quotation" });
        return;
      }

      setQuotationSuccess({
        quotationId: data.quotation._id,
        quotationNo: data.quotation.quotationNo,
      });
    } catch {
      setServerError({ message: "Network error requesting quotation" });
    } finally {
      setRequestingQuote(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-6xl mx-auto">
        <div className="h-8 bg-[#F5F8FC] rounded w-1/3" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-[#F5F8FC] rounded-2xl" />
          ))}
        </div>
        <div className="h-64 bg-[#F5F8FC] rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      {/* Page Header */}
      <PageHeader
        eyebrow="B2B WHOLESALE PROCUREMENT"
        title="Bulk Order Cart"
        titleAccent="Batch Allocation"
        subtitle="Server-calculated tiered pricing, GST split, and atomic inventory reservation."
        action={
          <Link href="/merchant/products">
            <Button variant="outline" size="sm">
              + Add More Products
            </Button>
          </Link>
        }
      />

      {/* StatCards (items, total qty, estimated subtotal, grand total) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Boxes}
          label="Line Items"
          value={cartLines.length}
          trend={{ label: `${cartLines.length} products selected`, positive: true }}
        />
        <StatCard
          icon={Package}
          label="Total Order Units"
          value={`${totalQuantity} Units`}
          trend={{
            label: meetsMinCriteria ? "MOQ criteria fulfilled" : `${requiredMin - totalQuantity} units needed`,
            positive: meetsMinCriteria,
          }}
        />
        <StatCard
          icon={TrendingUp}
          label="Estimated Subtotal"
          value={formatPaiseToINR(calculated?.subtotalPaise ?? 0)}
          trend={{ label: "Excl. GST & discounts", positive: true }}
        />
        <StatCard
          icon={CreditCard}
          label="Grand Total"
          value={formatPaiseToINR(calculated?.grandTotalPaise ?? 0)}
          trend={{ label: "Tax-inclusive estimate", positive: true }}
        />
      </div>

      {/* Order Success State */}
      {orderSuccess && (
        <Card className="p-8 bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46] space-y-4">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-[#1E8E5A] flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-xl font-black text-[#002050]">
                {orderSuccess.message}
              </h2>
              <p className="text-sm text-[#065F46]">
                Order Number: <span className="font-mono font-bold">{orderSuccess.orderNo}</span>
              </p>
              <p className="text-xs text-[#047857]">
                Your optical stock has been reserved for 30 minutes. Complete payment to initiate packaging.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <Link href="/merchant/orders">
              <Button variant="primary" size="sm">
                View in My Orders
              </Button>
            </Link>
            <button
              onClick={() => {
                setOrderSuccess(null);
                loadCartAndRules();
              }}
              className="text-xs font-bold text-[#2C4868] hover:text-[#002050] px-3 py-2"
            >
              Start New Order
            </button>
          </div>
        </Card>
      )}

      {/* Server Error Alert (Danger Alert) */}
      {serverError && (
        <div className="p-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#D64545] flex-shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-bold text-[#D64545]">Order Validation Error</div>
            <div className="text-xs text-[#991B1B]">{serverError.message}</div>
            {serverError.code === "MIN_QTY_NOT_MET" && (
              <div className="text-xs font-semibold text-[#7F1D1D] mt-1">
                Required minimum: {serverError.required} units | Current in cart: {serverError.current} units.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOQ Progress Bar Banner */}
      <OrderMinProgress
        currentQty={totalQuantity}
        isFirstOrder={isFirstOrder}
        isTrialEligible={isTrialEligible}
      />

      {/* Cart Content Table & Summary */}
      {cartLines.length === 0 ? (
        <Card className="p-16 text-center border-dashed border-[#E4E8EF] space-y-4">
          <ShoppingCart className="w-16 h-16 text-[#6B7A90] mx-auto opacity-50" />
          <div>
            <h3 className="text-lg font-bold text-[#002050]">Your bulk cart is empty</h3>
            <p className="text-xs text-[#6B7A90] mt-1">
              Select LENZGLOW or optical lens batches from the catalogue to get started.
            </p>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/merchant/lenzglow">
              <Button variant="primary" size="sm">
                View LENZGLOW Series
              </Button>
            </Link>
            <Link href="/merchant/products">
              <Button variant="secondary" size="sm">
                Browse Full Catalogue
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Cart Table (2 Columns) */}
          <Card className="lg:col-span-2 overflow-hidden border-[#E4E8EF]">
            <div className="p-5 border-b border-[#E4E8EF] flex items-center justify-between bg-[#F5F8FC]">
              <span className="font-bold text-[#002050] text-sm">
                Cart Items ({cartLines.length})
              </span>
              {updating && (
                <span className="text-xs text-[#F26A21] flex items-center gap-1.5 font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Recalculating totals...
                </span>
              )}
            </div>

            <div className="divide-y divide-[#E4E8EF]">
              {calculated?.lines.map((line) => (
                <div
                  key={`${line.productId}-${line.variantSku}`}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F5F8FC]/50 transition"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold bg-[#F5F8FC] text-[#002050] px-2 py-0.5 rounded border border-[#E4E8EF]">
                        {line.sku}
                      </span>
                      <span className="text-[10px] text-[#6B7A90] font-mono">
                        HSN: {line.hsn}
                      </span>
                      <span className="text-[10px] font-bold text-[#F26A21]">
                        GST {line.gstRatePercent}%
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-[#002050]">{line.name}</h4>
                    <p className="text-xs text-[#6B7A90]">
                      Variant SKU: <span className="font-mono">{line.variantSku}</span>
                    </p>

                    <div className="text-xs font-black text-[#002050] pt-1">
                      {formatPaiseToINR(line.unitPricePaise)}
                      <span className="text-[11px] font-normal text-[#6B7A90]"> / unit</span>
                    </div>
                  </div>

                  {/* Quantity Stepper & Subtotal */}
                  <div className="flex items-center gap-3">
                    <QuantityStepper
                      value={line.qty}
                      min={1}
                      onChange={(newVal) =>
                        handleDirectQuantity(line.productId, line.variantSku, newVal)
                      }
                    />

                    <div className="w-24 text-right">
                      <div className="text-sm font-black text-[#002050]">
                        {formatPaiseToINR(line.lineTotalPaise)}
                      </div>
                      <div className="text-[10px] text-[#6B7A90]">
                        (Incl. {formatPaiseToINR(line.lineGstPaise)} GST)
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveLine(line.productId, line.variantSku)}
                      className="p-2 text-[#6B7A90] hover:text-[#D64545] rounded-lg transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Pricing Summary (Sticky Right Card) */}
          <div className="space-y-4 lg:sticky lg:top-24">
            <Card className="p-6 border-[#E4E8EF] space-y-4">
              <h3 className="text-xs font-bold text-[#2C4868] uppercase tracking-[0.2em] pb-3 border-b border-[#E4E8EF]">
                Order Summary
              </h3>

              <div className="space-y-2.5 text-xs text-[#44546C]">
                <div className="flex justify-between">
                  <span>Total Order Quantity</span>
                  <span className="font-bold text-[#002050]">{totalQuantity} Units</span>
                </div>

                <div className="flex justify-between">
                  <span>Subtotal (Excl. Tax)</span>
                  <span className="font-bold text-[#002050]">
                    {formatPaiseToINR(calculated?.subtotalPaise ?? 0)}
                  </span>
                </div>

                {calculated && calculated.discountPaise > 0 && (
                  <div className="flex justify-between text-[#1E8E5A] font-bold">
                    <span>Offer Discounts</span>
                    <span>-{formatPaiseToINR(calculated.discountPaise)}</span>
                  </div>
                )}

                {/* Applied Offers Soft Chips */}
                {calculated?.appliedOffers && calculated.appliedOffers.length > 0 && (
                  <div className="py-2 border-y border-dashed border-[#E4E8EF] space-y-1.5">
                    {calculated.appliedOffers.map((o) => (
                      <div
                        key={o.offerId}
                        className="flex items-center justify-between text-[11px] text-[#1E8E5A] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#A7F3D0]"
                      >
                        <span className="flex items-center gap-1.5 font-bold">
                          <Tag className="w-3 h-3" />
                          {o.title}
                        </span>
                        <span className="font-bold">-{formatPaiseToINR(o.discountPaise)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* GST Breakup */}
                <div className="space-y-1 pt-2 border-t border-[#E4E8EF]">
                  <div className="flex justify-between">
                    <span>
                      Total GST ({calculated?.gstBreakup?.isInterState ? "IGST" : "CGST + SGST"})
                    </span>
                    <span className="font-bold text-[#002050]">
                      {formatPaiseToINR(calculated?.gstPaise ?? 0)}
                    </span>
                  </div>

                  {calculated?.gstBreakup?.isInterState ? (
                    <div className="flex justify-between text-[10px] text-[#6B7A90] pl-2">
                      <span>Inter-State IGST (100%)</span>
                      <span>{formatPaiseToINR(calculated.gstBreakup.igstPaise)}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-[10px] text-[#6B7A90] pl-2">
                        <span>Intra-State CGST (50%)</span>
                        <span>{formatPaiseToINR(calculated?.gstBreakup?.cgstPaise ?? 0)}</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-[#6B7A90] pl-2">
                        <span>Intra-State SGST (50%)</span>
                        <span>{formatPaiseToINR(calculated?.gstBreakup?.sgstPaise ?? 0)}</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex justify-between">
                  <span>Shipping & Delivery</span>
                  <span className="text-[#1E8E5A] font-bold">Free B2B Transit</span>
                </div>

                {/* Grand Total */}
                <div className="pt-3 border-t border-[#E4E8EF] flex justify-between items-baseline">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-[#2C4868]">
                      Grand Total (INR)
                    </div>
                    <div className="text-2xl font-black text-[#002050]">
                      {formatPaiseToINR(calculated?.grandTotalPaise ?? 0)}
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-[#6B7A90]">
                    {calculated?.grandTotalPaise ?? 0} paise
                  </div>
                </div>
              </div>

              {/* Order Actions */}
              <div className="pt-4 space-y-2.5">
                <Button
                  variant="primary"
                  onClick={handleProceedToOrder}
                  disabled={!meetsMinCriteria || submitting || cartLines.length === 0}
                  className="w-full"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" /> Placing Order...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" /> Proceed to Order
                    </>
                  )}
                </Button>

                {/* Official Quotation Action */}
                <Button
                  variant="secondary"
                  onClick={handleRequestQuotation}
                  disabled={!meetsMinCriteria || requestingQuote || cartLines.length === 0}
                  className="w-full"
                >
                  {requestingQuote ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> Submitting Request...
                    </>
                  ) : (
                    <>
                      <FileText className="w-3.5 h-3.5 mr-2" /> Request Quotation
                    </>
                  )}
                </Button>

                {quotationSuccess && (
                  <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl text-[#065F46] text-xs space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#1E8E5A]" /> Quotation Requested!
                    </div>
                    <p className="text-[11px] text-[#047857]">
                      Request <strong>{quotationSuccess.quotationNo}</strong> has been forwarded to our sales team.
                    </p>
                    <div className="pt-1">
                      <Link
                        href={`/merchant/quotations/${quotationSuccess.quotationId}`}
                        className="text-[11px] font-bold text-[#065F46] underline hover:text-[#002050]"
                      >
                        View Quotation Details &rarr;
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Offer Bands Soft Chips Card */}
            <Card className="p-5 border-[#E4E8EF] space-y-2.5 bg-[#F5F8FC]">
              <div className="text-[10px] font-bold text-[#2C4868] uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#F26A21]" />
                Volume Discount Bands
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-[#E4E8EF]">
                  <span className="text-[#44546C]">Standard Batch: ₹0 - ₹20,000</span>
                  <span className="font-bold text-[#002050]">Regular Rates</span>
                </div>
                <div className="flex justify-between items-center bg-[#FFF9F5] p-2 rounded-lg border border-[#F26A21]/20">
                  <span className="text-[#002050] font-medium">Bulk Tier 1: ₹20,000 - ₹50,000</span>
                  <span className="font-bold text-[#F26A21]">Special Wholesale Band</span>
                </div>
                <div className="flex justify-between items-center bg-[#ECFDF5] p-2 rounded-lg border border-[#A7F3D0]">
                  <span className="text-[#002050] font-medium">Super Wholesale: ₹50,000+</span>
                  <span className="font-bold text-[#1E8E5A]">Max Margin Tier</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
