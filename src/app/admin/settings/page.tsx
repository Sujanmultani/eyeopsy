"use client";

import { useEffect, useState } from "react";
import {
  SlidersHorizontal,
  Save,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Info,
} from "lucide-react";

interface SettingsState {
  firstOrderMinQty: number;
  repeatOrderMinQty: number;
  minQtyScope: "cart_total" | "per_product";
  updatedAt?: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingsState>({
    firstOrderMinQty: 50,
    repeatOrderMinQty: 100,
    minQtyScope: "cart_total",
  });
  const [firstOrderMinQty, setFirstOrderMinQty] = useState<number>(50);
  const [repeatOrderMinQty, setRepeatOrderMinQty] = useState<number>(100);
  const [minQtyScope, setMinQtyScope] = useState<"cart_total" | "per_product">("cart_total");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSettings() {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/settings");
        if (!res.ok) {
          throw new Error("Failed to load settings");
        }
        const data = await res.json();
        setSettings(data);
        setFirstOrderMinQty(data.firstOrderMinQty);
        setRepeatOrderMinQty(data.repeatOrderMinQty);
        setMinQtyScope(data.minQtyScope);
      } catch (err: unknown) {
        const e = err as Error;
        setError(e.message || "Could not load platform settings");
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!reason.trim()) {
      setError("A justification reason is required to update order rule settings.");
      return;
    }

    if (firstOrderMinQty < 1 || repeatOrderMinQty < 1) {
      setError("Minimum order quantities must be at least 1 unit.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstOrderMinQty: Number(firstOrderMinQty),
          repeatOrderMinQty: Number(repeatOrderMinQty),
          minQtyScope,
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update platform settings");
      }

      setSettings(data.settings);
      setSuccess("Platform minimum order settings updated successfully! Changes take effect immediately across all merchant checkouts.");
      setReason("");
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to update settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2A5B]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[#0B2A5B] flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-[#F26A21]" />
          Platform Order Rules & Minimum Quantities
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Configure wholesale buyer thresholds for first-time versus repeat optical merchants.
        </p>
      </div>

      {/* Info card */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
        <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold">Strict Server-Enforced Rules</span>
          <p className="text-amber-800">
            EYEOPSY enforces quantity minimums on every order creation, quotation request, and Razorpay payment initialization. Single-unit and below-minimum carts are rejected with HTTP 422 immediately.
          </p>
        </div>
      </div>

      {/* Feedback alerts */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Settings Form */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* First Order Min Qty */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              First Order Minimum Qty (Units)
            </label>
            <input
              type="number"
              min={1}
              value={firstOrderMinQty}
              onChange={(e) => setFirstOrderMinQty(parseInt(e.target.value, 10) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2A5B] font-mono font-bold"
              required
            />
            <p className="text-[11px] text-slate-400">
              Applies to newly approved merchants where completed order count is 0 (Default: 50).
            </p>
          </div>

          {/* Repeat Order Min Qty */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Repeat Order Minimum Qty (Units)
            </label>
            <input
              type="number"
              min={1}
              value={repeatOrderMinQty}
              onChange={(e) => setRepeatOrderMinQty(parseInt(e.target.value, 10) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2A5B] font-mono font-bold"
              required
            />
            <p className="text-[11px] text-slate-400">
              Applies to returning merchants who have at least 1 completed paid order (Default: 100).
            </p>
          </div>
        </div>

        {/* Scope Selector */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Minimum Quantity Scope
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                minQtyScope === "cart_total"
                  ? "border-[#0B2A5B] bg-blue-50/50 shadow-sm ring-1 ring-[#0B2A5B]"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="minQtyScope"
                value="cart_total"
                checked={minQtyScope === "cart_total"}
                onChange={() => setMinQtyScope("cart_total")}
                className="mt-0.5 text-[#0B2A5B]"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-900 block">Cart Total (Aggregate)</span>
                <span className="text-slate-500">
                  Total sum of all lens lines and products in the order must meet or exceed minimum units.
                </span>
              </div>
            </label>

            <label
              className={`p-4 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                minQtyScope === "per_product"
                  ? "border-[#0B2A5B] bg-blue-50/50 shadow-sm ring-1 ring-[#0B2A5B]"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="minQtyScope"
                value="per_product"
                checked={minQtyScope === "per_product"}
                onChange={() => setMinQtyScope("per_product")}
                className="mt-0.5 text-[#0B2A5B]"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-900 block">Per Product (Line Item)</span>
                <span className="text-slate-500">
                  Every individual product line item in the order must satisfy the minimum required units.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Reason field (mandatory per RULES.md) */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#F26A21]" />
            Audit Log Justification Reason (Required)
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Seasonal wholesale adjustment approved by operational committee"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]"
            required
          />
          <p className="text-[11px] text-slate-400">
            Recorded in the immutable system AuditLog with before/after snapshots for accountability.
          </p>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <span className="text-[11px] text-slate-400">
            Last Updated: {settings.updatedAt ? new Date(settings.updatedAt).toLocaleString("en-IN") : "Default settings"}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2A5B] hover:bg-[#071C3D] text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4 text-[#F26A21]" />
            )}
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}
