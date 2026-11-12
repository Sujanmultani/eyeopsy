"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPaiseToINR } from "@/lib/format";
import {
  ArrowLeft,
  Clock,
  CreditCard,
  AlertCircle,
  Truck,
  Download,
  Loader2,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { CountdownTimer } from "@/components/ui/CountdownTimer";

interface StatusHistoryItem {
  status: string;
  at: string;
  by?: string;
  note?: string;
}

interface OrderDetail {
  _id: string;
  orderNo: string;
  source: string;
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
  shippingPaise: number;
  grandTotalPaise: number;
  appliedOffers: Array<{
    title: string;
    discountPaise: number;
  }>;
  isTrial: boolean;
  minQtyRequired: number;
  status: string;
  paymentStatus: string;
  reservationExpiresAt?: string;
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
  shippedAt?: string;
  deliveredAt?: string;
}

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error: {
    code: string;
    description: string;
    source: string;
    step: string;
    reason: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: RazorpayFailureResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

export default function MerchantOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [shipment, setShipment] = useState<ShipmentData | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);

  // Payment states
  const [paying, setPaying] = useState(false);
  const [pollingConfirmation, setPollingConfirmation] = useState(false);
  const [pollTimeoutMessage, setPollTimeoutMessage] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [orderRes, shipmentRes, invoiceRes] = await Promise.all([
          fetch(`/api/merchant/orders/${id}`),
          fetch(`/api/merchant/orders/${id}/shipment`),
          fetch(`/api/merchant/invoices?search=${id}`),
        ]);

        if (!orderRes.ok) {
          router.push("/merchant/orders");
          return;
        }

        const orderData = await orderRes.json();
        if (active) {
          setOrder(orderData.order);
        }

        if (shipmentRes.ok) {
          const shipData = await shipmentRes.json();
          if (active && shipData.shipment) {
            setShipment(shipData.shipment);
          }
        }

        if (invoiceRes.ok) {
          const invData = await invoiceRes.json();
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

    loadData();
    return () => {
      active = false;
    };
  }, [id, router]);

  function loadRazorpayScript(): Promise<boolean> {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        return resolve(true);
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function handlePayNow() {
    setPaymentError(null);
    setPollTimeoutMessage(false);
    setPaying(true);

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error("Unable to load payment gateway script. Please verify internet connection.");
      }

      const res = await fetch(`/api/merchant/orders/${id}/pay`, {
        method: "POST",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to initiate payment");
      }

      const { razorpayOrderId, amountPaise, keyId } = data;

      const options = {
        key: keyId,
        amount: amountPaise,
        currency: "INR",
        name: "EYEOPSY",
        description: `Payment for Order ${order?.orderNo}`,
        order_id: razorpayOrderId,
        handler: async function (response: RazorpaySuccessResponse) {
          try {
            await fetch("/api/merchant/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
          } catch (e) {
            console.error("Verification hint call failed", e);
          }

          startPollingConfirmation();
        },
        modal: {
          ondismiss: function () {
            setPaying(false);
          },
        },
        theme: {
          color: "#002050",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response: RazorpayFailureResponse) {
        setPaying(false);
        setPaymentError(response.error.description || "Payment failed. Please retry.");
      });

      rzp.open();
    } catch (err: unknown) {
      setPaying(false);
      setPaymentError((err as Error).message || "Payment initiation failed");
    }
  }

  function startPollingConfirmation() {
    setPaying(false);
    setPollingConfirmation(true);

    const startTime = Date.now();
    const timeoutLimit = 120 * 1000;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/merchant/orders/${id}`);
        if (res.ok) {
          const data = await res.json();
          if (data.order?.status === "confirmed") {
            setOrder(data.order);
            setPollingConfirmation(false);
            clearInterval(pollInterval);
            const invRes = await fetch(`/api/merchant/invoices?search=${id}`);
            if (invRes.ok) {
              const invData = await invRes.json();
              if (invData.invoices && invData.invoices.length > 0) {
                setInvoiceId(invData.invoices[0]._id);
              }
            }
            return;
          }
        }

        if (Date.now() - startTime > timeoutLimit) {
          clearInterval(pollInterval);
          setPollingConfirmation(false);
          setPollTimeoutMessage(true);
        }
      } catch (e) {
        console.error("Polling error", e);
      }
    }, 2000);
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-5xl mx-auto">
        <div className="h-6 bg-[#F5F8FC] rounded w-1/4" />
        <div className="h-40 bg-[#F5F8FC] rounded-2xl" />
        <div className="h-64 bg-[#F5F8FC] rounded-2xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-16">
        <p className="text-[#6B7A90] mb-4">Order not found.</p>
        <Link href="/merchant/orders">
          <Button variant="primary">Return to Orders</Button>
        </Link>
      </div>
    );
  }

  const isPendingPayment = order.status === "pending_payment";

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {/* Top Breadcrumb & Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/merchant/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C4868] hover:text-[#002050] transition uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
              {order.orderNo}
            </h1>
            <StatusChip status={order.status} />
          </div>
        </div>

        {/* Invoice Download Button */}
        {invoiceId && (
          <a
            href={`/api/merchant/invoices/${invoiceId}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2 text-[#F26A21]" /> Download Tax Invoice (PDF)
            </Button>
          </a>
        )}
      </div>

      {/* Payment & Reservation Countdown Panel */}
      {isPendingPayment && (
        <Card className="p-6 bg-[#FFF9F5] border-[#F26A21]/30 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-white border border-[#F26A21]/30 text-[#F26A21]">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-[#002050] text-sm">
                  Inventory Reserved — Payment Required
                </h3>
                <p className="text-xs text-[#44546C] mt-0.5">
                  Complete checkout to confirm your order and initiate warehouse packaging.
                </p>
              </div>
            </div>

            {order.reservationExpiresAt && (
              <CountdownTimer
                targetDate={order.reservationExpiresAt}
                label="Reservation expires:"
              />
            )}
          </div>

          {paymentError && (
            <div className="text-xs text-[#D64545] font-semibold bg-[#FEF2F2] p-3 rounded-xl border border-[#FECACA] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#D64545] flex-shrink-0" />
              <span>{paymentError}</span>
            </div>
          )}

          {/* Pay Now Button (Primary Orange Pill) */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              onClick={handlePayNow}
              disabled={paying || pollingConfirmation}
            >
              {paying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> Opening Payment Gateway...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" /> Pay Now ({formatPaiseToINR(order.grandTotalPaise)})
                </>
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Confirmation Polling Banner */}
      {pollingConfirmation && (
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-5 flex items-center gap-3 text-[#1E40AF] shadow-sm animate-pulse">
          <RefreshCw className="w-5 h-5 text-[#2563EB] animate-spin flex-shrink-0" />
          <div>
            <h4 className="font-bold text-sm">Confirming payment with banking network...</h4>
            <p className="text-xs text-[#1E40AF] mt-0.5">
              Please do not refresh. Awaiting Razorpay webhook verification.
            </p>
          </div>
        </div>
      )}

      {pollTimeoutMessage && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 text-xs text-[#92400E] flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-[#D98A00] flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Payment received, confirmation in progress</p>
            <p className="text-[#92400E] mt-0.5">
              Your transaction was processed. If order status does not update shortly, please contact merchant support.
            </p>
          </div>
        </div>
      )}

      {/* Shipment Tracking Card */}
      {shipment && (
        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E8EF] pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#F5F8FC] border border-[#E4E4E8] text-[#002050] rounded-xl">
                <Truck className="w-5 h-5 text-[#002050]" />
              </div>
              <div>
                <h3 className="font-bold text-[#002050] text-sm">Shipment & Delivery Tracking</h3>
                <p className="text-xs text-[#6B7A90]">
                  Dispatched via <strong className="text-[#002050]">{shipment.courier}</strong> (AWB: <span className="font-mono">{shipment.awb}</span>)
                </p>
              </div>
            </div>

            {shipment.trackingUrl && (
              <a
                href={shipment.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F26A21] hover:underline"
              >
                Track on Courier Site <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {/* Timeline Events */}
          <div className="space-y-4 pt-2">
            {shipment.events.map((evt, idx) => (
              <div key={idx} className="flex items-start gap-3 relative">
                <div className="w-3 h-3 rounded-full bg-[#002050] mt-1 flex-shrink-0 ring-4 ring-[#F5F8FC]" />
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-[#002050] uppercase tracking-wider text-[11px]">
                    {evt.status.replace(/_/g, " ")}
                  </div>
                  <div className="text-[#6B7A90] text-[11px]">
                    {new Date(evt.at).toLocaleString("en-IN")}
                  </div>
                  {evt.note && <div className="text-[#44546C]">{evt.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Vertical Status Timeline */}
      {order.statusHistory && order.statusHistory.length > 0 && (
        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <h3 className="font-bold text-[#002050] text-sm border-b border-[#E4E8EF] pb-3 uppercase tracking-wider text-[11px]">
            Order Lifecycle Timeline
          </h3>

          <div className="space-y-4">
            {order.statusHistory.map((step, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-[#ECFDF5] text-[#1E8E5A] border border-[#A7F3D0] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <div className="text-xs flex-1">
                  <div className="font-bold text-[#002050] uppercase tracking-wider text-[11px]">
                    {step.status.replace(/_/g, " ")}
                  </div>
                  <div className="text-[#6B7A90] text-[11px] mt-0.5">
                    {new Date(step.at).toLocaleString("en-IN")} {step.by ? `• by ${step.by}` : ""}
                  </div>
                  {step.note && <div className="text-[#44546C] mt-1">{step.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Order Items Table & Totals */}
      <Card className="p-6 border-[#E4E8EF] space-y-4">
        <h3 className="font-bold text-[#002050] text-sm border-b border-[#E4E8EF] pb-3 uppercase tracking-wider text-[11px]">
          Order Items ({order.lines.length})
        </h3>

        <div className="divide-y divide-[#E4E8EF]">
          {order.lines.map((line, idx) => (
            <div key={idx} className="py-3.5 flex justify-between items-center text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-[#002050] text-sm">{line.name}</div>
                <div className="text-[#6B7A90] text-[11px] font-mono">
                  SKU: {line.variantSku} | HSN: {line.hsn} | GST: {line.gstRatePercent}%
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold text-[#44546C]">
                  {line.qty} × {formatPaiseToINR(line.unitPricePaise)}
                </div>
                <div className="font-black text-[#002050] text-base">
                  {formatPaiseToINR(line.lineTotalPaise)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Totals Summary */}
        <div className="border-t border-[#E4E8EF] pt-4 space-y-1.5 text-xs max-w-xs ml-auto text-[#44546C]">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span className="font-semibold text-[#002050]">{formatPaiseToINR(order.subtotalPaise)}</span>
          </div>
          {order.discountPaise > 0 && (
            <div className="flex justify-between text-[#1E8E5A] font-bold">
              <span>Discounts:</span>
              <span>-{formatPaiseToINR(order.discountPaise)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>GST:</span>
            <span className="font-semibold text-[#002050]">{formatPaiseToINR(order.gstPaise)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping:</span>
            <span className="text-[#1E8E5A] font-bold">
              {order.shippingPaise === 0 ? "Free B2B Transit" : formatPaiseToINR(order.shippingPaise)}
            </span>
          </div>
          <div className="flex justify-between text-[#002050] font-black text-base pt-2 border-t border-[#E4E8EF]">
            <span>Grand Total:</span>
            <span className="text-[#002050]">{formatPaiseToINR(order.grandTotalPaise)}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
