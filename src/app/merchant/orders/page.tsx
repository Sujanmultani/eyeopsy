"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPaiseToINR } from "@/lib/format";
import {
  ShoppingBag,
  Search,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { EmptyState } from "@/components/ui/EmptyState";

interface OrderItem {
  _id: string;
  orderNo: string;
  lines: Array<{
    name: string;
    variantSku: string;
    qty: number;
    lineTotalPaise: number;
  }>;
  subtotalPaise: number;
  discountPaise: number;
  gstPaise: number;
  grandTotalPaise: number;
  status: string;
  paymentStatus: string;
  isTrial: boolean;
  reservationExpiresAt?: string;
  createdAt: string;
}

export default function MerchantOrdersPage() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.set("status", statusFilter);

        const res = await fetch(`/api/merchant/orders?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load orders");
        const data = await res.json();
        if (active) {
          setOrders(data.orders || []);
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
  }, [statusFilter]);

  const filteredOrders = orders.filter((o) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      o.orderNo.toLowerCase().includes(term) ||
      o.lines.some((l) => l.name.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-300">
      {/* Page Header */}
      <PageHeader
        eyebrow="FULFILLMENT & TRACKING"
        title="My Orders"
        titleAccent="Dispatch History"
        subtitle="Track your wholesale shipments, reservation timers, and downloadable GST invoices."
        action={
          <Link href="/merchant/products">
            <Button variant="primary" showArrow>
              <ShoppingBag className="w-4 h-4 mr-1.5" />
              Create New Order
            </Button>
          </Link>
        }
      />

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7A90]" />
          <input
            type="text"
            placeholder="Search by order number (EOP-ORD-...) or product..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#E4E8EF] rounded-xl text-xs sm:text-sm text-[#002050] placeholder-[#6B7A90] focus:outline-none focus:ring-2 focus:ring-[#F26A21] shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 bg-white border border-[#E4E8EF] rounded-xl text-xs sm:text-sm font-semibold text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21] shadow-2xs"
          >
            <option value="all">All Statuses</option>
            <option value="pending_payment">Pending Payment</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="packed">Packed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-[#F5F8FC] rounded-2xl border border-[#E4E8EF] animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders found"
          description={
            statusFilter !== "all"
              ? `No orders matching filter '${statusFilter}'.`
              : "You haven't placed any wholesale orders yet."
          }
          action={
            <Link href="/merchant/products">
              <Button variant="primary">Browse Catalogue</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((o) => {
            const totalUnits = o.lines.reduce((sum, l) => sum + l.qty, 0);

            return (
              <Card
                key={o._id}
                hoverEffect
                className="p-5 sm:p-6 border-[#E4E8EF] space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E8EF] pb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-black text-[#002050] text-base">
                      {o.orderNo}
                    </span>
                    {o.isTrial && (
                      <span className="text-[10px] font-bold uppercase bg-[#ECFDF5] text-[#1E8E5A] px-2.5 py-0.5 rounded-full border border-[#A7F3D0]">
                        Trial Pack
                      </span>
                    )}
                    <StatusChip status={o.status} />
                  </div>

                  <div className="flex items-center gap-4 text-xs text-[#6B7A90]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-[#2C4868]" />
                      {new Date(o.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                {/* Items Preview & Total */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-[#6B7A90]">
                      {totalUnits} units across {o.lines.length} item(s):
                    </div>
                    <div className="text-sm font-bold text-[#002050]">
                      {o.lines.map((l) => `${l.name} (${l.qty}x)`).join(", ")}
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-[#2C4868] tracking-wider">
                        Grand Total
                      </div>
                      <div className="text-lg font-black text-[#002050]">
                        {formatPaiseToINR(o.grandTotalPaise)}
                      </div>
                    </div>

                    <Link href={`/merchant/orders/${o._id}`}>
                      <Button variant="secondary" size="sm" showArrow>
                        Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
