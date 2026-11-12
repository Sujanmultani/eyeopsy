"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPaiseToINR } from "@/lib/format";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Truck,
  RotateCcw,
  Download,
  AlertTriangle,
  ExternalLink,
  Printer,
  History,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { FormField } from "@/components/ui/FormField";

interface StatusHistoryItem {
  status: string;
  at: string;
  by?: string;
  note?: string;
}

interface OrderDetail {
  _id: string;
  orderNo: string;
  orderType?: "wholesale" | "retail";
  merchantId?: {
    _id: string;
    businessName: string;
    contactPerson: string;
    email: string;
    mobile: string;
    gstin?: string;
  } | null;
  customer?: {
    name: string;
    email: string;
    phone: string;
  } | null;
  paymentMethod?: string;
  lines: Array<{
    name: string;
    variantSku: string;
    sku: string;
    hsn: string;
    qty: number;
    unitPricePaise: number;
    gstRatePercent: number;
    lineSubtotalPaise: number;
    lineGstPaise: number;
    lineTotalPaise: number;
  }>;
  subtotalPaise: number;
  discountPaise: number;
  gstPaise: number;
  grandTotalPaise: number;
  status: string;
  paymentStatus: string;
  paymentFlags?: {
    needsRefund: boolean;
    amountMismatch: boolean;
  };
  statusHistory: StatusHistoryItem[];
  shippingAddress: {
    line1: string;
    city: string;
    state: string;
    pin: string;
  };
  createdAt: string;
}

interface ShipmentData {
  courier: string;
  awb: string;
  trackingUrl?: string;
  status: string;
  events: Array<{
    status: string;
    at: string;
    note?: string;
  }>;
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [shipment, setShipment] = useState<ShipmentData | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [allowedStatuses, setAllowedStatuses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Status transition form
  const [nextStatus, setNextStatus] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Shipment management form
  const [shipCourier, setShipCourier] = useState("BlueDart");
  const [shipAwb, setShipAwb] = useState("");
  const [shipTrackingUrl, setShipTrackingUrl] = useState("");
  const [shipStatus, setShipStatus] = useState("manifested");
  const [shipNote, setShipNote] = useState("");
  const [updatingShipment, setUpdatingShipment] = useState(false);
  const [shipmentMsg, setShipmentMsg] = useState<string | null>(null);
  const [shipmentErr, setShipmentErr] = useState<string | null>(null);

  // Refund modal
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundAmountINR, setRefundAmountINR] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [showPackingSlip, setShowPackingSlip] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [orderRes, shipRes, invRes] = await Promise.all([
          fetch(`/api/admin/orders/${id}`),
          fetch(`/api/admin/orders/${id}/shipment`),
          fetch(`/api/admin/invoices?search=${id}`),
        ]);

        if (!orderRes.ok) {
          router.push("/admin/orders");
          return;
        }

        const data = await orderRes.json();
        if (active) {
          setOrder(data.order);
          setAllowedStatuses(data.allowedNextStatuses || []);
          if (data.allowedNextStatuses?.length > 0) {
            setNextStatus(data.allowedNextStatuses[0]);
          }
          setRefundAmountINR(((data.order.grandTotalPaise || 0) / 100).toFixed(2));
        }

        if (shipRes.ok) {
          const shipData = await shipRes.json();
          if (active && shipData.shipment) {
            setShipment(shipData.shipment);
            setShipCourier(shipData.shipment.courier || "BlueDart");
            setShipAwb(shipData.shipment.awb || "");
            setShipTrackingUrl(shipData.shipment.trackingUrl || "");
            setShipStatus(shipData.shipment.status || "shipped");
          }
        }

        if (invRes.ok) {
          const invData = await invRes.json();
          if (active && invData.invoices && invData.invoices.length > 0) {
            const match = invData.invoices.find(
              (inv: { _id: string; orderId?: string | { _id: string } }) => {
                const oid = typeof inv.orderId === "object" ? inv.orderId?._id : inv.orderId;
                return oid === id;
              }
            );
            if (match) setInvoiceId(match._id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, router]);

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!nextStatus) return;

    setUpdating(true);
    setError(null);
    setToast(null);

    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, note }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update order status");
      }

      setOrder(data.order);
      setAllowedStatuses(data.allowedNextStatuses || []);
      if (data.allowedNextStatuses?.length > 0) {
        setNextStatus(data.allowedNextStatuses[0]);
      } else {
        setNextStatus("");
      }
      setNote("");
      setToast(`Order advanced to '${data.order.status}' successfully.`);
    } catch (err: unknown) {
      setError((err as Error).message || "An error occurred");
    } finally {
      setUpdating(false);
    }
  }

  async function handleUpdateShipment(e: React.FormEvent) {
    e.preventDefault();
    setShipmentErr(null);
    setShipmentMsg(null);

    if (!shipAwb.trim()) {
      setShipmentErr("Valid AWB number is required");
      return;
    }

    setUpdatingShipment(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}/shipment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courier: shipCourier.trim(),
          awb: shipAwb.trim(),
          trackingUrl: shipTrackingUrl.trim(),
          status: shipStatus,
          note: shipNote.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update shipment");
      }

      setShipment(data.shipment);
      setShipmentMsg(`Shipment updated to '${shipStatus}' (AWB: ${shipAwb}).`);

      const ordRes = await fetch(`/api/admin/orders/${id}`);
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        setOrder(ordData.order);
        setAllowedStatuses(ordData.allowedNextStatuses || []);
      }
    } catch (err: unknown) {
      setShipmentErr((err as Error).message || "Shipment update failed");
    } finally {
      setUpdatingShipment(false);
    }
  }

  async function handleProcessRefund(e: React.FormEvent) {
    e.preventDefault();
    setRefundError(null);

    const val = parseFloat(refundAmountINR);
    if (!val || val <= 0) {
      setRefundError("Valid refund amount is required");
      return;
    }

    if (!refundReason.trim()) {
      setRefundError("Reason is mandatory for processing a refund");
      return;
    }

    setRefunding(true);
    try {
      const amountPaise = Math.round(val * 100);
      const res = await fetch(`/api/admin/orders/${id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountPaise,
          reason: refundReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process refund");
      }

      setShowRefundModal(false);
      setToast(`Refund processed successfully. Credit Note issued: ${data.creditNoteNo}`);

      const ordRes = await fetch(`/api/admin/orders/${id}`);
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        setOrder(ordData.order);
      }
    } catch (err: unknown) {
      setRefundError((err as Error).message || "Refund failed");
    } finally {
      setRefunding(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-5xl mx-auto">
        <div className="h-6 bg-[#F5F8FC] rounded w-1/4" />
        <div className="h-40 bg-[#F5F8FC] rounded-3xl" />
        <div className="h-64 bg-[#F5F8FC] rounded-3xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-20 text-[#6B7A90]">
        Order not found.
      </div>
    );
  }

  const isTerminal = allowedStatuses.length === 0;
  const canRefund =
    order.paymentStatus === "paid" ||
    order.paymentStatus === "partially_refunded" ||
    order.paymentFlags?.needsRefund;

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C4868] hover:text-[#002050] transition uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
              {order.orderNo}
            </h1>
            <StatusChip status={order.status} />
            <StatusChip status={order.paymentStatus} />
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <Link
            href={`/admin/audit-logs?entityType=Order&entityId=${order._id}`}
            className="inline-flex items-center"
          >
            <Button variant="ghost" size="sm">
              <History className="w-3.5 h-3.5 mr-1.5" /> History
            </Button>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPackingSlip(true)}
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-[#F26A21]" /> Packing Slip
          </Button>

          {invoiceId && (
            <a
              href={`/api/admin/invoices/${invoiceId}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm">
                <Download className="w-3.5 h-3.5 mr-1.5 text-[#F26A21]" /> Tax Invoice
              </Button>
            </a>
          )}

          {canRefund && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setShowRefundModal(true)}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Issue Refund
            </Button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {order.paymentFlags?.needsRefund && (
        <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl text-[#92400E] text-xs flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-[#D98A00] flex-shrink-0" />
          <div>
            <strong>Late Payment Alert:</strong> A payment was captured after order cancellation. Please issue a refund using the button above.
          </div>
        </div>
      )}

      {order.paymentFlags?.amountMismatch && (
        <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-2xl text-[#991B1B] text-xs flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-[#D64545] flex-shrink-0" />
          <div>
            <strong>Amount Mismatch Alert:</strong> Payment gateway amount differs from order grand total. Order is on hold pending manual check.
          </div>
        </div>
      )}

      {toast && (
        <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl text-[#065F46] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1E8E5A] flex-shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Merchant & Shipping Snapshot */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 border-[#E4E8EF] space-y-2 text-xs">
          <div className="text-[10px] font-bold uppercase text-[#2C4868] tracking-wider flex items-center justify-between">
            <span>Buyer Information</span>
            {order.orderType === "retail" && (
              <span className="text-[9px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                Single Buyer (Retail)
              </span>
            )}
          </div>
          <div className="text-base font-bold text-[#002050]">
            {order.merchantId?.businessName || order.customer?.name || "Retail Customer"}
          </div>
          <div className="text-[#6B7A90]">
            Contact: {order.merchantId?.contactPerson || order.customer?.name || "N/A"}{" "}
            ({order.merchantId?.mobile || order.customer?.phone || "N/A"})
          </div>
          <div className="text-[#6B7A90]">
            Email: {order.merchantId?.email || order.customer?.email || "N/A"}
          </div>
          {order.paymentMethod && (
            <div className="text-[#002050] font-semibold">
              Payment: {order.paymentMethod === "cod" ? "Cash on Delivery" : "Online / Prepaid"}
            </div>
          )}
          {order.merchantId?.gstin && (
            <div className="text-[#002050] font-mono font-bold">GSTIN: {order.merchantId.gstin}</div>
          )}
        </Card>

        <Card className="p-6 border-[#E4E8EF] space-y-2 text-xs">
          <div className="text-[10px] font-bold uppercase text-[#2C4868] tracking-wider">Shipping Destination</div>
          <div className="text-[#44546C] leading-relaxed">
            {order.shippingAddress?.line1}, {order.shippingAddress?.city},{" "}
            {order.shippingAddress?.state} - {order.shippingAddress?.pin}
          </div>
          <div className="text-[#6B7A90] text-[11px] pt-1">
            Total Payable: <strong className="text-[#002050] text-sm">{formatPaiseToINR(order.grandTotalPaise)}</strong>
          </div>
        </Card>
      </div>

      {/* Shipment Tracking Dispatch Form */}
      <Card className="p-6 border-[#E4E8EF] space-y-4">
        <div className="flex items-center justify-between border-b border-[#E4E8EF] pb-3 font-bold text-sm text-[#002050]">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#F26A21]" />
            <span>Courier & Shipment Logistics</span>
          </div>
          {shipment?.trackingUrl && (
            <a
              href={shipment.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[#F26A21] font-bold hover:underline"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Track Live
            </a>
          )}
        </div>

        {shipmentMsg && (
          <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl text-[#065F46] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1E8E5A]" />
            <span>{shipmentMsg}</span>
          </div>
        )}

        {shipmentErr && (
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#991B1B] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#D64545]" />
            <span>{shipmentErr}</span>
          </div>
        )}

        <form onSubmit={handleUpdateShipment} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Courier Partner" required>
              <input
                type="text"
                required
                value={shipCourier}
                onChange={(e) => setShipCourier(e.target.value)}
                placeholder="e.g. BlueDart, DTDC, Delhivery"
                className="w-full p-2.5 border border-[#E4E8EF] rounded-xl text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </FormField>

            <FormField label="AWB Number" required>
              <input
                type="text"
                required
                value={shipAwb}
                onChange={(e) => setShipAwb(e.target.value)}
                placeholder="e.g. BD9876543210"
                className="w-full p-2.5 border border-[#E4E8EF] rounded-xl font-mono text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </FormField>

            <FormField label="Shipment Status" required>
              <select
                value={shipStatus}
                onChange={(e) => setShipStatus(e.target.value)}
                className="w-full p-2.5 border border-[#E4E8EF] rounded-xl font-semibold text-[#002050] bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              >
                <option value="manifested">Manifested (Packed)</option>
                <option value="shipped">Shipped (Dispatched)</option>
                <option value="in_transit">In Transit</option>
                <option value="out_for_delivery">Out For Delivery</option>
                <option value="delivered">Delivered</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Courier Tracking URL">
              <input
                type="url"
                value={shipTrackingUrl}
                onChange={(e) => setShipTrackingUrl(e.target.value)}
                placeholder="https://track.bluedart.com/..."
                className="w-full p-2.5 border border-[#E4E8EF] rounded-xl text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </FormField>

            <FormField label="Event Note">
              <input
                type="text"
                value={shipNote}
                onChange={(e) => setShipNote(e.target.value)}
                placeholder="e.g. Picked up from warehouse"
                className="w-full p-2.5 border border-[#E4E8EF] rounded-xl text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
              />
            </FormField>
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={updatingShipment}
            >
              {updatingShipment ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Truck className="w-3.5 h-3.5 mr-1.5" />}
              Save & Update Shipment
            </Button>
          </div>
        </form>
      </Card>

      {/* Manual Status Transition Engine */}
      {!isTerminal && (
        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <div className="font-bold text-sm text-[#002050] border-b border-[#E4E8EF] pb-3 uppercase tracking-wider text-[11px]">
            Advance Order Status (Workflow State Engine)
          </div>

          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#991B1B] text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleStatusUpdate} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Allowed Next Status">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full p-2.5 border border-[#E4E8EF] rounded-xl font-bold capitalize text-[#002050] bg-white focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                >
                  {allowedStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Status Note">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional transition note..."
                  className="w-full p-2.5 border border-[#E4E8EF] rounded-xl text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                />
              </FormField>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                disabled={updating}
              >
                {updating ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Send className="w-3.5 h-3.5 mr-1.5 text-[#F26A21]" />}
                Advance Status
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Grid: Lines & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 overflow-hidden border-[#E4E8EF]">
          <div className="p-5 border-b border-[#E4E8EF] font-bold text-sm text-[#002050] bg-[#F5F8FC]">
            Order Line Items ({order.lines.length})
          </div>
          <div className="divide-y divide-[#E4E8EF]">
            {order.lines.map((l, i) => (
              <div key={i} className="p-5 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-mono text-[10px] text-[#6B7A90]">
                    SKU: {l.sku} | Variant: {l.variantSku} | HSN: {l.hsn}
                  </div>
                  <div className="text-sm font-bold text-[#002050] mt-0.5">{l.name}</div>
                  <div className="text-[#6B7A90] text-[11px]">
                    {formatPaiseToINR(l.unitPricePaise)} × {l.qty} units (+ GST {l.gstRatePercent}%)
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-[#002050]">
                    {formatPaiseToINR(l.lineTotalPaise)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <h3 className="text-xs font-bold uppercase text-[#2C4868] tracking-wider border-b border-[#E4E8EF] pb-3">
            Audit History
          </h3>
          <div className="space-y-4 relative pl-4 border-l-2 border-[#E4E8EF] text-xs">
            {order.statusHistory.map((h, i) => (
              <div key={i} className="relative space-y-1">
                <div className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-[#002050] border-2 border-white" />
                <div className="font-bold text-[#002050] capitalize">
                  {h.status.replace("_", " ")}
                </div>
                <div className="text-[10px] text-[#6B7A90]">
                  {new Date(h.at).toLocaleString("en-IN")}
                </div>
                {h.note && (
                  <div className="text-xs text-[#44546C] bg-[#F5F8FC] p-2.5 rounded-lg border border-[#E4E8EF]">
                    {h.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Admin Refund Modal */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 space-y-4 shadow-xl bg-white border-[#E4E8EF]">
            <h3 className="font-black text-[#002050] text-lg">Process Order Refund</h3>
            <p className="text-xs text-[#6B7A90] leading-relaxed">
              Triggers the payment gateway refund API, issues a GST credit note, releases inventory back into active stock, and marks order refunded.
            </p>

            {refundError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#D64545] flex-shrink-0" />
                <span>{refundError}</span>
              </div>
            )}

            <form onSubmit={handleProcessRefund} className="space-y-3 text-xs">
              <FormField label="Refund Amount in Rupees (₹)" required>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={refundAmountINR}
                  onChange={(e) => setRefundAmountINR(e.target.value)}
                  className="w-full p-2.5 border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                />
              </FormField>

              <FormField label="Mandatory Refund Reason" required helperText="Specify why refund is being initiated">
                <textarea
                  required
                  rows={2}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Order cancelled by buyer prior to shipping dispatch"
                  className="w-full p-2.5 border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                />
              </FormField>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRefundModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  disabled={refunding}
                >
                  {refunding && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />}
                  Execute Refund
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
      {/* Packing Slip Modal */}
      {showPackingSlip && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl border border-[#E4E8EF] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-[#E4E8EF] flex items-center justify-between bg-[#F5F8FC] print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-[#F26A21]" />
                <h3 className="font-black text-[#002050] text-sm">Wholesale Packing Slip Preview</h3>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => window.print()}
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" /> Print Now
                </Button>
                <button
                  onClick={() => setShowPackingSlip(false)}
                  className="p-1 rounded-lg text-[#6B7A90] hover:text-[#002050]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-8 overflow-y-auto font-sans text-xs space-y-6 print:p-0">
              {/* Slip Header */}
              <div className="flex justify-between items-start border-b-2 border-[#002050] pb-4">
                <div>
                  <h2 className="text-xl font-black text-[#002050] tracking-tight">EYEOPSY WHOLESALE</h2>
                  <p className="text-[10px] text-[#6B7A90]">Lens Care Distribution & Fulfillment Center</p>
                  <p className="text-[10px] text-[#6B7A90]">GSTIN: 07AAAAA0000A1Z5 • support@eyeopsy.com</p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-[#F26A21]">PACKING SLIP</div>
                  <div className="font-mono text-xs font-bold text-[#002050]">{order.orderNo}</div>
                  <div className="text-[10px] text-[#6B7A90]">
                    Date: {new Date(order.createdAt).toLocaleDateString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Delivery and Courier info */}
              <div className="grid grid-cols-2 gap-6 bg-[#F5F8FC] p-4 rounded-xl border border-[#E4E8EF]">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#2C4868] tracking-wider mb-1">
                    Ship To ({order.orderType === "retail" ? "Retail Buyer" : "Merchant"}):
                  </div>
                  <div className="font-bold text-[#002050]">{order.merchantId?.businessName || order.customer?.name}</div>
                  <div className="text-[#44546C]">{order.shippingAddress?.line1}</div>
                  <div className="text-[#44546C]">
                    {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.pin}
                  </div>
                  <div className="text-[#6B7A90] mt-1">
                    Attn: {order.merchantId?.contactPerson || order.customer?.name} ({order.merchantId?.mobile || order.customer?.phone})
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase text-[#2C4868] tracking-wider mb-1">
                    Dispatch Logistics:
                  </div>
                  <div className="text-[#44546C]">
                    <strong>Courier:</strong> {shipment?.courier || shipCourier || "To be dispatched"}
                  </div>
                  <div className="text-[#44546C] font-mono">
                    <strong>AWB:</strong> {shipment?.awb || shipAwb || "Pending dispatch"}
                  </div>
                  <div className="text-[#44546C]">
                    <strong>Status:</strong> {order.status.toUpperCase()}
                  </div>
                </div>
              </div>

              {/* Line items table */}
              <table className="w-full text-left border-collapse border border-[#E4E8EF]">
                <thead className="bg-[#E4E8EF]/50 text-[10px] uppercase font-bold text-[#2C4868]">
                  <tr>
                    <th className="p-2.5 border border-[#E4E8EF]">#</th>
                    <th className="p-2.5 border border-[#E4E8EF]">SKU / Variant</th>
                    <th className="p-2.5 border border-[#E4E8EF]">Product Description</th>
                    <th className="p-2.5 border border-[#E4E8EF] text-right">Pack Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E8EF]">
                  {order.lines.map((l, i) => (
                    <tr key={i}>
                      <td className="p-2.5 border border-[#E4E8EF]">{i + 1}</td>
                      <td className="p-2.5 border border-[#E4E8EF] font-mono font-bold text-[#002050]">
                        {l.sku} <span className="text-[10px] text-[#6B7A90]">({l.variantSku})</span>
                      </td>
                      <td className="p-2.5 border border-[#E4E8EF] text-[#44546C]">{l.name}</td>
                      <td className="p-2.5 border border-[#E4E8EF] text-right font-black text-[#002050]">
                        {l.qty} units
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[#F5F8FC] font-bold">
                    <td colSpan={3} className="p-2.5 border border-[#E4E8EF] text-right">
                      Total Dispatched Units:
                    </td>
                    <td className="p-2.5 border border-[#E4E8EF] text-right text-sm text-[#002050]">
                      {order.lines.reduce((s, l) => s + l.qty, 0)} units
                    </td>
                  </tr>
                </tfoot>
              </table>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-8 border-t border-[#E4E8EF] text-[10px] text-[#6B7A90]">
                <div>
                  <div className="h-10 border-b border-dashed border-[#6B7A90]/50" />
                  <div className="mt-1 font-bold">Packed & Verified By (Warehouse Associate)</div>
                </div>
                <div>
                  <div className="h-10 border-b border-dashed border-[#6B7A90]/50" />
                  <div className="mt-1 font-bold">Handed Over To Courier Representative</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
