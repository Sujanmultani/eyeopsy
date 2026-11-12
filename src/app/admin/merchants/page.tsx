"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";

interface MerchantItem {
  id: string;
  applicationId: string;
  merchantCode?: string;
  businessName: string;
  businessType: string;
  businessEmail: string;
  mobile: string;
  gstin?: string;
  status: string;
  createdAt: string;
}

interface PaginationData {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function AdminMerchantsListContent() {
  const searchParams = useSearchParams();

  const [merchants, setMerchants] = useState<MerchantItem[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");
  const [page, setPage] = useState(parseInt(searchParams.get("page") || "1", 10));
  const [loading, setLoading] = useState(true);

  const fetchMerchants = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (statusFilter && statusFilter !== "all") q.set("status", statusFilter);
      if (search.trim()) q.set("search", search.trim());
      q.set("page", page.toString());
      q.set("limit", "10");

      const res = await fetch(`/api/admin/merchants?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMerchants(data.merchants || []);
        setPagination(data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
      }
    } catch (err) {
      console.error("Failed to load merchants", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const q = new URLSearchParams();
        if (statusFilter && statusFilter !== "all") q.set("status", statusFilter);
        if (search.trim()) q.set("search", search.trim());
        q.set("page", page.toString());
        q.set("limit", "10");

        const res = await fetch(`/api/admin/merchants?${q.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setMerchants(data.merchants || []);
            setPagination(data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
          }
        }
      } catch (err) {
        console.error("Failed to load merchants", err);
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
  }, [statusFilter, search, page]);

  function handleFilterChange(newStatus: string) {
    setStatusFilter(newStatus);
    setPage(1);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchMerchants();
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {/* Header */}
      <PageHeader
        eyebrow="ONBOARDING DIRECTORY"
        title="Merchant Accounts"
        titleAccent="& Compliance"
        subtitle="Review onboarding applications, verify documentation, and issue merchant authorization codes."
      />

      {/* Filter and Search Bar */}
      <Card className="p-4 border-[#E4E8EF] space-y-3">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A90]" />
            <input
              type="text"
              placeholder="Search by store name, email, GSTIN, Application ID, or Merchant Code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs sm:text-sm text-[#002050] placeholder-[#6B7A90] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
            />
          </div>
          <Button type="submit" variant="primary" size="sm">
            Search
          </Button>
        </form>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E4E8EF] text-xs font-semibold">
          {[
            { id: "all", label: "All Statuses" },
            { id: "submitted,under_review", label: "Pending Review" },
            { id: "submitted", label: "Submitted" },
            { id: "under_review", label: "Under Review" },
            { id: "needs_info", label: "Needs Info" },
            { id: "approved", label: "Approved" },
            { id: "rejected", label: "Rejected" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFilterChange(tab.id)}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                statusFilter === tab.id
                  ? "bg-[#002050] text-white shadow-xs"
                  : "bg-white text-[#44546C] border border-[#E4E8EF] hover:bg-[#F5F8FC]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Table Container */}
      <Card className="overflow-hidden border-[#E4E8EF]">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#F26A21]" />
          </div>
        ) : merchants.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#6B7A90]">
            No merchants found matching the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F8FC] border-b border-[#E4E8EF] text-[#2C4868] font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Business / Store</th>
                  <th className="py-3.5 px-4">Application ID</th>
                  <th className="py-3.5 px-4">Merchant Code</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8EF] bg-white text-[#44546C]">
                {merchants.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F5F8FC]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#002050]">{m.businessName}</div>
                      <div className="text-[11px] text-[#6B7A90]">{m.businessType}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#002050]">
                      {m.applicationId}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#1E8E5A] font-bold">
                      {m.merchantCode || "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <div>{m.businessEmail}</div>
                      <div className="text-[#6B7A90] font-mono text-[11px]">{m.mobile}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusChip status={m.status} />
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7A90]">
                      {new Date(m.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link href={`/admin/merchants/${m.id}`}>
                        <Button variant="secondary" size="sm">
                          <Eye className="w-3.5 h-3.5 mr-1 text-[#F26A21]" />
                          Review
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-[#E4E8EF] flex items-center justify-between text-xs text-[#6B7A90] bg-[#F5F8FC]">
            <div>
              Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total)
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-[#E4E8EF] bg-white hover:bg-[#F5F8FC] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-[#E4E8EF] bg-white hover:bg-[#F5F8FC] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function AdminMerchantsListPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#002050] border-t-[#F26A21] rounded-full animate-spin"></div>
        </div>
      }
    >
      <AdminMerchantsListContent />
    </Suspense>
  );
}
