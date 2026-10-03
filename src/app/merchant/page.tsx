"use client";

import { useEffect, useState } from "react";
import { Sparkles, Package, FileText, ShoppingBag, Receipt, ArrowRight } from "lucide-react";

interface MerchantData {
  businessName: string;
  merchantCode: string;
  trialUsed: boolean;
}

export default function MerchantHomePage() {
  const [merchant, setMerchant] = useState<MerchantData | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        if (data.user?.merchant) {
          setMerchant(data.user.merchant);
        }
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#0B2A5B] to-[#123E84] rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-semibold text-[#F26A21] uppercase tracking-wider block mb-1">
            Verified B2B Partner
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome, {merchant?.businessName || "Retailer Partner"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Merchant Code: <strong className="text-white font-mono">{merchant?.merchantCode || "EOP-MER-..."}</strong>
          </p>
        </div>
      </div>

      {/* Primary Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* LENZGLOW Trial / Order */}
        <div id="lenzglow" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 w-fit rounded-xl bg-orange-50 text-[#F26A21] border border-orange-100 mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#0B2A5B] mb-1">LENZGLOW Order</h3>
            <p className="text-xs text-[#F26A21] font-semibold mb-2">
              {!merchant?.trialUsed ? "10-Bottle Trial Pack Eligible" : "Standard MOQ: 50 bottles"}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Order genuine LENZGLOW Spectacle cleaner bottles in 50ml and 100ml packs.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-400 bg-slate-50 px-2.5 py-1 rounded border">
              Ordering opens in M3
            </span>
          </div>
        </div>

        {/* Bulk Orders */}
        <div id="bulk" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 w-fit rounded-xl bg-blue-50 text-[#0B2A5B] border border-blue-100 mb-4">
              <Package className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#0B2A5B] mb-1">Bulk Purchase</h3>
            <p className="text-xs text-slate-500 mb-2">Direct wholesale optical orders</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Select product variants and place bulk orders with real-time GST calculation and Razorpay payment.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
              MOQ Enabled
            </span>
            <a
              href="/merchant/bulk-orders"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2A5B] hover:text-[#F26A21]"
            >
              <span>Bulk Order Cart</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Quotations */}
        <div id="quotes" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="p-3 w-fit rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 mb-4">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#0B2A5B] mb-1">Price Quotations</h3>
            <p className="text-xs text-slate-500 mb-2">Custom quantities & negotiation</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Request formal quotations for high-volume custom orders directly reviewed by our sales managers.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-400 bg-slate-50 px-2.5 py-1 rounded border">
              Quotes open in Phase 2
            </span>
          </div>
        </div>
      </div>

      {/* Placeholders for coming soon modules */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-[#0B2A5B] uppercase tracking-wider">
          Merchant Navigation Shortcuts
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { label: "Products & Categories", desc: "Catalog browser" },
            { label: "Order History", desc: "Track shipments" },
            { label: "GST Invoices", desc: "Download tax bills" },
            { label: "Support Tickets", desc: "Contact team" },
          ].map((item) => (
            <div key={item.label} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-semibold text-slate-700">{item.label}</div>
              <div className="text-[11px] text-slate-400">{item.desc}</div>
              <div className="mt-2 text-[10px] text-amber-600 font-semibold">Coming soon</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
