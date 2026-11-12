"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  RotateCw,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";

interface WebhookItem {
  id: string;
  eventId: string;
  type: string;
  status: "success" | "failed" | "pending";
  error?: string;
  orderId?: string;
  orderNo?: string;
  attempts: number;
  processedAt: string;
  createdAt: string;
}

export default function WebhookEventsPage() {
  const [events, setEvents] = useState<WebhookItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/admin/webhooks?status=${statusFilter}`);
        if (res.ok && active) {
          const data = await res.json();
          setEvents(data.events || []);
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
  }, [statusFilter]);

  async function fetchEvents() {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/webhooks?status=${statusFilter}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRetry(eventId: string) {
    setRetryingId(eventId);
    try {
      const res = await fetch("/api/admin/webhooks/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to retry webhook");
      }
      setToastMessage(`Webhook event ${eventId} reprocessed successfully.`);
      fetchEvents();
    } catch (err: unknown) {
      setToastMessage("Error: " + ((err as Error).message || "Failed to retry webhook"));
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      <PageHeader
        eyebrow="EVENT INGESTION TELEMETRY"
        title="Webhook Events"
        titleAccent="Monitor"
        subtitle="Live telemetry for payment gateway events, idempotency hashes, and error retry diagnostics."
      />

      {toastMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          {["all", "failed", "success"].map((status) => (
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

        <Button onClick={() => fetchEvents()} variant="outline" size="sm">
          <RotateCw className="w-3.5 h-3.5 mr-1.5" /> Refresh Stream
        </Button>
      </div>

      {/* Webhook Events Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-sm animate-pulse">
            Loading webhook event stream...
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No webhook events recorded matching this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Event ID</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Result</th>
                  <th className="py-3.5 px-4">Linked Order</th>
                  <th className="py-3.5 px-4">Attempts</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-800">
                      {event.eventId}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold text-xs text-[#002050] bg-slate-100 px-2 py-0.5 rounded-md">
                        {event.type}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          event.status === "failed"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {event.status}
                      </span>
                      {event.error && (
                        <div className="text-[10px] text-rose-500 truncate max-w-xs mt-0.5">
                          {event.error}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {event.orderId ? (
                        <Link
                          href={`/admin/orders/${event.orderId}`}
                          className="text-xs font-bold text-[#F26A21] hover:underline flex items-center gap-1"
                        >
                          <span>{event.orderNo || "View Order"}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs">{event.attempts}</td>

                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {new Date(event.createdAt).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {event.status === "failed" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRetry(event.eventId)}
                          disabled={retryingId === event.eventId}
                        >
                          <RotateCw
                            className={`w-3.5 h-3.5 mr-1 ${
                              retryingId === event.eventId ? "animate-spin" : ""
                            }`}
                          />
                          Retry
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
