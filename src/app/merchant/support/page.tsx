"use client";

import { useEffect, useState } from "react";
import {
  Send,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Headphones,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

interface TicketItem {
  id: string;
  ticketNo: string;
  subject: string;
  category: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  createdAt: string;
  lastReply: string;
  orderNo?: string;
}

export default function MerchantSupportPage() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form states
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Shipping & Delivery");
  const [orderNo, setOrderNo] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadTickets() {
      try {
        const res = await fetch("/api/merchant/support");
        if (!res.ok) {
          throw new Error("Could not load support tickets.");
        }
        const data = await res.json();
        if (active) {
          setTickets(data.tickets || []);
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Failed to load tickets.");
        }
      } finally {
        if (active) setLoadingTickets(false);
      }
    }
    loadTickets();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/merchant/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          subject: subject.trim(),
          orderNo: orderNo.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Could not submit ticket.");
        return;
      }

      if (data.ticket) {
        setTickets((prev) => [data.ticket, ...prev]);
      }
      setSubject("");
      setOrderNo("");
      setMessage("");
      setSuccessMsg(
        `Ticket ${data.ticket?.ticketNo || ""} created successfully. Our team typically replies within 24 hours.`
      );
    } catch {
      setErrorMsg("Network error while creating ticket. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8 max-w-7xl font-sans pb-16">
      <PageHeader
        eyebrow="CUSTOMER SUCCESS"
        title="Merchant"
        titleAccent="Support Desk"
        subtitle="Submit queries regarding bulk shipments, order adjustments, and dedicated optical account manager assistance."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: Create Ticket Form */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 sm:p-7 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
            <div className="border-b border-[#E4E8EF] pb-3 flex items-center gap-2.5">
              <Headphones className="w-5 h-5 text-[#F26A21]" />
              <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider">
                Create Support Ticket
              </h3>
            </div>

            {successMsg && (
              <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl text-[#1E8E5A] text-xs font-semibold flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold flex items-center gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Issue Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                >
                  <option value="Shipping & Delivery">Shipping &amp; Courier Tracking</option>
                  <option value="Tax & Invoicing">Tax Invoice or GST Revision</option>
                  <option value="Payment & Settlements">Payment &amp; Refund Reconciliation</option>
                  <option value="Damaged Goods">Damaged / Defective Stock</option>
                  <option value="Product Customization">Wholesale Customization &amp; Quote</option>
                  <option value="Profile Update Request">Profile / Business Detail Update</option>
                  <option value="Other">Other Enquiry</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Courier tracking enquiry for EOP-ORD-..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Related Order Reference (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. EOP-ORD-20261212-0001"
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Detailed Description *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Please describe the issue or inquiry in detail..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21] focus:ring-2 focus:ring-[#F26A21]/20 transition"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Submit Ticket</span>
              </Button>
            </form>
          </Card>

          <Card className="p-5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-2xl text-xs space-y-2">
            <h4 className="font-bold text-[#002050]">Direct Merchant Hotline</h4>
            <p className="text-[#6B7A90]">
              For urgent warehouse dispatch inquiries, reach our optical support desk directly:
            </p>
            <div className="font-mono font-bold text-[#002050] pt-1">
              +91 99099 34786 (Mon–Sat, 8:30 AM – 8:30 PM IST)
            </div>
            <div className="text-[11px] text-[#6B7A90]">
              Email: eyeopsysupport@gmail.com
            </div>
          </Card>
        </div>

        {/* RIGHT: Tickets List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E8EF] pb-3">
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#F26A21]" />
              Support History ({tickets.length})
            </h3>
            <span className="text-[11px] font-bold text-[#6B7A90]">
              Active &amp; Closed Tickets
            </span>
          </div>

          {loadingTickets ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-28 bg-white border border-[#E4E8EF] rounded-2xl" />
              <div className="h-28 bg-white border border-[#E4E8EF] rounded-2xl" />
            </div>
          ) : loadError ? (
            <Card className="p-6 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {loadError}
            </Card>
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No support tickets yet"
              description="Submit a ticket on the left if you need help with an order, invoice, or profile update."
            />
          ) : (
            <div className="space-y-4">
              {tickets.map((t) => (
                <Card
                  key={t.id}
                  className="p-5 bg-white border border-[#E4E8EF] shadow-sm hover:border-[#F26A21]/40 transition space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-xs text-[#002050] bg-[#F5F8FC] border border-[#E4E8EF] px-2.5 py-0.5 rounded-lg">
                        {t.ticketNo}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90] bg-[#F5F8FC] px-2 py-0.5 rounded">
                        {t.category}
                      </span>
                    </div>

                    <StatusChip status={t.status} size="sm" />
                  </div>

                  <div>
                    <h4 className="font-extrabold text-[#002050] text-sm leading-snug">
                      {t.subject}
                    </h4>
                    {t.orderNo && (
                      <div className="text-[11px] text-[#F26A21] font-semibold mt-0.5">
                        Linked to: {t.orderNo}
                      </div>
                    )}
                  </div>

                  <div className="p-3 bg-[#F5F8FC] rounded-xl border border-[#E4E8EF] text-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90] mb-1">
                      Latest Resolution Note
                    </div>
                    <p className="text-[#44546C] font-medium leading-relaxed">
                      {t.lastReply}
                    </p>
                  </div>

                  <div className="text-[11px] text-[#6B7A90] flex items-center justify-between pt-1">
                    <span>
                      Created:{" "}
                      {new Date(t.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="font-semibold text-[#002050]">Optical Support Team</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
