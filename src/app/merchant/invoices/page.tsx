"use client";

import { useEffect, useState } from "react";
import { formatPaiseToINR } from "@/lib/format";
import {
  Receipt,
  Download,
  Search,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { EmptyState } from "@/components/ui/EmptyState";

interface InvoiceItem {
  _id: string;
  invoiceNo: string;
  type: "invoice" | "credit_note" | "external_bill";
  orderId?: {
    _id: string;
    orderNo: string;
  };
  immutableSnapshot?: {
    grandTotalPaise: number;
    buyer: {
      name: string;
      gstin?: string;
    };
  };
  externalBill?: {
    billNo: string;
    billDate: string;
    fileUrl?: string;
    fileName?: string;
  };
  createdAt: string;
}

export default function MerchantInvoicesPage() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  useEffect(() => {
    let active = true;

    async function loadInvoices() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (typeFilter !== "all") params.set("type", typeFilter);

        const res = await fetch(`/api/merchant/invoices?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setInvoices(data.invoices || []);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(() => {
      loadInvoices();
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, typeFilter]);

  return (
    <div className="space-y-8 max-w-6xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {/* Page Header */}
      <PageHeader
        eyebrow="TAX & COMPLIANCE"
        title="Tax Invoices"
        titleAccent="& Billing"
        subtitle="Download GST-compliant tax invoices, credit notes, and external optical billing documents."
      />

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#6B7A90] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search invoice or bill number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#E4E8EF] rounded-xl text-xs sm:text-sm text-[#002050] placeholder-[#6B7A90] focus:outline-none focus:ring-2 focus:ring-[#F26A21] shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto text-xs overflow-x-auto pb-1">
          <Filter className="w-3.5 h-3.5 text-[#6B7A90] mr-1" />
          {[
            { label: "All Documents", val: "all" },
            { label: "Tax Invoices", val: "invoice" },
            { label: "Credit Notes", val: "credit_note" },
            { label: "External Bills", val: "external_bill" },
          ].map((tab) => (
            <button
              key={tab.val}
              type="button"
              onClick={() => setTypeFilter(tab.val)}
              className={`px-3.5 py-1.5 rounded-full font-bold text-[11px] transition ${
                typeFilter === tab.val
                  ? "bg-[#002050] text-white shadow-xs"
                  : "bg-white text-[#44546C] border border-[#E4E8EF] hover:bg-[#F5F8FC]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices List */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-[#F5F8FC] rounded-2xl border border-[#E4E8EF]" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No invoices found"
          description="Invoices are generated automatically once orders are paid and confirmed."
        />
      ) : (
        <Card className="divide-y divide-[#E4E8EF] overflow-hidden border-[#E4E8EF]">
          {invoices.map((inv) => {
            const isExternal = inv.type === "external_bill";
            const downloadUrl = isExternal
              ? inv.externalBill?.fileUrl || "#"
              : `/api/merchant/invoices/${inv._id}/pdf`;

            return (
              <div
                key={inv._id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F5F8FC]/50 transition"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-black text-[#002050] text-sm">
                      {inv.invoiceNo}
                    </span>
                    <StatusChip status={inv.type} />
                  </div>

                  <div className="text-xs text-[#6B7A90] flex flex-wrap gap-x-4 gap-y-0.5">
                    <span>
                      Date:{" "}
                      <strong className="text-[#44546C]">
                        {new Date(
                          isExternal && inv.externalBill?.billDate
                            ? inv.externalBill.billDate
                            : inv.createdAt
                        ).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </strong>
                    </span>
                    {isExternal && inv.externalBill && (
                      <span>Bill No: {inv.externalBill.billNo}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6">
                  {inv.immutableSnapshot && (
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-[#2C4868]">Total</div>
                      <div className="text-base font-black text-[#002050]">
                        {formatPaiseToINR(inv.immutableSnapshot.grandTotalPaise)}
                      </div>
                    </div>
                  )}

                  <a
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="secondary" size="sm">
                      <Download className="w-3.5 h-3.5 mr-1.5 text-[#F26A21]" />
                      <span>Download PDF</span>
                    </Button>
                  </a>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
