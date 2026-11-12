"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPaiseToINR } from "@/lib/format";
import {
  CreditCard,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Loader2,
  X,
  TrendingUp,
  Receipt,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { StatusChip } from "@/components/ui/StatusChip";
import { Button } from "@/components/ui/Button";

interface PaymentItem {
  _id: string;
  orderId?: {
    _id: string;
    orderNo: string;
    grandTotalPaise: number;
    status: string;
    paymentStatus: string;
    paymentFlags?: {
      needsRefund: boolean;
      amountMismatch: boolean;
    };
  };
  merchantId?: {
    _id: string;
    businessName: string;
  };
  provider: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  amountPaise: number;
  type: string;
  status: string;
  method?: string;
  actorId?: string;
  createdAt: string;
}

interface OrderNeedingRefund {
  _id: string;
  orderNo: string;
  grandTotalPaise: number;
  merchantId?: {
    businessName: string;
  };
  paymentFlags?: {
    needsRefund: boolean;
    amountMismatch: boolean;
  };
  updatedAt: string;
}

export default function AdminPaymentsPage() {
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [needsRefundList, setNeedsRefundList] = useState<OrderNeedingRefund[]>([]);
  const [tab, setTab] = useState<"all" | "needs_refund">("all");

  // Manual payment modal state
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualOrderId, setManualOrderId] = useState("");
  const [manualAmountINR, setManualAmountINR] = useState("");
  const [manualMethod, setManualMethod] = useState("bank_transfer");
  const [manualReason, setManualReason] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      try {
        const [payRes, refundRes] = await Promise.all([
          fetch("/api/admin/payments"),
          fetch("/api/admin/payments?needsRefund=true"),
        ]);

        if (payRes.ok) {
          const payData = await payRes.json();
          if (active) setPayments(payData.payments || []);
        }

        if (refundRes.ok) {
          const refData = await refundRes.json();
          if (active) setNeedsRefundList(refData.ordersNeedingRefund || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  async function handleRecordManualPayment(e: React.FormEvent) {
    e.preventDefault();
    setManualError(null);

    const amount = parseFloat(manualAmountINR);
    if (!amount || amount <= 0) {
      setManualError("Enter a valid amount in rupees");
      return;
    }

    if (!manualReason.trim()) {
      setManualError("A reason is mandatory for manual payment entry");
      return;
    }

    setSubmittingManual(true);
    try {
      const amountPaise = Math.round(amount * 100);
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: manualOrderId.trim(),
          amountPaise,
          method: manualMethod,
          reason: manualReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to record manual payment");
      }

      setShowManualModal(false);
      setManualOrderId("");
      setManualAmountINR("");
      setManualReason("");

      // Reload
      const reload = await fetch("/api/admin/payments");
      if (reload.ok) {
        const reloadData = await reload.json();
        setPayments(reloadData.payments || []);
      }
    } catch (err: unknown) {
      setManualError((err as Error).message || "Error submitting payment");
    } finally {
      setSubmittingManual(false);
    }
  }

  const totalCapturedPaise = payments
    .filter((p) => p.status === "captured" || p.status === "SUCCESS")
    .reduce((sum, p) => sum + p.amountPaise, 0);

  return (
    <div className="space-y-8 max-w-7xl font-sans pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          eyebrow="FINANCIAL OPERATIONS"
          title="Payment Ledger &"
          titleAccent="Gateways"
          subtitle="Track append-only Razorpay charges, refunds, amount mismatches, and offline entries."
        />

        <Button
          variant="primary"
          onClick={() => setShowManualModal(true)}
          className="flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Record Manual Payment</span>
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          icon={TrendingUp}
          label="Total Captured Inflow"
          value={formatPaiseToINR(totalCapturedPaise)}
        />
        <StatCard
          icon={CreditCard}
          label="Total Transactions"
          value={payments.length}
        />
        <StatCard
          icon={AlertTriangle}
          label="Needs Refund Queue"
          value={needsRefundList.length}
        />
        <StatCard
          icon={Receipt}
          label="Manual Offline Entries"
          value={payments.filter((p) => p.provider === "manual").length}
        />
      </div>

      {/* Tabs */}
      <Card className="p-4 bg-white border border-[#E4E8EF] shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setTab("all")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
              tab === "all"
                ? "bg-[#002050] text-white shadow-sm"
                : "bg-[#F5F8FC] text-[#44546C] hover:bg-[#E4E8EF]/60 hover:text-[#002050]"
            }`}
          >
            All Payments ({payments.length})
          </button>
          <button
            onClick={() => setTab("needs_refund")}
            className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all ${
              tab === "needs_refund"
                ? "bg-[#D98A00] text-white shadow-sm"
                : "bg-[#FFFBEB] text-[#D98A00] border border-[#FDE68A] hover:bg-[#FEF3C7]"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Needs Refund Queue ({needsRefundList.length})</span>
          </button>
        </div>
      </Card>

      {/* Main Content Area */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-white border border-[#E4E8EF] rounded-2xl" />
          ))}
        </div>
      ) : tab === "needs_refund" ? (
        /* Needs Refund Queue */
        needsRefundList.length === 0 ? (
          <Card className="text-center py-16 p-8 border-[#E4E8EF] bg-white">
            <div className="w-14 h-14 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center mx-auto mb-4 text-[#1E8E5A]">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-[#002050] text-base">Needs Refund Queue Clean</h3>
            <p className="text-xs text-[#6B7A90] mt-1">
              No orders currently have late payment flags or pending refund issues.
            </p>
          </Card>
        ) : (
          <div className="bg-white border border-[#E4E8EF] rounded-2xl divide-y divide-[#E4E8EF] shadow-sm overflow-hidden">
            {needsRefundList.map((ord) => (
              <div
                key={ord._id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFFBEB]/30 hover:bg-[#FFFBEB]/60 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-black text-[#002050] text-base">{ord.orderNo}</span>
                    <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#D64545] uppercase tracking-wider">
                      Late Payment / Refund Flag
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7A90] flex items-center gap-3">
                    <span>
                      Merchant:{" "}
                      <strong className="text-[#002050]">{ord.merchantId?.businessName || "Unknown"}</strong>
                    </span>
                    <span className="w-1 h-1 rounded-full bg-[#E4E8EF]" />
                    <span>
                      Order Value:{" "}
                      <strong className="text-[#002050]">{formatPaiseToINR(ord.grandTotalPaise)}</strong>
                    </span>
                  </div>
                </div>

                <Link href={`/admin/orders/${ord._id}`}>
                  <Button variant="primary" size="sm" withArrow>
                    Review & Issue Refund
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        )
      ) : payments.length === 0 ? (
        <Card className="text-center py-16 p-8 border-[#E4E8EF] bg-white">
          <div className="w-14 h-14 rounded-full bg-[#F5F8FC] border border-[#E4E8EF] flex items-center justify-center mx-auto mb-4 text-[#6B7A90]">
            <CreditCard className="w-7 h-7 text-[#002050]" />
          </div>
          <h3 className="font-extrabold text-[#002050] text-base">No payment transactions recorded</h3>
          <p className="text-xs text-[#6B7A90] mt-1">
            Payment transactions processed via Razorpay or entered manually will appear in this ledger.
          </p>
        </Card>
      ) : (
        /* Payments Table */
        <Card className="p-0 overflow-hidden border-[#E4E8EF] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F8FC] text-[#6B7A90] font-bold border-b border-[#E4E8EF] uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-5">Date & Time</th>
                  <th className="py-3.5 px-5">Order Reference</th>
                  <th className="py-3.5 px-5">Merchant</th>
                  <th className="py-3.5 px-5">Type / Gateway</th>
                  <th className="py-3.5 px-5">Transaction ID</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8EF]">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-[#F5F8FC]/50 transition">
                    <td className="py-3.5 px-5 text-[#6B7A90] whitespace-nowrap font-medium">
                      {new Date(p.createdAt).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-[#002050]">
                      {p.orderId?.orderNo ? (
                        <Link
                          href={`/admin/orders/${p.orderId._id}`}
                          className="hover:text-[#F26A21] underline decoration-[#E4E8EF]"
                        >
                          {p.orderId.orderNo}
                        </Link>
                      ) : (
                        <span className="text-[#6B7A90]">N/A</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-[#002050]">
                      {p.merchantId?.businessName || "Unknown"}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#F5F8FC] border border-[#E4E8EF] text-[#44546C]">
                        {p.provider} • {p.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[11px] text-[#6B7A90]">
                      {p.razorpayPaymentId || p.razorpayOrderId || "Manual Entry"}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusChip status={p.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-5 text-right font-black text-[#002050] text-sm">
                      {formatPaiseToINR(p.amountPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Manual Payment Entry Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-[#002050]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-[#E4E8EF] relative">
            <button
              onClick={() => setShowManualModal(false)}
              className="absolute top-5 right-5 text-[#6B7A90] hover:text-[#002050] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#F26A21]">
                OFFLINE SETTLEMENT
              </span>
              <h3 className="font-black text-[#002050] text-xl">Record Manual Payment</h3>
              <p className="text-xs text-[#6B7A90] mt-1">
                Only use this for verified NEFT/RTGS bank transfers or manual offline settlements. This entry is permanently audited.
              </p>
            </div>

            {manualError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#D64545] text-xs font-semibold">
                {manualError}
              </div>
            )}

            <form onSubmit={handleRecordManualPayment} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Order MongoDB ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 64f1a2b3c4d5e6f7..."
                  value={manualOrderId}
                  onChange={(e) => setManualOrderId(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl font-mono text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Amount in Rupees (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 15000.00"
                  value={manualAmountINR}
                  onChange={(e) => setManualAmountINR(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-bold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">Payment Method</label>
                <select
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                >
                  <option value="bank_transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                  <option value="cheque">Cheque Settlement</option>
                  <option value="cash_deposit">Direct Bank Cash Deposit</option>
                  <option value="credit_adjustment">Credit Adjustment</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Mandatory Reason & UTR Reference *
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="UTR reference, bank journal code, purpose..."
                  value={manualReason}
                  onChange={(e) => setManualReason(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowManualModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={submittingManual}
                >
                  {submittingManual && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Confirm Payment Entry
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
