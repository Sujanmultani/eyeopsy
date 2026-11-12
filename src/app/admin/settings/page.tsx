"use client";

import { useEffect, useState } from "react";
import {
  Save,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Clock,
  Sparkles,
  Layers,
  ShieldAlert,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function AdminSettingsPage() {
  const [firstOrderMinQty, setFirstOrderMinQty] = useState<number>(50);
  const [repeatOrderMinQty, setRepeatOrderMinQty] = useState<number>(100);
  const [minQtyScope, setMinQtyScope] = useState<"cart_total" | "per_product">("cart_total");
  const [trialEnabled, setTrialEnabled] = useState<boolean>(false);
  const [trialQty, setTrialQty] = useState<number>(10);
  const [reservationMinutes, setReservationMinutes] = useState<number>(30);
  const [defaultGstPercent, setDefaultGstPercent] = useState<number>(18);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Reason-required dialog state
  const [showReasonDialog, setShowReasonDialog] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchSettings() {
      try {
        const res = await fetch("/api/admin/settings");
        if (!res.ok) {
          throw new Error("Failed to load settings");
        }
        const data = await res.json();
        if (active) {
          setFirstOrderMinQty(data.firstOrderMinQty ?? 50);
          setRepeatOrderMinQty(data.repeatOrderMinQty ?? 100);
          setMinQtyScope(data.minQtyScope ?? "cart_total");
          setTrialEnabled(Boolean(data.trialEnabled));
          setTrialQty(data.trialQty ?? 10);
          setReservationMinutes(data.reservationMinutes ?? 30);
          setDefaultGstPercent(data.defaultGstPercent ?? 18);
        }
      } catch (err: unknown) {
        const e = err as Error;
        if (active) {
          setError(e.message || "Could not load platform settings");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    fetchSettings();
    return () => {
      active = false;
    };
  }, []);

  function handleTriggerSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (firstOrderMinQty < 1 || repeatOrderMinQty < 1) {
      setError("Minimum order quantities must be at least 1 unit.");
      return;
    }

    // Open reason-required confirmation dialog
    setShowReasonDialog(true);
  }

  async function handleConfirmSave() {
    if (!reason.trim()) {
      setError("A justification reason is required to update order rule settings.");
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
          trialEnabled,
          trialQty: Number(trialQty),
          reservationMinutes: Number(reservationMinutes),
          defaultGstPercent: Number(defaultGstPercent),
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update platform settings");
      }

      setSuccess("Platform configuration updated successfully and recorded in immutable audit log.");
      setReason("");
      setShowReasonDialog(false);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to update settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-5xl font-sans pb-16">
        <div className="h-6 bg-[#E4E8EF] rounded w-1/4" />
        <div className="h-48 bg-white border border-[#E4E8EF] rounded-2xl" />
        <div className="h-48 bg-white border border-[#E4E8EF] rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl font-sans pb-16">
      {/* Title */}
      <PageHeader
        eyebrow="SYSTEM CONFIGURATION"
        title="Platform Settings &"
        titleAccent="Global Rules"
        subtitle="Configure minimum wholesale batch sizes, trial pack exemptions, stock reservation TTL, and tax defaults."
      />

      {error && (
        <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#D64545] flex items-center gap-3 text-xs font-semibold">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#1E8E5A] flex items-center gap-3 text-xs font-semibold">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleTriggerSave} className="space-y-6">
        
        {/* Grouped Card 1: Minimum Order Quantities (MOQ) */}
        <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
          <div className="border-b border-[#E4E8EF] pb-3 flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-[#F26A21]" />
            <h2 className="text-base font-extrabold text-[#002050] tracking-tight">
              Wholesale Minimum Order Quantities (MOQ)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#002050] mb-1.5">
                First Order Min Qty (Units) *
              </label>
              <input
                type="number"
                min={1}
                value={firstOrderMinQty}
                onChange={(e) => setFirstOrderMinQty(parseInt(e.target.value, 10) || 1)}
                className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                required
              />
              <p className="text-[11px] text-[#6B7A90] mt-1.5">
                Applied when merchant.completedOrderCount === 0 (Default: 50 units)
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#002050] mb-1.5">
                Repeat Order Min Qty (Units) *
              </label>
              <input
                type="number"
                min={1}
                value={repeatOrderMinQty}
                onChange={(e) => setRepeatOrderMinQty(parseInt(e.target.value, 10) || 1)}
                className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                required
              />
              <p className="text-[11px] text-[#6B7A90] mt-1.5">
                Applied when merchant has ≥ 1 completed orders (Default: 100 units)
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#002050] mb-1.5">
              Minimum Quantity Evaluation Scope
            </label>
            <select
              value={minQtyScope}
              onChange={(e) => setMinQtyScope(e.target.value as "cart_total" | "per_product")}
              className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
            >
              <option value="cart_total">Cart Total (Aggregated sum of all variant quantities across products)</option>
              <option value="per_product">Per Product (Each selected SKU must individually meet the minimum)</option>
            </select>
          </div>
        </Card>

        {/* Grouped Card 2: Trial Pack Order Rules */}
        <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
          <div className="border-b border-[#E4E8EF] pb-3 flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#F26A21]" />
            <h2 className="text-base font-extrabold text-[#002050] tracking-tight">
              Trial Pack Sample Rules
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-[#F5F8FC] rounded-2xl border border-[#E4E8EF]">
              <input
                type="checkbox"
                id="trialEnabled"
                checked={trialEnabled}
                onChange={(e) => setTrialEnabled(e.target.checked)}
                className="w-4 h-4 text-[#F26A21] focus:ring-[#F26A21] rounded"
              />
              <label htmlFor="trialEnabled" className="text-xs font-bold text-[#002050] cursor-pointer">
                Enable Merchant Trial Orders (Exempt from standard MOQ)
              </label>
            </div>

            <p className="text-[11px] text-[#6B7A90]">
              Allows newly verified optical merchants a single one-time small trial order to evaluate product quality before committing to wholesale batches.
            </p>

            <div className="max-w-xs">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#002050] mb-1.5">
                Trial Max Quantity (Units)
              </label>
              <input
                type="number"
                min={1}
                value={trialQty}
                onChange={(e) => setTrialQty(parseInt(e.target.value, 10) || 1)}
                className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21]"
              />
            </div>
          </div>
        </Card>

        {/* Grouped Card 3: Stock Reservation & Inventory TTL */}
        <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
          <div className="border-b border-[#E4E8EF] pb-3 flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-[#F26A21]" />
            <h2 className="text-base font-extrabold text-[#002050] tracking-tight">
              Stock Reservation & Expiry
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#002050] mb-1.5">
                Stock Reservation TTL (Minutes) *
              </label>
              <input
                type="number"
                min={5}
                value={reservationMinutes}
                onChange={(e) => setReservationMinutes(parseInt(e.target.value, 10) || 30)}
                className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                required
              />
              <p className="text-[11px] text-[#6B7A90] mt-1.5">
                Duration unpaid checkout orders hold reserved warehouse stock before auto-release (Default: 30 min).
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#002050] mb-1.5">
                Default GST Rate (%) *
              </label>
              <input
                type="number"
                min={0}
                max={28}
                value={defaultGstPercent}
                onChange={(e) => setDefaultGstPercent(parseFloat(e.target.value) || 18)}
                className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                required
              />
              <p className="text-[11px] text-[#6B7A90] mt-1.5">
                Default GST percentage applied to optical lens care consumables (Standard: 18%).
              </p>
            </div>
          </div>
        </Card>

        {/* Submit trigger button */}
        <div className="flex justify-end pt-4">
          <Button
            type="submit"
            variant="primary"
            className="flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </Button>
        </div>
      </form>

      {/* Reason-Required Confirmation Dialog */}
      {showReasonDialog && (
        <div className="fixed inset-0 z-50 bg-[#002050]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-[#E4E8EF] relative">
            <button
              onClick={() => setShowReasonDialog(false)}
              className="absolute top-5 right-5 text-[#6B7A90] hover:text-[#002050] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="w-10 h-10 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] flex items-center justify-center text-[#D98A00] mb-3">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#F26A21]">
                AUDITED ACTION
              </span>
              <h3 className="font-black text-[#002050] text-xl">Confirm Settings Change</h3>
              <p className="text-xs text-[#6B7A90] mt-1">
                Every settings modification directly alters global pricing and MOQ validation. Please provide the regulatory or business rationale.
              </p>
            </div>

            <div className="space-y-2">
              <label className="font-bold text-[#002050] block text-xs">
                Mandatory Change Justification Reason <span className="text-[#D64545]">*</span>
              </label>
              <textarea
                required
                rows={3}
                placeholder="e.g. Approved by management for seasonal promotional batch or GST compliance update"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full p-3 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21] focus:ring-2 focus:ring-[#F26A21]/20 transition"
              />
              <p className="text-[10px] text-[#6B7A90]">
                This reason will be permanently committed to the immutable audit log along with your admin ID and timestamp.
              </p>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowReasonDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleConfirmSave}
                disabled={saving || !reason.trim()}
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                Confirm & Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
