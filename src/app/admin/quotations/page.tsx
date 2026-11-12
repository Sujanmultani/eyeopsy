"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPaiseToINR } from "@/lib/format";
import {
  FileText,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileQuestion,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { StatusChip } from "@/components/ui/StatusChip";
import { Button } from "@/components/ui/Button";

interface AdminQuotationItem {
  _id: string;
  quotationNo: string;
  status: string;
  merchantId?: {
    _id: string;
    businessName: string;
  };
  subtotalPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  validTill: string;
  createdAt: string;
  lines: Array<{
    name: string;
    qty: number;
  }>;
}

export default function AdminQuotationsPage() {
  const [loading, setLoading] = useState(true);
  const [quotations, setQuotations] = useState<AdminQuotationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let active = true;

    async function loadQuotations() {
      setLoading(true);
      try {
        const query = statusFilter !== "all" ? `?status=${statusFilter}` : "";
        const res = await fetch(`/api/admin/quotations${query}`);
        if (res.ok) {
          const data = await res.json();
          if (active) setQuotations(data.quotations || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuotations();
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const requestedCount = quotations.filter((q) => q.status === "requested" || q.status === "under_review").length;
  const sentCount = quotations.filter((q) => q.status === "sent" || q.status === "quotation_prepared").length;
  const convertedCount = quotations.filter((q) => q.status === "accepted" || q.status === "converted").length;

  return (
    <div className="space-y-8 max-w-7xl font-sans pb-16">
      {/* Header */}
      <PageHeader
        eyebrow="ADMIN PORTAL OPERATIONS"
        title="Quotation"
        titleAccent="Management"
        subtitle="Review wholesale price requests, customize margins, apply volume terms, and track merchant response."
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          icon={FileText}
          label="Total Quotations"
          value={quotations.length}
        />
        <StatCard
          icon={AlertCircle}
          label="Pending Review"
          value={requestedCount}
        />
        <StatCard
          icon={Clock}
          label="Sent & Awaiting"
          value={sentCount}
        />
        <StatCard
          icon={CheckCircle2}
          label="Accepted / Converted"
          value={convertedCount}
        />
      </div>

      {/* Filter Tabs */}
      <Card className="p-4 bg-white border border-[#E4E8EF] shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#6B7A90] mr-2">
            <Filter className="w-4 h-4 text-[#F26A21]" />
            <span>FILTER STATUS:</span>
          </div>
          {[
            { id: "all", label: "All Requests" },
            { id: "requested", label: "Requested" },
            { id: "under_review", label: "Under Review" },
            { id: "quotation_prepared", label: "Prepared" },
            { id: "sent", label: "Sent" },
            { id: "accepted", label: "Accepted" },
            { id: "converted", label: "Converted" },
            { id: "rejected", label: "Rejected" },
            { id: "expired", label: "Expired" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                statusFilter === tab.id
                  ? "bg-[#002050] text-white shadow-sm"
                  : "bg-[#F5F8FC] text-[#44546C] hover:bg-[#E4E8EF]/60 hover:text-[#002050]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Quotations List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-[#E4E8EF] rounded-2xl p-6" />
          ))}
        </div>
      ) : quotations.length === 0 ? (
        <Card className="text-center py-16 p-8 border-[#E4E8EF] bg-white">
          <div className="w-14 h-14 rounded-full bg-[#F5F8FC] border border-[#E4E8EF] flex items-center justify-center mx-auto mb-4 text-[#6B7A90]">
            <FileQuestion className="w-7 h-7 text-[#002050]" />
          </div>
          <h3 className="font-extrabold text-[#002050] text-base">No quotations found</h3>
          <p className="text-xs text-[#6B7A90] mt-1 max-w-sm mx-auto">
            {statusFilter !== "all"
              ? `There are no quotation requests currently with status "${statusFilter.replace(/_/g, " ")}".`
              : "New quotation requests submitted by verified merchants will appear here."}
          </p>
        </Card>
      ) : (
        <div className="bg-white border border-[#E4E8EF] rounded-2xl divide-y divide-[#E4E8EF] shadow-sm overflow-hidden">
          {quotations.map((q) => (
            <div
              key={q._id}
              className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F5F8FC]/60 transition"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-black text-[#002050] text-base tracking-tight">
                    {q.quotationNo}
                  </span>
                  <StatusChip status={q.status} size="sm" />
                </div>

                <div className="text-xs text-[#6B7A90] flex flex-wrap items-center gap-x-5 gap-y-1">
                  <span>
                    Merchant:{" "}
                    <strong className="text-[#002050]">
                      {q.merchantId?.businessName || "Unknown"}
                    </strong>
                  </span>
                  <span className="w-1 h-1 rounded-full bg-[#E4E8EF]" />
                  <span>
                    Date:{" "}
                    <span className="text-[#44546C] font-semibold">
                      {new Date(q.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                  <span className="w-1 h-1 rounded-full bg-[#E4E8EF]" />
                  <span className="text-[#44546C] font-semibold">
                    {q.lines.length} {q.lines.length === 1 ? "Line item" : "Line items"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-6 pt-2 md:pt-0 border-t md:border-t-0 border-[#E4E8EF]">
                <div className="text-left md:text-right">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-[#6B7A90]">
                    Quoted Total
                  </div>
                  <div className="text-lg font-black text-[#002050]">
                    {formatPaiseToINR(q.grandTotalPaise)}
                  </div>
                </div>

                <Link href={`/admin/quotations/${q._id}`}>
                  <Button variant="primary" size="sm" withArrow>
                    Review & Quote
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
