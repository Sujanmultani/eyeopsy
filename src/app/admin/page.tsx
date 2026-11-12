"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Package,
  CreditCard,
  Archive,
  FileText,
  AlertTriangle,
  RotateCw,
  TrendingUp,
  ArrowRight,
  Ban,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatPaise } from "@/server/lib/indianCurrency";

interface DashboardData {
  pendingVerifications: number;
  ordersToPack: number;
  paymentsNeedingRefund: number;
  lowStockCount: number;
  ordersOnHold: number;
  quotationsAwaitingReview: number;
  failedWebhooksLast24h: number;
  revenueTodayPaise: number;
  revenue7dPaise: number;
  recentOrders: Array<{
    id: string;
    orderNo: string;
    merchantName: string;
    merchantCode?: string;
    grandTotalPaise: number;
    status: string;
    paymentStatus: string;
    createdAt: string;
  }>;
  expiringQuotations: Array<{
    id: string;
    quotationNo: string;
    merchantName: string;
    grandTotalPaise: number;
    status: string;
    validTill: string;
  }>;
  dailyRevenue7d: Array<{
    date: string;
    revenuePaise: number;
    orderCount: number;
  }>;
  actionQueue: Array<{
    id: string;
    type: "verification" | "order_to_pack" | "refund" | "quotation" | "stock";
    title: string;
    subtitle: string;
    href: string;
    createdAt: string;
    priority: "high" | "normal";
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchDashboard() {
      try {
        const res = await fetch("/api/admin/dashboard");
        if (!res.ok) {
          throw new Error(`Failed to load metrics (${res.status})`);
        }
        const json = await res.json();
        if (active) {
          setData(json);
        }
      } catch (err: unknown) {
        if (active) {
          setError((err as Error).message || "Unable to reach server");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    fetchDashboard();
    return () => {
      active = false;
    };
  }, []);

  async function handleRetry() {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/dashboard");
      if (!res.ok) {
        throw new Error(`Failed to load metrics (${res.status})`);
      }
      const json = await res.json();
      setData(json);
    } catch (err: unknown) {
      setError((err as Error).message || "Unable to reach server");
    } finally {
      setIsLoading(false);
    }
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Failed to Load Dashboard</h2>
        <p className="text-sm text-slate-500 mt-1 mb-6">{error}</p>
        <Button onClick={handleRetry} variant="primary">
          <RotateCw className="w-4 h-4 mr-2" /> Retry Connection
        </Button>
      </div>
    );
  }

  // Skeleton Loader - No flash of zeros
  if (isLoading || !data) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto font-sans pb-16 animate-pulse">
        <div className="h-14 bg-slate-200/60 rounded-2xl w-1/3 mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200/60 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-slate-200/60 rounded-2xl" />
          <div className="h-72 bg-slate-200/60 rounded-2xl" />
        </div>
      </div>
    );
  }

  // Compute maximum revenue for SVG bar chart scaling
  const maxRevenue = Math.max(...data.dailyRevenue7d.map((d) => d.revenuePaise), 10000);

  return (
    <div className="space-y-8 max-w-7xl mx-auto font-sans pb-16">
      {/* Header */}
      <PageHeader
        eyebrow="SYSTEM OVERVIEW & OPERATIONS"
        title="Admin Portal"
        titleAccent="Control Centre"
        subtitle="Live parallel operational queue, warehouse fulfillment, merchant compliance, and accountant-grade telemetry."
      />

      {/* Main Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Package}
          label="Orders to Pack"
          value={data.ordersToPack}
          href="/admin/orders?status=confirmed,processing"
          subtext="Confirmed / In-processing"
          trend={{
            label: data.ordersToPack === 0 ? "All clear" : `${data.ordersToPack} pending`,
            isPositive: data.ordersToPack === 0,
          }}
        />

        <StatCard
          icon={ShieldAlert}
          label="Pending Verifications"
          value={data.pendingVerifications}
          href="/admin/merchants?status=submitted,under_review"
          subtext="Retailers awaiting KYC"
          trend={{
            label: data.pendingVerifications === 0 ? "All clear" : `${data.pendingVerifications} to review`,
            isPositive: data.pendingVerifications === 0,
          }}
        />

        <StatCard
          icon={CreditCard}
          label="Needs Refund / Review"
          value={data.paymentsNeedingRefund}
          href="/admin/payments?needsRefund=true"
          subtext="Overpayment / Mismatches"
          trend={{
            label: data.paymentsNeedingRefund === 0 ? "All clear" : "Action required",
            isPositive: data.paymentsNeedingRefund === 0,
          }}
        />

        <StatCard
          icon={Archive}
          label="Low Stock Alerts"
          value={data.lowStockCount}
          href="/admin/stock?lowStock=true"
          subtext="Below reorder threshold"
          trend={{
            label: data.lowStockCount === 0 ? "All clear" : `${data.lowStockCount} low SKU(s)`,
            isPositive: data.lowStockCount === 0,
          }}
        />
      </div>

      {/* Financial & Additional Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={TrendingUp}
          label="Revenue Today"
          value={formatPaise(data.revenueTodayPaise)}
          subtext="Net captured today"
        />

        <StatCard
          icon={TrendingUp}
          label="Revenue 7 Days"
          value={formatPaise(data.revenue7dPaise)}
          subtext="Captured minus refunds"
        />

        <StatCard
          icon={FileText}
          label="Quotations Review"
          value={data.quotationsAwaitingReview}
          href="/admin/quotations?status=requested,under_review"
          subtext="Bulk custom pricing"
          trend={{
            label: data.quotationsAwaitingReview === 0 ? "All clear" : "Awaiting quote",
            isPositive: data.quotationsAwaitingReview === 0,
          }}
        />

        <StatCard
          icon={Ban}
          label="Orders on Hold"
          value={data.ordersOnHold}
          href="/admin/orders?status=on_hold"
          subtext="Held for review"
          trend={{
            label: data.ordersOnHold === 0 ? "All clear" : `${data.ordersOnHold} on hold`,
            isPositive: data.ordersOnHold === 0,
          }}
        />
      </div>

      {/* Charts & Action Queue Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Revenue & Orders SVG Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-[#002050]">7-Day Commercial Velocity</h3>
              <p className="text-xs text-slate-500">Daily net settled revenue and orders placed</p>
            </div>
            <Link
              href="/admin/reports"
              className="text-xs font-bold text-[#F26A21] hover:underline flex items-center gap-1"
            >
              <span>Full Reports</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* SVG Bar Chart */}
          <div className="h-56 flex items-end gap-3 pt-6 pb-2 px-2">
            {data.dailyRevenue7d.map((day) => {
              const heightPercent = Math.max(8, Math.round((day.revenuePaise / maxRevenue) * 100));
              const formattedDate = new Date(day.date).toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
              });

              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                  {/* Tooltip on hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-[#002050] text-white text-[10px] font-mono py-1 px-2 rounded-md shadow-lg pointer-events-none whitespace-nowrap mb-1">
                    {formatPaise(day.revenuePaise)} • {day.orderCount} ord
                  </div>
                  {/* Visual Bar */}
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className="w-full max-w-[42px] bg-gradient-to-t from-[#002050] to-[#003882] group-hover:from-[#F26A21] group-hover:to-[#FF8542] rounded-t-lg transition-all duration-300"
                  />
                  {/* Date Label */}
                  <span className="text-[11px] font-bold text-slate-500 tracking-tight">
                    {formattedDate}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Queue Panel (Oldest first) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#002050]">Action Queue</h3>
              <p className="text-xs text-slate-500">Oldest pending operations requiring clearance</p>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {data.actionQueue.length} items
            </span>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-64 pr-1">
            {data.actionQueue.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400 flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                <span>Operational queue is completely clear!</span>
              </div>
            ) : (
              data.actionQueue.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:border-[#F26A21]/30 hover:bg-slate-50/80 transition-all group"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          item.priority === "high" ? "bg-rose-500 animate-pulse" : "bg-amber-500"
                        }`}
                      />
                      <p className="text-xs font-bold text-[#002050] truncate group-hover:text-[#F26A21] transition-colors">
                        {item.title}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5 ml-4">
                      {item.subtitle}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders & Expiring Quotations Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#002050]">Recent Orders</h3>
              <p className="text-xs text-slate-500">Last 5 wholesale batch orders placed</p>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-[#F26A21] hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2">
            {data.recentOrders.map((o) => (
              <Link
                key={o.id}
                href={`/admin/orders/${o.id}`}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors"
              >
                <div>
                  <div className="font-bold text-xs text-[#002050]">{o.orderNo}</div>
                  <div className="text-[11px] text-slate-500">{o.merchantName}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-xs text-[#002050]">{formatPaise(o.grandTotalPaise)}</div>
                  <span className="inline-block text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {o.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Expiring Quotations */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#002050]">Expiring Quotations</h3>
              <p className="text-xs text-slate-500">Expiring within the next 72 hours</p>
            </div>
            <Link
              href="/admin/quotations"
              className="text-xs font-bold text-[#F26A21] hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2">
            {data.expiringQuotations.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No quotations expiring in the next 3 days.
              </div>
            ) : (
              data.expiringQuotations.map((q) => (
                <Link
                  key={q.id}
                  href={`/admin/quotations/${q.id}`}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition-colors"
                >
                  <div>
                    <div className="font-bold text-xs text-[#002050]">{q.quotationNo}</div>
                    <div className="text-[11px] text-slate-500">{q.merchantName}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-xs text-[#002050]">{formatPaise(q.grandTotalPaise)}</div>
                    <span className="inline-block text-[10px] font-mono text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full">
                      Expires {new Date(q.validTill).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
