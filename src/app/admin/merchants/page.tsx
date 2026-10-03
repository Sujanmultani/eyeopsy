"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Building2,
  Calendar,
  Loader2,
} from "lucide-react";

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
  const router = useRouter();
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
    fetchMerchants();
  }, [fetchMerchants]);

  function handleFilterChange(newStatus: string) {
    setStatusFilter(newStatus);
    setPage(1);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchMerchants();
  }

  const statusBadge = (status: string) => {
    const config: Record<string, { label: string; className: string }> = {
      submitted: { label: "Submitted", className: "bg-amber-100 text-amber-800 border-amber-200" },
      under_review: { label: "Under Review", className: "bg-blue-100 text-blue-800 border-blue-200" },
      approved: { label: "Approved", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
      rejected: { label: "Rejected", className: "bg-red-100 text-red-800 border-red-200" },
      needs_info: { label: "Needs Info", className: "bg-orange-100 text-orange-800 border-orange-200" },
      suspended: { label: "Suspended", className: "bg-slate-200 text-slate-800 border-slate-300" },
    };
    const c = config[status] || { label: status, className: "bg-slate-100 text-slate-700 border-slate-200" };
    return (
      <span className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-full border ${c.className}`}>
        {c.label}
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0B2A5B]">
            Merchant Accounts
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review onboarding applications, verify documentation, and issue merchant codes.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by store name, email, GSTIN, Application ID, or Merchant Code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#0B2A5B] focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#0B2A5B] hover:bg-[#071C3D] text-white text-xs font-semibold rounded-xl transition-colors"
          >
            Search
          </button>
        </form>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 text-xs font-medium">
          {[
            { id: "all", label: "All Statuses" },
            { id: "submitted", label: "Submitted" },
            { id: "under_review", label: "Under Review" },
            { id: "needs_info", label: "Needs Info" },
            { id: "approved", label: "Approved" },
            { id: "rejected", label: "Rejected" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleFilterChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === tab.id
                  ? "bg-[#0B2A5B] text-white font-semibold"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#0B2A5B]" />
          </div>
        ) : merchants.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No merchants found matching the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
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
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {merchants.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{m.businessName}</div>
                      <div className="text-[11px] text-slate-400">{m.businessType}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                      {m.applicationId}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700 font-bold">
                      {m.merchantCode || "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <div>{m.businessEmail}</div>
                      <div className="text-slate-400 font-mono text-[11px]">{m.mobile}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {statusBadge(m.status)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(m.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/admin/merchants/${m.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#0B2A5B] hover:bg-blue-100 border border-blue-200 font-semibold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Review</span>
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
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total)
            </div>
            <div className="flex gap-2">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminMerchantsListPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#0B2A5B] border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <AdminMerchantsListContent />
    </Suspense>
  );
}
