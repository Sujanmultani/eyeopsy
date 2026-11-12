"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  FileText,
  ShoppingBag,
  Receipt,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CreditCard,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";

interface MerchantData {
  businessName: string;
  merchantCode: string;
  status: string;
  trialUsed: boolean;
  gstin?: string;
  pan?: string;
}

export default function MerchantHomePage() {
  const [merchant, setMerchant] = useState<MerchantData | null>(null);
  const [stats] = useState({
    openOrders: 0,
    pendingQuotes: 0,
    outstanding: 0,
  });

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (data.user?.merchant) {
            setMerchant(data.user.merchant);
          }
        }
      } catch {
        // fallback
      }
    }
    load();
  }, []);

  const actionCards = [
    {
      title: "Bulk Order Cart",
      subtitle: "Direct wholesale purchase",
      description: "Order frames, lenses, and accessories in bulk with automatic tiered pricing and instant GST invoicing.",
      href: "/merchant/bulk-orders",
      icon: Package,
      actionText: "Open Order Cart",
      tag: "MOQ Active",
    },
    {
      title: "Request Quotation",
      subtitle: "Custom volume negotiation",
      description: "Request custom volume discounts and institutional pricing reviewed directly by our sales directors.",
      href: "/merchant/quotations",
      icon: FileText,
      actionText: "Request Quote",
      tag: "Instant Review",
    },
    {
      title: "My Orders",
      subtitle: "Real-time tracking & history",
      description: "Monitor order production, dispatch, courier tracking, and payment reservation timers.",
      href: "/merchant/orders",
      icon: ShoppingBag,
      actionText: "View Orders",
      tag: "Live Tracking",
    },
    {
      title: "Tax Invoices",
      subtitle: "Download official GST bills",
      description: "Access and download compliant GST invoices, credit notes, and dispatch proofs for your accounting.",
      href: "/merchant/invoices",
      icon: Receipt,
      actionText: "View Invoices",
      tag: "Tax Compliant",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome Banner */}
      <div className="bg-[#002050] text-white rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-[0_8px_24px_rgba(0,32,80,0.12)]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21]">
                PARTNER PORTAL
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#1E8E5A]/20 text-[#34D399] border border-[#1E8E5A]/40">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Partner</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Welcome, {merchant?.businessName || "Valued Optical Partner"}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-2">
              <span>Merchant Code:</span>
              <span className="font-mono font-bold text-white bg-white/10 px-2 py-0.5 rounded border border-white/20">
                {merchant?.merchantCode || "EOP-MER-ACTIVE"}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/merchant/bulk-orders">
              <Button variant="primary" showArrow>
                Place New Bulk Order
              </Button>
            </Link>
          </div>
        </div>

        {/* Decorative soft glow */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-[#F26A21]/15 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Minimal Summary StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={ShoppingBag}
          label="Open Orders"
          value={stats.openOrders}
          trend={{ label: "In production / transit", positive: true }}
        />
        <StatCard
          icon={FileText}
          label="Pending Quotations"
          value={stats.pendingQuotes}
          trend={{ label: "Awaiting approval", positive: true }}
        />
        <StatCard
          icon={CreditCard}
          label="Outstanding Balance"
          value="₹0.00"
          trend={{ label: "All invoices settled", positive: true }}
        />
      </div>

      {/* 4 Action Cards */}
      <div>
        <div className="mb-4">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2C4868] block">
            QUICK ACTIONS
          </span>
          <h2 className="text-xl font-black text-[#002050] tracking-tight">
            Wholesale <span className="text-[#F26A21]">Operations</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {actionCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card
                key={card.title}
                hoverEffect
                className="flex flex-col justify-between p-5 border-[#E4E8EF] hover:border-[#F26A21]/50"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-full bg-[#F5F8FC] border border-[#E4E4E8] flex items-center justify-center text-[#002050]">
                      <Icon className="w-5 h-5 text-[#002050]" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F5F8FC] text-[#2C4868] border border-[#E4E8EF]">
                      {card.tag}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[#002050]">{card.title}</h3>
                    <p className="text-xs font-semibold text-[#F26A21] mt-0.5">{card.subtitle}</p>
                  </div>

                  <p className="text-xs text-[#6B7A90] leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E4E8EF]">
                  <Link
                    href={card.href}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002050] hover:text-[#F26A21] transition-colors"
                  >
                    <span>{card.actionText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* LENZGLOW Secondary Promo Banner */}
      <Card className="p-6 sm:p-8 bg-gradient-to-r from-[#F5F8FC] to-white border-[#E4E8EF] relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FFF9F5] text-[#F26A21] border border-[#F26A21]/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>FLAGSHIP CLEANER FORMULATION</span>
            </div>

            <h3 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight">
              LENZGLOW & LENZGLOW PLUS
              <span className="block text-[#F26A21] text-lg sm:text-xl font-bold">
                Anti-Static Anti-Fog Optical Cleaners
              </span>
            </h3>

            <p className="text-xs sm:text-sm text-[#44546C] leading-relaxed">
              Stock the clinic-grade lens cleaner chosen by premium opticians. Available in 50ml pocket sprays and 100ml clinic dispensers with custom merchant tier pricing.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link href="/merchant/lenzglow">
                <Button variant="primary" size="sm" showArrow>
                  Order LENZGLOW Bottles
                </Button>
              </Link>
              <Link href="/merchant/products">
                <Button variant="secondary" size="sm">
                  Browse All Products
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="relative w-40 h-40 sm:w-48 sm:h-48 bg-white rounded-2xl p-4 shadow-sm border border-[#E4E8EF] flex items-center justify-center">
              <Image
                src="/images/product-combo.png"
                alt="LENZGLOW Product Family"
                width={160}
                height={160}
                className="object-contain max-h-full max-w-full drop-shadow-md"
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
