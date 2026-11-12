"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPaiseToINR } from "@/lib/format";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  History,
  Send,
  Loader2,
  Building2,
  Calendar,
  FileText,
  ShieldCheck,
  Edit3,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { Button } from "@/components/ui/Button";

interface AdminQuotationLine {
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

interface AdminQuotationDetail {
  _id: string;
  quotationNo: string;
  status: string;
  merchantId?: {
    _id: string;
    businessName: string;
    email: string;
  };
  lines: AdminQuotationLine[];
  subtotalPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  remarks?: string;
  validTill: string;
  terms?: string[];
  versions: QuotationVersion[];
  createdAt: string;
}

export default function AdminQuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [loading, setLoading] = useState(true);
  const [quotation, setQuotation] = useState<AdminQuotationDetail | null>(null);

  // Editable fields
  const [editableLines, setEditableLines] = useState<
    Array<{
      variantSku: string;
      quotedUnitPricePaise: number;
      gstRatePercent: number;
      qty: number;
    }>
  >([]);
  const [shippingINR, setShippingINR] = useState("0");
  const [validTillDate, setValidTillDate] = useState("");
  const [termsText, setTermsText] = useState("");
  const [remarks, setRemarks] = useState("");
  const [editReason, setEditReason] = useState("");

  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadQuotation() {
      try {
        const res = await fetch(`/api/admin/quotations/${id}`);
        if (!res.ok) {
          router.push("/admin/quotations");
          return;
        }
        const data = await res.json();
        if (active && data.quotation) {
          const q = data.quotation;
          setQuotation(q);
          setEditableLines(
            q.lines.map((l: AdminQuotationLine) => ({
              variantSku: l.variantSku,
              quotedUnitPricePaise: l.quotedUnitPricePaise,
              gstRatePercent: l.gstRatePercent,
              qty: l.qty,
            }))
          );
          setShippingINR(String((q.shippingPaise || 0) / 100));
          setValidTillDate(
            q.validTill ? new Date(q.validTill).toISOString().slice(0, 10) : ""
          );
          setTermsText((q.terms || []).join("\n"));
          setRemarks(q.remarks || "");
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

  function handleLinePriceChange(variantSku: string, inrString: string) {
    const val = parseFloat(inrString);
    const paise = isNaN(val) ? 0 : Math.round(val * 100);

    setEditableLines((prev) =>
      prev.map((l) =>
        l.variantSku === variantSku ? { ...l, quotedUnitPricePaise: paise } : l
      )
    );
  }

  // Calculate live totals for the editable quote
  const liveSubtotalPaise = editableLines.reduce((acc, el) => {
    return acc + el.qty * (el.quotedUnitPricePaise || 0);
  }, 0);

  const liveGstPaise = editableLines.reduce((acc, el) => {
    const lineSub = el.qty * (el.quotedUnitPricePaise || 0);
    return acc + Math.round((lineSub * el.gstRatePercent) / 100);
  }, 0);

  const liveShippingPaise = Math.round(parseFloat(shippingINR || "0") * 100);
  const liveGrandTotalPaise = liveSubtotalPaise + liveGstPaise + (isNaN(liveShippingPaise) ? 0 : liveShippingPaise);

  async function handleAction(
    actionType: "approve_and_send" | "request_info" | "modify" | "reject"
  ) {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!editReason.trim()) {
      setErrorMsg("A reason is mandatory for any quotation edit or status change.");
      return;
    }

    setSavingAction(actionType);
    try {
      const shippingPaise = Math.round(parseFloat(shippingINR || "0") * 100);
      const terms = termsText
        .split("\n")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/admin/quotations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionType,
          lines: editableLines,
          shippingPaise,
          validTill: validTillDate ? new Date(validTillDate) : undefined,
          terms,
          remarks,
          reason: editReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Action failed");
      }

      setQuotation(data.quotation);
      setEditReason("");
      setSuccessMsg(`Quotation updated successfully: Action '${actionType.replace(/_/g, " ")}' applied.`);
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || "Failed to update quotation");
    } finally {
      setSavingAction(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-7xl font-sans pb-16">
        <div className="h-6 bg-[#E4E8EF] rounded w-1/4" />
        <div className="h-40 bg-white border border-[#E4E8EF] rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-96 bg-white border border-[#E4E8EF] rounded-2xl" />
          <div className="h-96 bg-white border border-[#E4E8EF] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!quotation) {
    return (
      <Card className="text-center py-16 max-w-xl mx-auto border-[#E4E8EF] bg-white">
        <p className="text-[#6B7A90] mb-4 text-sm font-semibold">Quotation request not found.</p>
        <Link href="/admin/quotations">
          <Button variant="secondary" size="sm">
            Return to Quotations
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl font-sans pb-16">
      {/* Top Navigation & Header */}
      <div>
        <Link
          href="/admin/quotations"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#6B7A90] hover:text-[#002050] transition mb-3"
        >
          <ArrowLeft className="w-4 h-4 text-[#F26A21]" />
          <span>BACK TO QUOTATIONS</span>
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <PageHeader
            eyebrow="QUOTATION REVIEW"
            title={quotation.quotationNo}
            subtitle={`Requested on ${new Date(quotation.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}`}
          />
          <div>
            <StatusChip status={quotation.status} size="md" />
          </div>
        </div>
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-2xl text-[#D64545] text-xs font-semibold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl text-[#1E8E5A] text-xs font-semibold flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Two-Column Layout: Request on Left vs Editable Quote on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ================= LEFT COLUMN: Merchant Request Details (5 cols) ================= */}
        <div className="lg:col-span-5 space-y-6">
          {/* Merchant Card */}
          <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-4">
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#F26A21]" />
              Merchant Information
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#E4E8EF]/60">
                <span className="text-[#6B7A90] font-semibold">Business Name</span>
                <span className="font-bold text-[#002050]">
                  {quotation.merchantId?.businessName || "Unknown"}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E4E8EF]/60">
                <span className="text-[#6B7A90] font-semibold">Email Contact</span>
                <span className="font-mono text-[#44546C] font-semibold">
                  {quotation.merchantId?.email || "N/A"}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#E4E8EF]/60">
                <span className="text-[#6B7A90] font-semibold">Total Line Items</span>
                <span className="font-bold text-[#002050]">{quotation.lines.length} items</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#6B7A90] font-semibold">Current Recorded Total</span>
                <span className="font-bold text-[#002050]">
                  {formatPaiseToINR(quotation.grandTotalPaise)}
                </span>
              </div>
            </div>
          </Card>

          {/* Requested Items Snapshot */}
          <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-4">
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#F26A21]" />
              Requested Product Lines
            </h3>

            <div className="space-y-3">
              {quotation.lines.map((line, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-[#F5F8FC] rounded-xl border border-[#E4E8EF] flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#002050]">{line.name}</div>
                    <div className="text-[11px] text-[#6B7A90] font-mono mt-0.5">
                      SKU: {line.variantSku} {line.hsn ? `• HSN: ${line.hsn}` : ""}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="px-2.5 py-1 bg-white border border-[#E4E8EF] rounded-lg text-xs font-black text-[#002050]">
                      Qty: {line.qty}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Version History */}
          <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-4">
            <div className="flex items-center gap-2 font-extrabold text-[#002050] text-sm uppercase tracking-wider border-b border-[#E4E8EF] pb-3">
              <History className="w-4 h-4 text-[#F26A21]" />
              <span>Version History ({quotation.versions?.length || 0})</span>
            </div>

            {quotation.versions && quotation.versions.length > 0 ? (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {quotation.versions.map((ver, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#F5F8FC] rounded-xl border border-[#E4E8EF] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 bg-[#002050] text-white rounded font-mono font-bold text-[10px]">
                        v{ver.version}
                      </span>
                      <span className="text-[10px] text-[#6B7A90] font-semibold">
                        {new Date(ver.at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="text-[#002050] font-semibold">{ver.reason || "Updated terms"}</div>
                    <div className="text-[11px] text-[#6B7A90]">By admin ID: {ver.by}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#6B7A90]">No previous revisions recorded.</p>
            )}
          </Card>
        </div>

        {/* ================= RIGHT COLUMN: Editable Quote & Actions (7 cols) ================= */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Pricing Editor */}
          <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
            <div className="border-b border-[#E4E8EF] pb-3 flex items-center justify-between">
              <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#F26A21]" />
                Editable Unit Rates & Quantities
              </h3>
              <span className="text-[11px] font-bold text-[#6B7A90]">
                INR (Excl. GST)
              </span>
            </div>

            <div className="space-y-4">
              {quotation.lines.map((line, idx) => {
                const currentEdit = editableLines.find((l) => l.variantSku === line.variantSku);
                const currentPricePaise = currentEdit?.quotedUnitPricePaise ?? line.quotedUnitPricePaise;
                const lineSub = line.qty * currentPricePaise;
                const lineGst = Math.round((lineSub * line.gstRatePercent) / 100);
                const lineTotal = lineSub + lineGst;

                return (
                  <div
                    key={idx}
                    className="p-4 bg-[#F5F8FC] rounded-2xl border border-[#E4E8EF] space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <div className="font-bold text-[#002050] text-sm">{line.name}</div>
                        <div className="text-[11px] text-[#6B7A90] font-mono">
                          {line.variantSku} • GST: {line.gstRatePercent}%
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-[#6B7A90] uppercase font-bold">Line Total</div>
                        <div className="text-sm font-black text-[#002050]">
                          {formatPaiseToINR(lineTotal)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E4E8EF]/60">
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90] block mb-1">
                          Quantity
                        </label>
                        <div className="p-2 bg-white border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] text-center">
                          {line.qty} units
                        </div>
                      </div>

                      <div className="col-span-1 sm:col-span-2">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90] block mb-1">
                          Quoted Unit Price (₹) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#6B7A90]">
                            ₹
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            value={((currentPricePaise || 0) / 100).toFixed(2)}
                            onChange={(e) => handleLinePriceChange(line.variantSku, e.target.value)}
                            className="w-full pl-7 pr-3 py-2 bg-white border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21] focus:ring-2 focus:ring-[#F26A21]/20 transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Terms, Validity & Shipping */}
          <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-4">
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider border-b border-[#E4E8EF] pb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#F26A21]" />
              Commercial Terms & Shipping
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Quotation Valid Until *
                </label>
                <input
                  type="date"
                  value={validTillDate}
                  onChange={(e) => setValidTillDate(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Shipping Charges (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-[#6B7A90]">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={shippingINR}
                    onChange={(e) => setShippingINR(e.target.value)}
                    className="w-full pl-7 pr-3 py-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-[#002050] block mb-1">
                  Terms & Conditions (One per line)
                </label>
                <textarea
                  rows={3}
                  value={termsText}
                  onChange={(e) => setTermsText(e.target.value)}
                  placeholder="e.g. 50% advance payment required upon acceptance"
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl font-mono text-xs text-[#44546C] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-[#002050] block mb-1">
                  Internal / Merchant Remarks
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Special festive margin applied"
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#44546C] focus:outline-none focus:border-[#F26A21]"
                />
              </div>
            </div>
          </Card>

          {/* Live Price Summary Box */}
          <Card className="p-6 bg-[#002050] text-white border-none shadow-md space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-widest text-[#F26A21]">
              Live Quote Total
            </h4>
            <div className="space-y-1.5 text-xs text-white/80">
              <div className="flex justify-between">
                <span>Items Subtotal:</span>
                <span className="font-bold text-white">{formatPaiseToINR(liveSubtotalPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span>Calculated GST:</span>
                <span className="font-bold text-white">{formatPaiseToINR(liveGstPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping Fee:</span>
                <span className="font-bold text-white">
                  {formatPaiseToINR(isNaN(liveShippingPaise) ? 0 : liveShippingPaise)}
                </span>
              </div>
              <div className="border-t border-white/20 pt-2 flex justify-between items-baseline text-sm">
                <span className="font-bold text-white">Grand Total Payable:</span>
                <span className="text-xl font-black text-[#F26A21]">
                  {formatPaiseToINR(liveGrandTotalPaise)}
                </span>
              </div>
            </div>
          </Card>

          {/* Action Box with Audit Rationale */}
          <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-4">
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#F26A21]" />
              Action Rationale (Audited)
            </h3>

            <div>
              <label className="font-bold text-[#002050] block mb-1 text-xs">
                Mandatory Change Reason / Decision Rationale *
              </label>
              <input
                type="text"
                required
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="e.g. Agreed on 10% volume discount for order exceeding 300 units"
                className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                variant="primary"
                onClick={() => handleAction("approve_and_send")}
                disabled={Boolean(savingAction)}
                className="flex items-center gap-2"
              >
                {savingAction === "approve_and_send" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Approve & Send to Merchant
              </Button>

              <Button
                variant="secondary"
                onClick={() => handleAction("modify")}
                disabled={Boolean(savingAction)}
              >
                {savingAction === "modify" && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
                Save & Prepare Quote
              </Button>

              <button
                type="button"
                onClick={() => handleAction("request_info")}
                disabled={Boolean(savingAction)}
                className="px-4 py-2.5 bg-[#F5F8FC] border border-[#E4E8EF] text-[#44546C] hover:bg-[#E4E8EF] rounded-full font-bold text-xs transition disabled:opacity-40"
              >
                Request More Info
              </button>

              <button
                type="button"
                onClick={() => handleAction("reject")}
                disabled={Boolean(savingAction)}
                className="px-4 py-2.5 bg-[#FEF2F2] border border-[#FECACA] text-[#D64545] hover:bg-[#FEE2E2] rounded-full font-bold text-xs transition disabled:opacity-40"
              >
                Reject Request
              </button>
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
}
