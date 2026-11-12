"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Filter,
  CreditCard,
  RotateCw,
  Archive,
  Users,
  ArrowRight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { formatPaise } from "@/server/lib/indianCurrency";

interface ApprovalPayload {
  orderNo?: string;
  variantSku?: string;
  utr?: string;
  reason?: string;
  amountPaise?: number;
  qty?: number;
  [key: string]: unknown;
}

interface ApprovalRequestItem {
  id: string;
  type: "manual_payment" | "refund" | "stock_adjustment";
  status: "pending" | "approved" | "rejected";
  payload: ApprovalPayload;
  requestedBy: { email?: string; adminRole?: string };
  decidedBy?: { email?: string; adminRole?: string };
  decisionReason?: string;
  decidedAt?: string;
  executionError?: string;
  createdAt: string;
}

export default function AdminApprovalsPage() {
  const [requests, setRequests] = useState<ApprovalRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [actionModal, setActionModal] = useState<{
    request: ApprovalRequestItem;
    action: "approve" | "reject";
  } | null>(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(
          `/api/admin/approvals?status=${statusFilter}&type=${typeFilter}`
        );
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setRequests(data.requests || []);
          }
        }
      } catch {
        // ignore
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [statusFilter, typeFilter]);

  async function refetchRequests() {
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/admin/approvals?status=${statusFilter}&type=${typeFilter}`
      );
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDecisionSubmit() {
    if (!actionModal) return;
    if (!reason.trim() || reason.trim().length < 3) {
      setErrorMessage("A decision reason (minimum 3 characters) is strictly mandatory.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/approvals/${actionModal.request.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionModal.action,
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Decision failed to process");
      }

      setToastMessage(
        `Request successfully ${actionModal.action === "approve" ? "approved" : "rejected"}!`
      );
      setActionModal(null);
      setReason("");
      refetchRequests();
    } catch (err: unknown) {
      setErrorMessage((err as Error).message || "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      <PageHeader
        eyebrow="DUAL-CONTROL GOVERNANCE"
        title="Approvals"
        titleAccent="Queue"
        subtitle="Two-person rule enforcement for high-value financial transactions, refunds, and bulk stock adjustments."
      />

      {/* Banner linking to Merchant Onboarding Approvals */}
      <div className="bg-gradient-to-r from-[#002050] to-[#003882] text-white p-4 sm:p-5 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#F26A21]" />
          </div>
          <div>
            <p className="text-sm font-bold">Looking to review &amp; approve Merchant Applications?</p>
            <p className="text-xs text-white/80">
              New retailer KYC and registration applications are verified under Merchant Accounts.
            </p>
          </div>
        </div>
        <Link
          href="/admin/merchants?status=submitted,under_review"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F26A21] hover:bg-[#E05910] text-white text-xs font-bold rounded-xl transition shadow-xs whitespace-nowrap self-start sm:self-center"
        >
          <span>Merchant Approvals</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Toast */}
      {toastMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2">
          {["pending", "approved", "rejected", "all"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors ${
                statusFilter === status
                  ? "bg-[#002050] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-semibold text-slate-700 focus:outline-none"
          >
            <option value="all">All Request Types</option>
            <option value="manual_payment">Manual Payments</option>
            <option value="refund">Refunds</option>
            <option value="stock_adjustment">Stock Adjustments</option>
          </select>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-sm animate-pulse">
            Loading approval queue...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm flex flex-col items-center gap-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            <span>No approval requests matching this view.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Subject & Details</th>
                  <th className="py-3.5 px-4">Amount / Qty</th>
                  <th className="py-3.5 px-4">Requested By</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {requests.map((req) => {
                  const isManualPayment = req.type === "manual_payment";
                  const isRefund = req.type === "refund";
                  const isStock = req.type === "stock_adjustment";

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-800">
                          {isManualPayment && <CreditCard className="w-3 h-3 text-[#F26A21]" />}
                          {isRefund && <RotateCw className="w-3 h-3 text-rose-500" />}
                          {isStock && <Archive className="w-3 h-3 text-indigo-500" />}
                          <span className="capitalize">{req.type.replace("_", " ")}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#002050]">
                          {req.payload?.orderNo ? `Order ${req.payload.orderNo}` : req.payload?.variantSku || "Request"}
                        </div>
                        {req.payload?.utr && (
                          <div className="text-[11px] font-mono text-slate-500">
                            UTR: {req.payload.utr}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {req.payload?.reason || "No notes"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-[#002050]">
                        {req.payload?.amountPaise !== undefined
                          ? formatPaise(req.payload.amountPaise)
                          : `${req.payload?.qty || 0} units`}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-xs font-semibold text-slate-900">
                          {req.requestedBy?.email || "Admin"}
                        </div>
                        <div className="text-[10px] text-slate-400 capitalize">
                          {req.requestedBy?.adminRole || "Admin"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            req.status === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : req.status === "rejected"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 font-mono text-xs">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {req.status === "pending" ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setActionModal({ request: req, action: "approve" })}
                              className="px-2.5 py-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setActionModal({ request: req, action: "reject" })}
                              className="px-2.5 py-1 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            Decided by {req.decidedBy?.email?.split("@")[0] || "Admin"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Decision Dialog Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setActionModal(null)}
          />

          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 border border-slate-200 z-10 animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-[#002050] capitalize">
              {actionModal.action} {actionModal.request.type.replace("_", " ")}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Dual-control validation requires a written audit rationale from the approving administrator.
            </p>

            {errorMessage && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMessage}
              </div>
            )}

            <div className="mt-4 p-3 bg-slate-50 rounded-xl text-xs space-y-1 font-mono">
              <div>Type: {actionModal.request.type}</div>
              <div>
                Amount/Qty:{" "}
                {actionModal.request.payload?.amountPaise
                  ? formatPaise(actionModal.request.payload.amountPaise)
                  : `${actionModal.request.payload?.qty} units`}
              </div>
              {actionModal.request.payload?.utr && (
                <div>UTR: {actionModal.request.payload.utr}</div>
              )}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Decision Reason (Mandatory)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="State verified bank transaction, authorization reference, or operational review note..."
                rows={3}
                className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setActionModal(null);
                  setErrorMessage(null);
                }}
              >
                Cancel
              </Button>
              <button
                type="button"
                onClick={handleDecisionSubmit}
                disabled={isSubmitting}
                className={`px-4 py-2 text-xs font-bold text-white rounded-xl transition-colors ${
                  actionModal.action === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                } disabled:opacity-50`}
              >
                {isSubmitting
                  ? "Processing..."
                  : `Confirm ${actionModal.action === "approve" ? "Approval" : "Rejection"}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
