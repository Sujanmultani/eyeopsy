"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPaiseToINR } from "@/lib/format";
import {
  FileText,
  Filter,
  Plus,
  Clock,
  CheckCircle2,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { EmptyState } from "@/components/ui/EmptyState";

interface QuotationItem {
  _id: string;
  quotationNo: string;
  status: string;
  subtotalPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  validTill: string;
  createdAt: string;
  lines: Array<{
    name: string;
    variantSku: string;
    qty: number;
    quotedUnitPricePaise: number;
  }>;
}

export default function MerchantQuotationsPage() {
  const [loading, setLoading] = useState(true);
  const [quotations, setQuotations] = useState<QuotationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let active = true;

    async function loadQuotations() {
      setLoading(true);
      try {
        const query = statusFilter !== "all" ? `?status=${statusFilter}` : "";
        const res = await fetch(`/api/merchant/quotations${query}`);
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setQuotations(data.quotations || []);
          }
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

  // Derived stats
  const totalCount = quotations.length;
  const sentCount = quotations.filter((q) => q.status === "sent").length;
  const convertedCount = quotations.filter((q) => q.status === "converted" || q.status === "accepted").length;
  const pendingCount = quotations.filter((q) => q.status === "requested").length;

  const howItWorksSteps = [
    { step: "01", title: "Add to Bulk Cart", desc: "Select products and quantities in bulk cart" },
    { step: "02", title: "Request Quotation", desc: "Submit request for custom volume negotiation" },
    { step: "03", title: "Sales Review", desc: "Sales directors review & apply commercial discounts" },
    { step: "04", title: "Convert & Order", desc: "1-click accept to convert into live order" },
  ];

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      {/* Page Header */}
      <PageHeader
        eyebrow="COMMERCIAL NEGOTIATION"
        title="Custom Quotations"
        titleAccent="Volume Pricing"
        subtitle="Request, review, and convert official bulk pricing quotations for your optical practice."
        action={
          <Link href="/merchant/bulk-orders">
            <Button variant="primary" showArrow>
              <Plus className="w-4 h-4 mr-1.5" />
              New Quotation Request
            </Button>
          </Link>
        }
      />

      {/* StatCards by Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FileText}
          label="Total Quotes"
          value={totalCount}
          trend={{ label: "All time requests", positive: true }}
        />
        <StatCard
          icon={Send}
          label="Ready to Accept"
          value={sentCount}
          trend={{ label: "Official quotes issued", positive: true }}
        />
        <StatCard
          icon={CheckCircle2}
          label="Converted Orders"
          value={convertedCount}
          trend={{ label: "Fulfilled via quote", positive: true }}
        />
        <StatCard
          icon={Clock}
          label="In Review"
          value={pendingCount}
          trend={{ label: "Sales desk reviewing", positive: true }}
        />
      </div>

      {/* "How It Works" 4-Step Strip */}
      <Card className="p-6 border-[#E4E8EF] bg-gradient-to-r from-white to-[#F5F8FC]">
        <div className="text-[10px] font-bold text-[#2C4868] uppercase tracking-[0.2em] mb-4">
          QUOTATION WORKFLOW
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {howItWorksSteps.map((item) => (
            <div key={item.step} className="p-4 rounded-xl bg-white border border-[#E4E8EF] shadow-2xs space-y-1">
              <span className="text-xs font-black text-[#F26A21]">{item.step}</span>
              <h4 className="text-sm font-bold text-[#002050]">{item.title}</h4>
              <p className="text-[11px] text-[#6B7A90] leading-snug">{item.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E4E8EF] pb-3 text-xs">
        <span className="text-[#6B7A90] font-bold text-[11px] flex items-center gap-1.5 mr-2 uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5 text-[#2C4868]" /> Filter:
        </span>
        {["all", "requested", "sent", "accepted", "converted", "rejected", "expired"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-full font-bold uppercase text-[10px] tracking-wider transition ${
              statusFilter === st
                ? "bg-[#002050] text-white shadow-xs"
                : "bg-white text-[#44546C] border border-[#E4E8EF] hover:bg-[#F5F8FC]"
            }`}
          >
            {st.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {/* Quotations List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-[#F5F8FC] rounded-2xl border border-[#E4E8EF]" />
          ))}
        </div>
      ) : quotations.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No quotations found"
          description={
            statusFilter !== "all"
              ? `There are no quotations with '${statusFilter}' status.`
              : "You haven't requested any custom bulk quotations yet."
          }
          action={
            <Link href="/merchant/bulk-orders">
              <Button variant="primary" size="sm">
                Go to Bulk Cart
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {quotations.map((q) => {
            const isExpired = new Date(q.validTill) < new Date() && q.status !== "converted" && q.status !== "accepted";

            return (
              <Card
                key={q._id}
                hoverEffect
                className="p-5 sm:p-6 border-[#E4E8EF] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-base text-[#002050]">
                      {q.quotationNo}
                    </span>
                    <StatusChip status={isExpired && q.status !== "expired" ? "expired" : q.status} />
                  </div>

                  <div className="text-xs text-[#6B7A90] flex flex-wrap gap-x-5 gap-y-1">
                    <span>
                      Requested: <strong className="text-[#44546C]">{new Date(q.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</strong>
                    </span>
                    <span>
                      Valid Till: <strong className="text-[#44546C]">{new Date(q.validTill).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</strong>
                    </span>
                    <span>{q.lines.length} Line items</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-5 md:border-l md:border-[#E4E8EF] md:pl-6">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-[#2C4868] tracking-wider">Quoted Total</div>
                    <div className="text-xl font-black text-[#002050]">
                      {formatPaiseToINR(q.grandTotalPaise)}
                    </div>
                  </div>

                  <Link href={`/merchant/quotations/${q._id}`}>
                    <Button variant="primary" size="sm" showArrow>
                      View Details
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
