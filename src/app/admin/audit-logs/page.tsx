"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  Search,
  ChevronRight,
  X,
  FileCode,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";

interface AuditLogItem {
  id: string;
  actorId?: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  reason?: string;
  ip?: string;
  createdAt: string;
}

export default function AuditLogsPage() {
  const searchParams = useSearchParams();
  const initialEntityType = searchParams.get("entityType") || "";
  const initialEntityId = searchParams.get("entityId") || "";

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [entityType, setEntityType] = useState(initialEntityType);
  const [entityId, setEntityId] = useState(initialEntityId);
  const [actionFilter, setActionFilter] = useState("");
  const [searchReason, setSearchReason] = useState("");

  // Drawer detail state
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  useEffect(() => {
    let active = true;
    async function loadLogs() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (entityType) params.set("entityType", entityType);
        if (entityId) params.set("entityId", entityId);
        if (actionFilter) params.set("action", actionFilter);
        if (searchReason) params.set("search", searchReason);
        params.set("limit", "25");

        const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
        if (res.ok && active) {
          const data = await res.json();
          setLogs(data.logs || []);
          setNextCursor(data.nextCursor);
        }
      } catch {
        // ignore
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    loadLogs();
    return () => {
      active = false;
    };
  }, [entityType, entityId, actionFilter, searchReason]);

  async function loadMore(cursor: string) {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (entityType) params.set("entityType", entityType);
      if (entityId) params.set("entityId", entityId);
      if (actionFilter) params.set("action", actionFilter);
      if (searchReason) params.set("search", searchReason);
      params.set("cursor", cursor);
      params.set("limit", "25");

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs((prev) => [...prev, ...(data.logs || [])]);
        setNextCursor(data.nextCursor);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  function handleExportCsv() {
    const params = new URLSearchParams();
    if (entityType) params.set("entityType", entityType);
    if (entityId) params.set("entityId", entityId);
    if (actionFilter) params.set("action", actionFilter);
    if (searchReason) params.set("search", searchReason);

    window.open(`/api/admin/audit-logs/export?${params.toString()}`, "_blank");
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          eyebrow="IMMUTABLE LEDGER & COMPLIANCE"
          title="Audit Logs"
          titleAccent="Telemetry"
          subtitle="Read-only tamper-evident record of all administrative modifications, financial executions, and security events."
        />
        <Button onClick={handleExportCsv} variant="outline" className="flex-shrink-0">
          <Download className="w-4 h-4 mr-2" /> Export Filtered CSV
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchReason}
            onChange={(e) => setSearchReason(e.target.value)}
            placeholder="Search reasons or notes..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
          />
        </div>

        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:outline-none"
        >
          <option value="">All Entities</option>
          <option value="Order">Orders</option>
          <option value="Merchant">Merchants</option>
          <option value="Product">Products</option>
          <option value="Quotation">Quotations</option>
          <option value="Payment">Payments</option>
          <option value="Invoice">Invoices</option>
          <option value="ApprovalRequest">Approval Requests</option>
          <option value="User">Admin Users</option>
        </select>

        <input
          type="text"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          placeholder="Filter action (e.g. approve)..."
          className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
        />

        <input
          type="text"
          value={entityId}
          onChange={(e) => setEntityId(e.target.value)}
          placeholder="Filter by Entity ID..."
          className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
        />
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading && logs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm animate-pulse">
            Loading immutable audit logs...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No audit logs found matching your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Entity</th>
                  <th className="py-3.5 px-4">Actor</th>
                  <th className="py-3.5 px-4">Reason / Notes</th>
                  <th className="py-3.5 px-4 text-right">Inspection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold text-xs text-[#002050] bg-slate-100 px-2 py-0.5 rounded-md">
                        {log.action}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{log.entityType}</div>
                      <div className="text-[10px] font-mono text-slate-400 truncate max-w-[120px]">
                        {log.entityId}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-xs text-slate-800">
                        {log.actorId ? `Admin (${log.actorRole})` : "System Webhook"}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">{log.ip || "Direct"}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 text-xs truncate max-w-xs">
                      {log.reason || "—"}
                    </td>

                    <td className="py-3.5 px-4 text-right text-slate-400">
                      <ChevronRight className="w-4 h-4 ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Load More Pagination */}
        {nextCursor && (
          <div className="p-4 border-t border-slate-100 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadMore(nextCursor)}
              disabled={isLoading}
            >
              {isLoading ? "Loading..." : "Load Older Records"}
            </Button>
          </div>
        )}
      </div>

      {/* Detail Drawer (Before / After JSON Diff) */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs"
            onClick={() => setSelectedLog(null)}
          />

          <aside className="relative w-full max-w-xl bg-white shadow-2xl z-10 flex flex-col h-full overflow-hidden animate-in slide-in-from-right duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                  Audit Entry Inspection
                </span>
                <h3 className="text-base font-bold text-[#002050]">{selectedLog.action}</h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Entity Type</span>
                  <span className="font-bold text-slate-800">{selectedLog.entityType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Entity ID</span>
                  <span className="font-mono text-slate-800">{selectedLog.entityId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Actor ID</span>
                  <span className="font-mono text-slate-800">{selectedLog.actorId || "System"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Client IP</span>
                  <span className="font-mono text-slate-800">{selectedLog.ip || "Internal"}</span>
                </div>
              </div>

              {selectedLog.reason && (
                <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-xs text-amber-900">
                  <span className="font-bold block mb-0.5">Audit Note / Reason:</span>
                  {selectedLog.reason}
                </div>
              )}

              {/* Before State */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5 text-rose-500" />
                  <span>State Before Modification</span>
                </h4>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-56">
                  {selectedLog.before
                    ? JSON.stringify(selectedLog.before, null, 2)
                    : "// No prior record (Creation action)"}
                </pre>
              </div>

              {/* After State */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <FileCode className="w-3.5 h-3.5 text-emerald-500" />
                  <span>State After Modification</span>
                </h4>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-56">
                  {selectedLog.after
                    ? JSON.stringify(selectedLog.after, null, 2)
                    : "// No post record (Deletion action)"}
                </pre>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
