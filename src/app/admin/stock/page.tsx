"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Plus,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  Archive,
  History,
  Download,
  AlertTriangle,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { FormField } from "@/components/ui/FormField";

interface ProductInfo {
  productName: string;
  productSku: string;
  variantLabel: string;
}

interface StockSummaryItem {
  _id: string;
  productId: string;
  variantSku: string;
  available: number;
  reserved: number;
  damaged: number;
  reorderLevel: number;
  productInfo?: ProductInfo;
}

interface StockLedgerItem {
  _id: string;
  variantSku: string;
  type: string;
  qty: number;
  refType: string;
  refId?: string;
  reason: string;
  actorId?: string;
  createdAt: string;
  productInfo?: ProductInfo;
}

export default function AdminStockPage() {
  const [summaries, setSummaries] = useState<StockSummaryItem[]>([]);
  const [ledger, setLedger] = useState<StockLedgerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"summary" | "ledger">("summary");

  // Filters
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<StockSummaryItem | null>(null);
  const [type, setType] = useState<"receipt" | "adjustment">("receipt");
  const [qty, setQty] = useState<number>(100);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/stock");
        if (!res.ok) throw new Error("Failed to load inventory data");
        const data = await res.json();
        if (active) {
          setSummaries(data.summaries || []);
          setLedger(data.ledger || []);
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
  }, []);

  async function loadStock() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/stock");
      if (!res.ok) throw new Error("Failed to load inventory data");
      const data = await res.json();
      setSummaries(data.summaries || []);
      setLedger(data.ledger || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // Filtered summaries
  const filteredSummaries = useMemo(() => {
    return summaries.filter((s) => {
      const matchSearch =
        s.variantSku.toLowerCase().includes(search.toLowerCase()) ||
        (s.productInfo?.productName || "").toLowerCase().includes(search.toLowerCase());
      const matchLowStock = !lowStockOnly || s.available <= s.reorderLevel;
      return matchSearch && matchLowStock;
    });
  }, [summaries, search, lowStockOnly]);

  // Reorder suggestions (available <= reorderLevel)
  const reorderSuggestions = useMemo(() => {
    return summaries
      .filter((s) => s.available <= s.reorderLevel)
      .map((s) => ({
        ...s,
        suggestedQty: Math.max(100, s.reorderLevel * 2 - s.available),
      }));
  }, [summaries]);

  async function handleRecordEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedVariant) return;

    if (!reason.trim()) {
      setError("A clear reason is mandatory for any stock ledger operation.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const finalQty = type === "receipt" ? Math.abs(qty) : qty;
      const res = await fetch("/api/admin/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedVariant.productId,
          variantSku: selectedVariant.variantSku,
          type,
          qty: finalQty,
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record stock entry");

      if (data.needsApproval) {
        setToast(
          `Stock adjustment for ${selectedVariant.variantSku} (${finalQty} units) exceeds threshold and has been submitted to the Approvals Queue for dual-control authorization.`
        );
      } else {
        setToast(
          `Successfully recorded ${type.toUpperCase()} for ${selectedVariant.variantSku} (${finalQty > 0 ? "+" : ""}${finalQty} units)`
        );
      }

      setIsModalOpen(false);
      setReason("");
      loadStock();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to submit stock entry");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {/* Toast Alert */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#002050] text-white px-5 py-3 rounded-2xl shadow-xl border border-white/20">
          <CheckCircle2 className="w-5 h-5 text-[#1E8E5A]" />
          <span className="text-sm font-semibold">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          eyebrow="WAREHOUSE AUDIT"
          title="Stock & Inventory"
          titleAccent="Ledger"
          subtitle="Atomic stock reservations, available levels, reorder tracking, and append-only warehouse audit trails."
        />

        <div className="flex items-center gap-2">
          <a href="/api/admin/stock/ledger/export" download>
            <Button variant="outline" size="sm">
              <Download className="w-3.5 h-3.5 mr-1.5 text-[#F26A21]" />
              Export Ledger CSV
            </Button>
          </a>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (summaries.length > 0) {
                setSelectedVariant(summaries[0]);
                setType("receipt");
                setQty(100);
                setIsModalOpen(true);
              }
            }}
            disabled={summaries.length === 0}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Stock Inward / Adjustment
          </Button>
        </div>
      </div>

      {/* Reorder Suggestions Panel */}
      {reorderSuggestions.length > 0 && (
        <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#92400E]">
            <AlertTriangle className="w-4 h-4 text-[#D98A00]" />
            <span>Reorder Suggestions ({reorderSuggestions.length} Low-Stock SKUs)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
            {reorderSuggestions.map((item) => (
              <div
                key={item._id}
                className="bg-white/80 p-2.5 rounded-xl border border-[#FDE68A] flex justify-between items-center text-[11px]"
              >
                <div>
                  <div className="font-mono font-bold text-[#002050]">{item.variantSku}</div>
                  <div className="text-[#6B7A90]">
                    Avail: <strong className="text-[#D64545]">{item.available}</strong> / Min: {item.reorderLevel}
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-bold text-[#1E8E5A]">+{item.suggestedQty} rec.</span>
                  <button
                    onClick={() => {
                      setSelectedVariant(item);
                      setType("receipt");
                      setQty(item.suggestedQty);
                      setReason(`Restocking to meet minimum safety buffer`);
                      setIsModalOpen(true);
                    }}
                    className="block text-[10px] text-[#F26A21] font-bold hover:underline"
                  >
                    Restock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs and Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E8EF] pb-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("summary")}
            className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
              activeTab === "summary"
                ? "bg-[#002050] text-white shadow-xs"
                : "bg-white text-[#44546C] border border-[#E4E8EF] hover:bg-[#F5F8FC]"
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Active Stock ({summaries.length} SKUs)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ledger")}
            className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
              activeTab === "ledger"
                ? "bg-[#002050] text-white shadow-xs"
                : "bg-white text-[#44546C] border border-[#E4E8EF] hover:bg-[#F5F8FC]"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Audit Ledger ({ledger.length} entries)</span>
          </button>
        </div>

        {activeTab === "summary" && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7A90]" />
              <input
                type="text"
                placeholder="Filter by SKU or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-white border border-[#E4E8EF] rounded-xl text-xs text-[#002050] placeholder-[#6B7A90] focus:outline-none focus:ring-1 focus:ring-[#F26A21]"
              />
            </div>

            <button
              onClick={() => setLowStockOnly(!lowStockOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                lowStockOnly
                  ? "bg-[#FEF2F2] border-[#FECACA] text-[#D64545]"
                  : "bg-white border-[#E4E8EF] text-[#44546C] hover:bg-[#F5F8FC]"
              }`}
            >
              {lowStockOnly ? "Showing Low Stock" : "Low Stock Filter"}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="p-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#F26A21]" />
        </div>
      ) : (
        <>
          {/* Tab 1: Stock Summary */}
          {activeTab === "summary" && (
            <Card className="overflow-hidden border-[#E4E8EF]">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F8FC] border-b border-[#E4E8EF] text-[#2C4868] uppercase font-bold text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Variant SKU</th>
                      <th className="py-3.5 px-4">Product Name</th>
                      <th className="py-3.5 px-4">Available Units</th>
                      <th className="py-3.5 px-4">Reserved Units</th>
                      <th className="py-3.5 px-4">Damaged</th>
                      <th className="py-3.5 px-4">Reorder Level</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E8EF] bg-white">
                    {filteredSummaries.map((s) => (
                      <tr key={s._id} className="hover:bg-[#F5F8FC]/50 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#002050]">{s.variantSku}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#002050]">
                            {s.productInfo?.productName || "Product"}
                          </div>
                          <div className="text-[10px] text-[#6B7A90]">
                            {s.productInfo?.variantLabel}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`font-black text-sm ${
                              s.available <= 0
                                ? "text-[#D64545]"
                                : s.available <= s.reorderLevel
                                ? "text-[#D98A00]"
                                : "text-[#1E8E5A]"
                            }`}
                          >
                            {s.available}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#44546C]">{s.reserved}</td>
                        <td className="py-3.5 px-4 text-[#6B7A90]">{s.damaged}</td>
                        <td className="py-3.5 px-4 font-mono text-[#6B7A90]">{s.reorderLevel}</td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setSelectedVariant(s);
                              setType("receipt");
                              setQty(100);
                              setIsModalOpen(true);
                            }}
                          >
                            + Adjust
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Tab 2: Ledger Trail */}
          {activeTab === "ledger" && (
            <Card className="overflow-hidden border-[#E4E8EF]">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F5F8FC] border-b border-[#E4E8EF] text-[#2C4868] uppercase font-bold text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Timestamp</th>
                      <th className="py-3.5 px-4">Variant SKU</th>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-4">Quantity</th>
                      <th className="py-3.5 px-4">Ref Type / ID</th>
                      <th className="py-3.5 px-4">Audit Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E8EF] font-mono bg-white">
                    {ledger.map((l) => {
                      const isPositive = ["receipt", "return", "release"].includes(l.type) || l.qty > 0;
                      return (
                        <tr key={l._id} className="hover:bg-[#F5F8FC]/50 transition-colors">
                          <td className="py-3.5 px-4 text-[#6B7A90] text-[11px]">
                            {new Date(l.createdAt).toLocaleString("en-IN")}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#002050]">{l.variantSku}</td>
                          <td className="py-3.5 px-4">
                            <StatusChip status={l.type} />
                          </td>
                          <td className="py-3.5 px-4 font-bold">
                            <span className={isPositive ? "text-[#1E8E5A]" : "text-[#D64545]"}>
                              {isPositive ? `+${Math.abs(l.qty)}` : `-${Math.abs(l.qty)}`}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-[#6B7A90] text-[11px]">
                            {l.refType} {l.refId ? `(${l.refId})` : ""}
                          </td>
                          <td className="py-3.5 px-4 font-sans text-[#44546C] text-xs">{l.reason}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {/* Modal: Add Receipt or Adjustment */}
      {isModalOpen && selectedVariant && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 space-y-4 shadow-2xl bg-white border-[#E4E8EF]">
            <div className="flex items-center justify-between border-b border-[#E4E8EF] pb-3">
              <div>
                <h2 className="text-base font-black text-[#002050]">
                  Record Stock Inward / Adjustment
                </h2>
                <p className="text-xs text-[#6B7A90] font-mono mt-0.5">
                  SKU: {selectedVariant.variantSku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-[#6B7A90] hover:text-[#002050]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-[#D64545]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleRecordEntry} className="space-y-4 text-xs">
              <FormField label="Entry Type" required>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as "receipt" | "adjustment")}
                  className="w-full p-2.5 border border-[#E4E8EF] rounded-xl font-bold text-[#002050] bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                >
                  <option value="receipt">Stock Inward / Receipt (+)</option>
                  <option value="adjustment">Manual Inventory Adjustment (+/-)</option>
                </select>
              </FormField>

              <FormField
                label="Units to Adjust"
                required
                helperText={
                  type === "adjustment"
                    ? "Negative numbers reduce inventory; positive numbers increase inventory."
                    : "Positive integer representing received units from supplier."
                }
              >
                <input
                  type="number"
                  step="1"
                  required
                  value={qty}
                  onChange={(e) => setQty(parseInt(e.target.value, 10) || 0)}
                  className="w-full p-2.5 border border-[#E4E8EF] rounded-xl font-mono text-sm text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                />
              </FormField>

              <FormField
                label="Mandatory Audit Reason"
                required
                helperText="Ledger requires documented rationale for all quantity modifications"
              >
                <textarea
                  required
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. PO #1082 received from manufacturing plant / Warehouse physical audit reconciliation"
                  className="w-full p-2.5 border border-[#E4E8EF] rounded-xl text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                />
              </FormField>

              <div className="p-3 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-[11px] text-[#6B7A90]">
                Note: Adjustments exceeding threshold will create an ApprovalRequest requiring dual-control verification before stock updates take effect.
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#E4E8EF]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={saving || qty === 0}
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />}
                  Commit To Ledger
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
