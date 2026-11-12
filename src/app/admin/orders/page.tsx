"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { formatPaiseToINR } from "@/lib/format";
import {
  ShoppingBag,
  Search,
  ChevronRight,
  Loader2,
  Download,
  CheckSquare,
  Square,
  ArrowUpDown,
  History,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Toast } from "@/components/ui/Toast";

interface AdminOrder {
  _id: string;
  orderNo: string;
  orderType?: "wholesale" | "retail";
  merchantId?: {
    _id?: string;
    businessName: string;
    merchantCode?: string;
    contactPerson: string;
    email: string;
    mobile: string;
  } | null;
  customer?: {
    name: string;
    email: string;
    phone: string;
  } | null;
  lines: Array<{
    name: string;
    qty: number;
    lineTotalPaise: number;
  }>;
  subtotalPaise: number;
  gstPaise: number;
  grandTotalPaise: number;
  status: string;
  paymentStatus: string;
  isTrial: boolean;
  createdAt: string;
}

function AdminOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "danger"; message: string } | null>(null);

  // Sorting
  const [sortField, setSortField] = useState<"createdAt" | "grandTotalPaise">("createdAt");
  const [sortAsc, setSortAsc] = useState(false);

  // Filters from URL
  const statusFilter = searchParams.get("status") || "all";
  const paymentFilter = searchParams.get("paymentStatus") || "all";
  const searchQuery = searchParams.get("search") || "";
  const datePreset = searchParams.get("datePreset") || "all";

  const [localSearch, setLocalSearch] = useState(searchQuery);

  function updateQuery(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === "all") {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    });
    router.replace(`/admin/orders?${params.toString()}`);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (paymentFilter !== "all") params.set("paymentStatus", paymentFilter);
        if (searchQuery.trim()) params.set("search", searchQuery.trim());

        // Date preset calculation
        if (datePreset === "today") {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          params.set("startDate", today.toISOString());
        } else if (datePreset === "7d") {
          const d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          params.set("startDate", d.toISOString());
        } else if (datePreset === "30d") {
          const d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          params.set("startDate", d.toISOString());
        }

        const res = await fetch(`/api/admin/orders?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load orders");
        const data = await res.json();
        if (active) {
          setOrders(data.orders || []);
          setSelectedIds([]);
        }
      } catch (err) {
        console.error(err);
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
  }, [statusFilter, paymentFilter, searchQuery, datePreset]);

  // Client sort
  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      if (sortField === "grandTotalPaise") {
        return sortAsc
          ? a.grandTotalPaise - b.grandTotalPaise
          : b.grandTotalPaise - a.grandTotalPaise;
      }
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return sortAsc ? timeA - timeB : timeB - timeA;
    });
  }, [orders, sortField, sortAsc]);

  function handleSelectAll() {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o._id));
    }
  }

  function handleToggleRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleBulkMarkProcessing() {
    if (selectedIds.length === 0) return;
    setBulkUpdating(true);
    let successCount = 0;
    for (const orderId of selectedIds) {
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "processing", note: "Bulk status advance to processing" }),
        });
        if (res.ok) successCount++;
      } catch (e) {
        console.error(e);
      }
    }
    setBulkUpdating(false);
    setToast({
      type: "success",
      message: `Successfully advanced ${successCount} order(s) to Processing.`,
    });
    // Reload
    router.refresh();
  }

  function handleExportCsv() {
    if (sortedOrders.length === 0) return;
    const headers = [
      "Order No",
      "Merchant Business",
      "Merchant Code",
      "Contact Person",
      "Mobile",
      "Total Units",
      "Grand Total (INR)",
      "Status",
      "Payment Status",
      "Is Trial",
      "Created At",
    ];
    const rows = sortedOrders.map((o) => [
      o.orderNo,
      `"${o.merchantId?.businessName || o.customer?.name || "Retail Buyer"}"`,
      o.merchantId?.merchantCode || "RETAIL",
      `"${o.merchantId?.contactPerson || o.customer?.name || ""}"`,
      o.merchantId?.mobile || o.customer?.phone || "",
      o.lines.reduce((s, l) => s + l.qty, 0),
      (o.grandTotalPaise / 100).toFixed(2),
      o.status,
      o.paymentStatus,
      o.isTrial ? "Yes" : "No",
      new Date(o.createdAt).toISOString(),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `orders-export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          eyebrow="ORDER MANAGEMENT"
          title="Merchant Wholesale"
          titleAccent="Orders"
          subtitle="Monitor wholesale orders, advance fulfillment workflow, and manage packing slips."
        />

        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <Button
              variant="primary"
              size="sm"
              disabled={bulkUpdating}
              onClick={handleBulkMarkProcessing}
            >
              {bulkUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
              Mark Processing ({selectedIds.length})
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={sortedOrders.length === 0}
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-[#F26A21]" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="space-y-3 bg-white p-4 rounded-2xl border border-[#E4E8EF] shadow-2xs">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold">
          <span className="text-[#6B7A90] uppercase text-[10px] mr-2 font-bold tracking-wider">Status:</span>
          {[
            { id: "all", label: "All" },
            { id: "confirmed,processing", label: "To Pack (Confirmed/Proc)" },
            { id: "pending_payment", label: "Pending Payment" },
            { id: "packed", label: "Packed" },
            { id: "shipped", label: "Shipped" },
            { id: "delivered", label: "Delivered" },
            { id: "cancelled", label: "Cancelled" },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => updateQuery({ status: pill.id })}
              className={`px-3 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                statusFilter === pill.id
                  ? "bg-[#002050] text-white"
                  : "bg-[#F5F8FC] text-[#44546C] hover:bg-[#E4E8EF]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Search, Payment & Date Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E4E8EF]">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A90]" />
            <input
              type="text"
              placeholder="Search by order number (e.g. EOP-ORD-...)..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") updateQuery({ search: localSearch.trim() });
              }}
              className="w-full pl-10 pr-4 py-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] placeholder-[#6B7A90] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
            />
          </div>

          <select
            value={paymentFilter}
            onChange={(e) => updateQuery({ paymentStatus: e.target.value })}
            className="px-3 py-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
          >
            <option value="all">Payment: All</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="partially_refunded">Partially Refunded</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select>

          <select
            value={datePreset}
            onChange={(e) => updateQuery({ datePreset: e.target.value })}
            className="px-3 py-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
          >
            <option value="all">Date: All Time</option>
            <option value="today">Date: Today</option>
            <option value="7d">Date: Past 7 Days</option>
            <option value="30d">Date: Past 30 Days</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="h-64 bg-[#F5F8FC] rounded-2xl border border-[#E4E8EF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#F26A21]" />
        </div>
      ) : sortedOrders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders found"
          description="No merchant orders match the current filters."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.replace("/admin/orders")}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Reset Filters
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden border-[#E4E8EF]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F8FC] border-b border-[#E4E8EF] text-[#2C4868] uppercase font-bold text-[11px] sticky top-0 z-10">
                <tr>
                  <th className="py-3.5 px-3 w-8 text-center">
                    <button onClick={handleSelectAll} className="text-[#6B7A90] hover:text-[#002050]">
                      {selectedIds.length === orders.length && orders.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-[#F26A21]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Order No</th>
                  <th className="py-3.5 px-4">Merchant Store</th>
                  <th className="py-3.5 px-4">Items / Qty</th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:bg-[#E4E8EF]/50 select-none"
                    onClick={() => {
                      if (sortField === "grandTotalPaise") setSortAsc(!sortAsc);
                      else {
                        setSortField("grandTotalPaise");
                        setSortAsc(false);
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span>Grand Total</span>
                      <ArrowUpDown className="w-3 h-3 text-[#6B7A90]" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:bg-[#E4E8EF]/50 select-none"
                    onClick={() => {
                      if (sortField === "createdAt") setSortAsc(!sortAsc);
                      else {
                        setSortField("createdAt");
                        setSortAsc(false);
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span>Placed At</span>
                      <ArrowUpDown className="w-3 h-3 text-[#6B7A90]" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8EF] bg-white">
                {sortedOrders.map((o) => {
                  const totalQty = o.lines.reduce((s, l) => s + l.qty, 0);
                  const isChecked = selectedIds.includes(o._id);
                  return (
                    <tr key={o._id} className="hover:bg-[#F5F8FC]/60 transition-colors">
                      <td className="py-3.5 px-3 text-center">
                        <button
                          onClick={() => handleToggleRow(o._id)}
                          className="text-[#6B7A90] hover:text-[#002050]"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-[#F26A21]" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#002050]">
                        <Link href={`/admin/orders/${o._id}`} className="hover:text-[#F26A21]">
                          {o.orderNo}
                        </Link>
                        {o.isTrial && (
                          <span className="block text-[9px] font-bold uppercase text-[#1E8E5A]">
                            Trial Order
                          </span>
                        )}
                        {o.orderType === "retail" && (
                          <span className="inline-block mt-0.5 text-[9px] font-bold uppercase text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded-full border border-blue-200">
                            Single Buyer
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#002050]">
                          {o.merchantId?.businessName || o.customer?.name || "Retail Buyer"}
                        </div>
                        <div className="text-[10px] text-[#6B7A90]">
                          {o.merchantId?.contactPerson || o.customer?.name || ""}{" "}
                          {o.merchantId?.mobile || o.customer?.phone
                            ? `(${o.merchantId?.mobile || o.customer?.phone})`
                            : ""}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#002050]">{totalQty} units</span>
                        <span className="text-[10px] text-[#6B7A90] block">
                          across {o.lines.length} line(s)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-black text-[#002050]">
                        {formatPaiseToINR(o.grandTotalPaise)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusChip status={o.status} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] uppercase text-[#44546C]">
                        {o.paymentStatus}
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7A90] text-[11px]">
                        {new Date(o.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/audit-logs?entityType=Order&entityId=${o._id}`}
                            title="Audit Log"
                            className="p-1.5 rounded-lg border border-[#E4E8EF] hover:bg-[#F5F8FC] text-[#6B7A90]"
                          >
                            <History className="w-3.5 h-3.5" />
                          </Link>
                          <Link href={`/admin/orders/${o._id}`}>
                            <Button variant="secondary" size="sm">
                              Manage <ChevronRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#F26A21]" /></div>}>
      <AdminOrdersContent />
    </Suspense>
  );
}
