"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Clock,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Loader2,
} from "lucide-react";

interface DashboardMetrics {
  pendingApplications: number;
  approvedMerchants: number;
  totalMerchants: number;
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMetrics() {
      try {
        const res = await fetch("/api/admin/dashboard");
        if (res.ok) {
          const data = await res.json();
          setMetrics(data);
        }
      } catch (err) {
        console.error("Failed to load dashboard metrics", err);
      } finally {
        setLoading(false);
      }
    }
    loadMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2A5B]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#0B2A5B]">
          Admin Overview
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Monitor merchant onboarding requests and compliance review queue.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Pending Applications Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
              <Clock className="w-6 h-6" />
            </div>
            {metrics?.pendingApplications ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                Action Required
              </span>
            ) : null}
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-[#0B2A5B]">
              {metrics?.pendingApplications ?? 0}
            </div>
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mt-1">
              Pending Applications
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Applications requiring compliance review
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              href="/admin/merchants?status=submitted"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2A5B] hover:text-[#F26A21] transition-colors"
            >
              <span>View Review Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Approved Merchants Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-[#0B2A5B]">
              {metrics?.approvedMerchants ?? 0}
            </div>
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mt-1">
              Approved Merchants
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Active optical stores placing bulk orders
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              href="/admin/merchants?status=approved"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2A5B] hover:text-[#F26A21] transition-colors"
            >
              <span>View Approved Stores</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Total Merchants */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-xl bg-blue-50 text-[#0B2A5B] border border-blue-200">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-[#0B2A5B]">
              {metrics?.totalMerchants ?? 0}
            </div>
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mt-1">
              Total Registered
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              All merchant accounts across all statuses
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              href="/admin/merchants"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2A5B] hover:text-[#F26A21] transition-colors"
            >
              <span>Browse All Records</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Access Action Banner */}
      <div className="p-6 rounded-2xl bg-[#0B2A5B] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Manage Merchant Compliance</h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Review GST certificates, business PANs, and approve merchant codes atomically.
          </p>
        </div>
        <Link
          href="/admin/merchants"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F26A21] hover:bg-[#D95612] text-xs font-semibold text-white transition-colors"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Go to Merchants List</span>
        </Link>
      </div>
    </div>
  );
}
