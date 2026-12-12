"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  Search,
  Package,
  Truck,
  FileDown,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShoppingBag,
} from "lucide-react";

interface TrackedOrder {
  id: string;
  orderNo: string;
  orderType: string;
  status: string;
  paymentStatus: string;
  grandTotalPaise: number;
  lines: Array<{
    name: string;
    variantSku: string;
    qty: number;
    unitPricePaise: number;
    lineTotalPaise: number;
  }>;
  customer: {
    name: string;
    email: string;
    businessName?: string;
  } | null;
  shippingAddress: {
    line1: string;
    landmark?: string;
    city: string;
    state: string;
    pin: string;
  } | null;
  statusHistory: Array<{
    status: string;
    at: string;
    note?: string;
  }>;
  invoice: {
    id: string;
    invoiceNo: string;
  } | null;
  shipment: {
    courier: string;
    awb: string;
    trackingUrl?: string;
    status: string;
    shippedAt?: string;
    deliveredAt?: string;
  } | null;
  createdAt: string;
}

export default function OrdersTrackingPage() {
  const [orderNo, setOrderNo] = useState("");
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSessionOrders() {
      try {
        const res = await fetch("/api/orders/track", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setAuthenticated(Boolean(data.authenticated));
            setUserEmail(data.userEmail || null);
            setOrders(data.orders || []);
          }
        }
      } catch {
        // Guest user
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSessionOrders();
    return () => {
      active = false;
    };
  }, []);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSearching(true);
    setHasSearched(true);

    try {
      const params = new URLSearchParams({
        orderNo: orderNo.trim().toUpperCase(),
        email: email.trim().toLowerCase(),
      });
      const res = await fetch(`/api/orders/track?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to find matching order.");
        return;
      }
      setOrders(data.orders || []);
    } catch {
      setError("Network error while looking up order.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F26A21]">
              ORDER TRACKING &amp; INVOICES
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight">
              Track Your EYEOPSY Order
            </h1>
            <p className="text-xs sm:text-sm text-[#5E6E82]">
              {authenticated && userEmail
                ? `Signed in as ${userEmail}. Viewing your recent orders below, or look up any order by number and email.`
                : "Enter your Order Number and Email Address used at checkout to check live dispatch status and download your GST invoice."}
            </p>
          </div>

          {/* Lookup Form */}
          <form
            onSubmit={handleLookup}
            className="p-5 sm:p-6 rounded-3xl bg-white border border-[#E4E8EF] shadow-sm grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <div className="md:col-span-5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#002050] mb-1.5">
                Order Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. EOP-RET-20261212-0001"
                value={orderNo}
                onChange={(e) => setOrderNo(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF] text-xs font-mono font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </div>

            <div className="md:col-span-5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#002050] mb-1.5">
                Checkout Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="customer@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF] text-xs font-semibold text-[#002050] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={searching}
                className="w-full py-2.5 px-4 rounded-xl bg-[#002050] hover:bg-[#003882] text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {searching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Track</span>
              </button>
            </div>
          </form>

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Results */}
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-40 bg-white border border-[#E4E8EF] rounded-3xl" />
            </div>
          ) : orders.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#E4E8EF] text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF] flex items-center justify-center mx-auto text-[#002050]">
                <Package className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-black text-[#002050]">
                {hasSearched ? "No Matching Order Found" : "Ready to Track Your Order"}
              </h2>
              <p className="text-xs text-[#6B7A90] max-w-md mx-auto">
                {hasSearched
                  ? "Double-check your Order Number (e.g. EOP-RET-...) and the exact email used during checkout."
                  : "Enter your Order Number and Email above, or sign in to view your account order history."}
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#002050] text-white text-xs font-bold"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Browse Products</span>
                </Link>
                {!authenticated && (
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E4E8EF] text-[#002050] text-xs font-bold hover:bg-[#F5F8FC]"
                  >
                    <span>Sign In</span>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const lookupParams =
                  orderNo && email
                    ? `?orderNo=${encodeURIComponent(order.orderNo)}&email=${encodeURIComponent(
                        order.customer?.email || email
                      )}`
                    : "";

                return (
                  <div
                    key={order.id}
                    className="p-6 sm:p-7 rounded-3xl bg-white border border-[#E4E8EF] shadow-sm space-y-5"
                  >
                    {/* Header row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E8EF] pb-4">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono font-black text-base text-[#002050]">
                            {order.orderNo}
                          </span>
                          <StatusChip status={order.status.toUpperCase()} size="sm" />
                          <StatusChip status={order.paymentStatus.toUpperCase()} size="sm" />
                        </div>
                        <p className="text-[11px] text-[#6B7A90] mt-1">
                          Placed on{" "}
                          {new Date(order.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-[#6B7A90] block">
                            Total Paid
                          </span>
                          <span className="text-lg font-black text-[#002050]">
                            ₹{(order.grandTotalPaise / 100).toFixed(2)}
                          </span>
                        </div>

                        {order.invoice && (
                          <a
                            href={`/api/orders/invoice/${order.invoice.id}/pdf${lookupParams}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold transition shadow-xs"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>GST Invoice</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Items + Address + Shipment */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                      <div className="space-y-2.5">
                        <h3 className="font-extrabold uppercase tracking-wider text-[#002050] text-[11px]">
                          Ordered Items
                        </h3>
                        {order.lines.map((line, i) => (
                          <div
                            key={i}
                            className="p-3 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF] flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="font-bold text-[#002050]">{line.name}</div>
                              <div className="text-[11px] text-[#6B7A90] font-mono">
                                SKU: {line.variantSku} • Qty: {line.qty}
                              </div>
                            </div>
                            <div className="font-black text-[#002050]">
                              ₹{(line.lineTotalPaise / 100).toFixed(2)}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-3">
                        {order.shippingAddress && (
                          <div className="p-3.5 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF] space-y-1">
                            <div className="flex items-center gap-1.5 font-extrabold text-[#002050] text-[11px] uppercase tracking-wider">
                              <MapPin className="w-3.5 h-3.5 text-[#F26A21]" />
                              <span>Delivery Address</span>
                            </div>
                            <p className="text-[#44546C] font-medium">
                              {order.shippingAddress.line1}
                              {order.shippingAddress.landmark
                                ? `, ${order.shippingAddress.landmark}`
                                : ""}
                              <br />
                              {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
                              {order.shippingAddress.pin}
                            </p>
                          </div>
                        )}

                        {order.shipment && (
                          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                            <div className="flex items-center gap-1.5 font-extrabold text-emerald-900 text-[11px] uppercase tracking-wider">
                              <Truck className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Courier Tracking</span>
                            </div>
                            <p className="text-emerald-900 font-semibold">
                              {order.shipment.courier} — AWB:{" "}
                              <span className="font-mono">{order.shipment.awb}</span>
                            </p>
                            {order.shipment.trackingUrl && (
                              <a
                                href={order.shipment.trackingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-bold text-[#F26A21] hover:underline inline-block"
                              >
                                Track Courier Shipment &rarr;
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Timeline */}
                    {order.statusHistory && order.statusHistory.length > 0 && (
                      <div className="pt-2 border-t border-[#E4E8EF] space-y-2">
                        <h3 className="font-extrabold uppercase tracking-wider text-[#002050] text-[11px] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#F26A21]" />
                          <span>Order Timeline</span>
                        </h3>
                        <div className="space-y-2">
                          {order.statusHistory.map((h, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2.5 text-xs text-[#44546C]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1E8E5A] mt-0.5 flex-shrink-0" />
                              <div>
                                <span className="font-bold text-[#002050] uppercase">
                                  {h.status.replace(/_/g, " ")}
                                </span>{" "}
                                <span className="text-[11px] text-[#6B7A90]">
                                  ({new Date(h.at).toLocaleString("en-IN")})
                                </span>
                                {h.note && <p className="text-[11px] text-[#5E6E82]">{h.note}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
