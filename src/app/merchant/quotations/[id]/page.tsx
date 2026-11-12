"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPaiseToINR } from "@/lib/format";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Loader2,
  History,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";

interface QuotationLine {
  variantSku: string;
  name: string;
  sku: string;
  hsn: string;
  qty: number;
  quotedUnitPricePaise: number;
  gstRatePercent: number;
  lineSubtotalPaise?: number;
  lineGstPaise?: number;
  lineTotalPaise?: number;
}

interface QuotationVersion {
  version: number;
  snapshot: Record<string, unknown>;
  by: string;
  at: string;
  reason?: string;
}

interface QuotationDetail {
  _id: string;
  quotationNo: string;
  status: string;
  lines: QuotationLine[];
  subtotalPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  remarks?: string;
  validTill: string;
  terms?: string[];
  versions: QuotationVersion[];
  convertedOrderId?: string;
  createdAt: string;
}

export default function MerchantQuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [loading, setLoading] = useState(true);
  const [quotation, setQuotation] = useState<QuotationDetail | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modal & Toast states replacing browser alert/confirm/prompt
  const [isAcceptOpen, setIsAcceptOpen] = useState(false);
  const [isDeclineOpen, setIsDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [toast, setToast] = useState<{ type: "success" | "danger" | "warning"; message: string } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadQuotation() {
      try {
        const res = await fetch(`/api/merchant/quotations/${id}`);
        if (!res.ok) {
          router.push("/merchant/quotations");
          return;
        }
        const data = await res.json();
        if (active) {
          setQuotation(data.quotation);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuotation();
    return () => {
      active = false;
    };
  }, [id, router]);

  async function handleConfirmAccept() {
    setIsAcceptOpen(false);
    setActionError(null);
    setActionLoading(true);

    try {
      const res = await fetch(`/api/merchant/quotations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to accept quotation");
      }

      setToast({ type: "success", message: "Quotation accepted! Converting to wholesale order..." });
      setTimeout(() => {
        router.push(`/merchant/orders/${data.orderId}`);
      }, 800);
    } catch (err: unknown) {
      setActionError((err as Error).message || "Acceptance failed");
      setToast({ type: "danger", message: (err as Error).message || "Acceptance failed" });
      setActionLoading(false);
    }
  }

  async function handleConfirmDecline() {
    setIsDeclineOpen(false);
    setActionError(null);
    setActionLoading(true);

    try {
      const res = await fetch(`/api/merchant/quotations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", reason: declineReason.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reject quotation");
      }

      setQuotation(data.quotation);
      setToast({ type: "success", message: "Quotation declined successfully." });
    } catch (err: unknown) {
      setActionError((err as Error).message || "Rejection failed");
      setToast({ type: "danger", message: (err as Error).message || "Rejection failed" });
    } finally {
      setActionLoading(false);
      setDeclineReason("");
    }
  }

  async function handleReQuote() {
    setActionError(null);
    setActionLoading(true);

    try {
      const res = await fetch(`/api/merchant/quotations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "re_quote", remarks: `Re-quote requested from ${quotation?.quotationNo}` }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to request re-quote");
      }

      setToast({ type: "success", message: `New re-quote request created: ${data.quotation.quotationNo}` });
      setTimeout(() => {
        router.push(`/merchant/quotations/${data.quotation._id}`);
      }, 800);
    } catch (err: unknown) {
      setActionError((err as Error).message || "Re-quote request failed");
      setToast({ type: "danger", message: (err as Error).message || "Re-quote request failed" });
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-4xl mx-auto">
        <div className="h-6 bg-surface-soft rounded w-1/4" />
        <div className="h-40 bg-surface-soft rounded-2xl" />
        <div className="h-64 bg-surface-soft rounded-2xl" />
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="text-center py-16">
        <p className="text-text-muted mb-4">Quotation not found.</p>
        <Link href="/merchant/quotations">
          <Button variant="primary">Return to Quotations</Button>
        </Link>
      </div>
    );
  }

  const isExpired = new Date(quotation.validTill) < new Date() && !["accepted", "converted"].includes(quotation.status);
  const canAccept = quotation.status === "sent" && !isExpired;

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/merchant/quotations"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-eyebrow hover:text-navy transition uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Quotations
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
              {quotation.quotationNo}
            </h1>
            <StatusChip status={isExpired && quotation.status !== "expired" ? "expired" : quotation.status} />
          </div>
        </div>

        {/* Action Buttons if Sent */}
        {canAccept && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDeclineOpen(true)}
              disabled={actionLoading}
              className="text-status-danger border-status-danger/30 hover:bg-status-danger/10"
            >
              Decline Quote
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAcceptOpen(true)}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-1.5" /> Accept & Place Order
                </>
              )}
            </Button>
          </div>
        )}

        {/* Re-Quote action if rejected or expired */}
        {(quotation.status === "rejected" || isExpired) && (
          <Button
            variant="primary"
            size="sm"
            onClick={handleReQuote}
            disabled={actionLoading}
          >
            <RotateCcw className="w-4 h-4 mr-1.5" /> Request Re-Quote
          </Button>
        )}
      </div>

      {actionError && (
        <div className="p-4 rounded-xl bg-status-danger/10 border border-status-danger/30 flex items-center gap-2 text-status-danger text-xs font-semibold">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Overview Card */}
      <Card className="p-6 border-border space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-text-muted block mb-1">Generated Date</span>
            <span className="font-bold text-navy">
              {new Date(quotation.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>

          <div>
            <span className="text-text-muted block mb-1">Quotation Validity</span>
            <span className={`font-bold ${isExpired ? "text-status-danger" : "text-navy"}`}>
              {new Date(quotation.validTill).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
              {isExpired ? " (Expired)" : ""}
            </span>
          </div>

          <div>
            <span className="text-text-muted block mb-1">Linked Order</span>
            {quotation.convertedOrderId ? (
              <Link
                href={`/merchant/orders/${quotation.convertedOrderId}`}
                className="font-bold text-orange hover:underline"
              >
                View Confirmed Order
              </Link>
            ) : (
              <span className="font-semibold text-text-muted">None (Pending)</span>
            )}
          </div>
        </div>

        {quotation.remarks && (
          <div className="pt-3 border-t border-border text-xs text-text-body">
            <span className="font-bold text-navy">Admin Remarks:</span> {quotation.remarks}
          </div>
        )}
      </Card>

      {/* Line Items Table */}
      <Card className="p-6 border-border space-y-4">
        <h2 className="text-sm font-bold text-navy uppercase tracking-wider">
          Quoted Wholesale Batches
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-text-muted">
                <th className="pb-2.5 font-bold uppercase tracking-wider">Item Details</th>
                <th className="pb-2.5 font-bold uppercase tracking-wider">HSN</th>
                <th className="pb-2.5 font-bold uppercase tracking-wider text-right">Qty</th>
                <th className="pb-2.5 font-bold uppercase tracking-wider text-right">Quoted Rate</th>
                <th className="pb-2.5 font-bold uppercase tracking-wider text-right">GST %</th>
                <th className="pb-2.5 font-bold uppercase tracking-wider text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {quotation.lines.map((line, idx) => (
                <tr key={idx} className="hover:bg-surface-soft/60">
                  <td className="py-3 font-semibold text-navy">
                    {line.name}
                    <div className="text-[10px] text-text-muted font-mono">{line.sku}</div>
                  </td>
                  <td className="py-3 font-mono text-text-muted">{line.hsn}</td>
                  <td className="py-3 text-right font-bold text-navy">{line.qty}</td>
                  <td className="py-3 text-right font-semibold text-text-body">
                    {formatPaiseToINR(line.quotedUnitPricePaise)}
                  </td>
                  <td className="py-3 text-right text-text-muted">{line.gstRatePercent}%</td>
                  <td className="py-3 text-right font-bold text-navy">
                    {formatPaiseToINR(line.lineTotalPaise || line.quotedUnitPricePaise * line.qty)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div className="border-t border-border pt-4 space-y-1.5 text-xs max-w-xs ml-auto text-text-body">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span className="font-semibold text-navy">{formatPaiseToINR(quotation.subtotalPaise)}</span>
          </div>
          <div className="flex justify-between">
            <span>GST:</span>
            <span className="font-semibold text-navy">{formatPaiseToINR(quotation.gstPaise)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping:</span>
            <span className="text-status-success font-bold">
              {quotation.shippingPaise === 0 ? "Free B2B Transit" : formatPaiseToINR(quotation.shippingPaise)}
            </span>
          </div>
          <div className="flex justify-between text-navy font-black text-base pt-2 border-t border-border">
            <span>Quoted Total:</span>
            <span className="text-navy">{formatPaiseToINR(quotation.grandTotalPaise)}</span>
          </div>
        </div>
      </Card>

      {/* Version History */}
      {quotation.versions && quotation.versions.length > 0 && (
        <Card className="p-6 border-border space-y-3">
          <div className="flex items-center gap-2 font-bold text-navy text-sm border-b border-border pb-3 uppercase tracking-wider text-[11px]">
            <History className="w-4 h-4 text-orange" />
            <span>Quotation Revision History</span>
          </div>

          <div className="space-y-2.5">
            {quotation.versions.map((ver, idx) => (
              <div key={idx} className="flex items-start gap-3 text-xs">
                <div className="px-2 py-0.5 bg-surface-soft text-navy rounded font-mono font-bold text-[10px] border border-border">
                  v{ver.version}
                </div>
                <div className="flex-1">
                  <div className="text-navy font-medium">{ver.reason || "Revision made"}</div>
                  <div className="text-[11px] text-text-muted mt-0.5">
                    {new Date(ver.at).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Accept Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isAcceptOpen}
        title="Accept Quotation"
        message={`Are you sure you want to accept quotation ${quotation.quotationNo} and convert it into a confirmed wholesale order?`}
        confirmLabel="Accept & Place Order"
        isLoading={actionLoading}
        onConfirm={handleConfirmAccept}
        onCancel={() => setIsAcceptOpen(false)}
      />

      {/* Decline Reason Dialog */}
      {isDeclineOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/50 backdrop-blur-xs">
          <div
            className="w-full max-w-md bg-surface rounded-2xl border border-border shadow-2xl p-6 space-y-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-navy">Decline Quotation</h3>
              <button
                type="button"
                onClick={() => setIsDeclineOpen(false)}
                aria-label="Close dialog"
                className="text-text-muted hover:text-navy p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-text-body">
              Please provide an optional reason for declining this quotation to help us adjust future pricing:
            </p>

            <textarea
              aria-label="Reason for declining quotation"
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="e.g. Budget constraints, quantity requirement changed..."
              className="w-full p-3 rounded-xl border border-border text-sm text-text-body focus:ring-2 focus:ring-orange focus:outline-none"
            />

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <Button
                variant="ghost"
                size="md"
                onClick={() => setIsDeclineOpen(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="md"
                onClick={handleConfirmDecline}
                isLoading={actionLoading}
              >
                Decline Quote
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
