"use client";

import { useEffect, useState } from "react";
import { formatPaiseToINR, rupeesToPaise } from "@/lib/format";
import {
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Tag,
  Percent,
  TrendingDown,
  Gift,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { StatusChip } from "@/components/ui/StatusChip";
import { Button } from "@/components/ui/Button";

interface OfferItem {
  _id: string;
  title: string;
  type: "percent" | "flat" | "free_shipping";
  value: number;
  minOrderPaise: number;
  status: string;
  createdAt: string;
}

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<"percent" | "flat" | "free_shipping">("percent");
  const [value, setValue] = useState<number>(5);
  const [minOrderRupees, setMinOrderRupees] = useState<number>(20000);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/offers");
        if (!res.ok) throw new Error("Failed to load offers");
        const data = await res.json();
        if (active) {
          setOffers(data.offers || []);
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

  async function loadOffers() {
    try {
      const res = await fetch("/api/admin/offers");
      if (!res.ok) throw new Error("Failed to load offers");
      const data = await res.json();
      setOffers(data.offers || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type,
          value: Number(value),
          minOrderPaise: rupeesToPaise(minOrderRupees),
          status: "active",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create offer");

      setToast("Promotional offer created successfully!");
      setTitle("");
      setValue(5);
      setIsModalOpen(false);
      loadOffers();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to create offer");
    } finally {
      setSaving(false);
    }
  }

  const percentCount = offers.filter((o) => o.type === "percent").length;
  const flatCount = offers.filter((o) => o.type === "flat").length;
  const freeShipCount = offers.filter((o) => o.type === "free_shipping").length;

  return (
    <div className="space-y-8 max-w-7xl font-sans pb-16">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#002050] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#F26A21]">
          <CheckCircle2 className="w-5 h-5 text-[#F26A21]" />
          <span className="text-xs font-bold">{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          eyebrow="PROMOTIONS & TIERS"
          title="Wholesale Offers &"
          titleAccent="Discounts"
          subtitle="Configure tiered volume discounts, order value promotions, and shipping fee waivers."
        />

        <Button
          variant="primary"
          onClick={() => {
            setTitle("");
            setValue(5);
            setMinOrderRupees(20000);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Offer</span>
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          icon={Tag}
          label="Total Active Offers"
          value={offers.length}
        />
        <StatCard
          icon={Percent}
          label="Percentage Tiers"
          value={percentCount}
        />
        <StatCard
          icon={TrendingDown}
          label="Flat Rebates"
          value={flatCount}
        />
        <StatCard
          icon={Gift}
          label="Free Shipping Bands"
          value={freeShipCount}
        />
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-white border border-[#E4E8EF] rounded-2xl" />
          ))}
        </div>
      ) : offers.length === 0 ? (
        <Card className="text-center py-16 p-8 border-[#E4E8EF] bg-white">
          <div className="w-14 h-14 rounded-full bg-[#F5F8FC] border border-[#E4E8EF] flex items-center justify-center mx-auto mb-4 text-[#6B7A90]">
            <Tag className="w-7 h-7 text-[#002050]" />
          </div>
          <h3 className="font-extrabold text-[#002050] text-base">No active offers configured</h3>
          <p className="text-xs text-[#6B7A90] mt-1 max-w-sm mx-auto">
            Create percentage or flat discount bands to incentivize wholesale bulk purchase volume.
          </p>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden border-[#E4E8EF] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F8FC] text-[#6B7A90] font-bold border-b border-[#E4E8EF] uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-5">Offer Name & Description</th>
                  <th className="py-3.5 px-5">Discount Type</th>
                  <th className="py-3.5 px-5">Direct Benefit</th>
                  <th className="py-3.5 px-5">Minimum Order Threshold</th>
                  <th className="py-3.5 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8EF]">
                {offers.map((o) => (
                  <tr key={o._id} className="hover:bg-[#F5F8FC]/50 transition">
                    <td className="py-4 px-5">
                      <div className="font-extrabold text-[#002050] text-sm">{o.title}</div>
                      <div className="text-[11px] text-[#6B7A90]">
                        Created: {new Date(o.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#F5F8FC] border border-[#E4E8EF] text-[#44546C]">
                        {o.type.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-4 px-5 font-black text-[#F26A21] text-sm">
                      {o.type === "percent"
                        ? `${o.value}% OFF`
                        : o.type === "free_shipping"
                        ? "100% Free Shipping"
                        : `₹${o.value} OFF`}
                    </td>
                    <td className="py-4 px-5 font-bold text-[#002050]">
                      {formatPaiseToINR(o.minOrderPaise)}
                    </td>
                    <td className="py-4 px-5">
                      <StatusChip status={o.status || "ACTIVE"} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Offer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#002050]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-[#E4E8EF] relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 text-[#6B7A90] hover:text-[#002050] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#F26A21]">
                VOLUME DISCOUNT
              </span>
              <h3 className="font-black text-[#002050] text-xl">Create Offer Band</h3>
              <p className="text-xs text-[#6B7A90] mt-1">
                Configure minimum order value requirements and wholesale benefits.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#D64545] text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Offer Title / Label *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bulk Tier 1 - 5% Off Orders Above ₹20,000"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#002050] block mb-1">Discount Type *</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as "percent" | "flat" | "free_shipping")}
                    className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                  >
                    <option value="percent">Percentage Discount (%)</option>
                    <option value="flat">Flat Cash Discount (₹)</option>
                    <option value="free_shipping">Free Shipping Waiver</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#002050] block mb-1">
                    Value ({type === "percent" ? "%" : "₹"}) *
                  </label>
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                    disabled={type === "free_shipping"}
                    className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21] disabled:opacity-40"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Minimum Order Threshold in Rupees (₹) *
                </label>
                <input
                  type="number"
                  value={minOrderRupees}
                  onChange={(e) => setMinOrderRupees(parseFloat(e.target.value) || 0)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={saving || !title.trim()}
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Save Offer
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
