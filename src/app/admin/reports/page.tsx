"use client";

import { useEffect, useState } from "react";
import {
  Download,
  Calendar,
  FileSpreadsheet,
  Receipt,
  Archive,
  CreditCard,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { formatPaise } from "@/server/lib/indianCurrency";

interface SalesRegisterRow {
  id: string;
  invoiceNo: string;
  orderNo: string;
  date: string;
  merchantName: string;
  gstin: string;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  grandTotalPaise: number;
}

interface GstSummaryRow {
  hsn: string;
  ratePercent: number;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  totalTaxPaise: number;
}

interface PaymentRefundRow {
  id: string;
  type: string;
  method: string;
  utr?: string;
  orderNo: string;
  merchantName: string;
  date: string;
  amountPaise: number;
}

interface OutstandingRow {
  merchantCode?: string;
  businessName: string;
  totalInvoicedPaise: number;
  totalPaidPaise: number;
  balancePaise: number;
}

interface StockValuationRow {
  variantSku: string;
  productName: string;
  available: number;
  reserved: number;
  unitPricePaise: number;
  valuationPaise: number;
}

type ReportType =
  | "sales_register"
  | "gst_summary"
  | "payments_refunds"
  | "outstanding"
  | "stock_valuation";

interface ReportResponse {
  type: ReportType;
  generatedAt: string;
  summary: Record<string, number>;
  rows: Record<string, unknown>[];
}

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("sales_register");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportData, setReportData] = useState<ReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadReport() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("type", reportType);
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);

        const res = await fetch(`/api/admin/reports?${params.toString()}`);
        if (res.ok && active) {
          const data = await res.json();
          setReportData(data);
        }
      } catch {
        // ignore
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    loadReport();
    return () => {
      active = false;
    };
  }, [reportType, startDate, endDate]);

  async function fetchReport() {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("type", reportType);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const res = await fetch(`/api/admin/reports?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  function handleExportCsv() {
    const params = new URLSearchParams();
    params.set("type", reportType);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    window.open(`/api/admin/reports/export?${params.toString()}`, "_blank");
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          eyebrow="COMMERCIAL & STATUTORY LEDGERS"
          title="Financial Reports"
          titleAccent="Centre"
          subtitle="Accountant-ready sales registers, GST summaries, payment reconciliations, merchant balances, and stock valuations."
        />
        <Button onClick={handleExportCsv} variant="primary" className="flex-shrink-0">
          <Download className="w-4 h-4 mr-2" /> Export to CSV
        </Button>
      </div>

      {/* Report Selection Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "sales_register", label: "Sales Register", icon: Receipt },
            { id: "gst_summary", label: "GST Summary (HSN)", icon: FileSpreadsheet },
            { id: "payments_refunds", label: "Payments & Refunds", icon: CreditCard },
            { id: "outstanding", label: "Merchant Outstanding", icon: Users },
            { id: "stock_valuation", label: "Stock Valuation", icon: Archive },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = reportType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setReportType(tab.id as ReportType)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#002050] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Date Filter Range */}
        <div className="flex items-center gap-2 text-xs">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none"
          />
          <Button onClick={() => fetchReport()} variant="secondary" size="sm">
            Filter
          </Button>
        </div>
      </div>

      {/* Summary Stat Banner */}
      {reportData?.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {reportType === "sales_register" && (
            <>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Invoiced Taxable</span>
                <div className="text-xl font-black text-[#002050] mt-1 font-mono">
                  {formatPaise(reportData.summary.totalTaxablePaise)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Total CGST + SGST</span>
                <div className="text-xl font-black text-[#002050] mt-1 font-mono">
                  {formatPaise(reportData.summary.totalCgstPaise + reportData.summary.totalSgstPaise)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Total IGST</span>
                <div className="text-xl font-black text-[#002050] mt-1 font-mono">
                  {formatPaise(reportData.summary.totalIgstPaise)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Grand Invoice Total</span>
                <div className="text-xl font-black text-emerald-600 mt-1 font-mono">
                  {formatPaise(reportData.summary.totalGrandPaise)}
                </div>
              </div>
            </>
          )}

          {reportType === "gst_summary" && (
            <>
              <div className="bg-white p-4 rounded-xl border border-slate-200 col-span-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Total Taxable Value</span>
                <div className="text-xl font-black text-[#002050] mt-1 font-mono">
                  {formatPaise(reportData.summary.totalTaxablePaise)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 col-span-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Total Output GST</span>
                <div className="text-xl font-black text-[#F26A21] mt-1 font-mono">
                  {formatPaise(reportData.summary.totalTaxPaise)}
                </div>
              </div>
            </>
          )}

          {reportType === "payments_refunds" && (
            <>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Gross Collected</span>
                <div className="text-xl font-black text-[#002050] mt-1 font-mono">
                  {formatPaise(reportData.summary.totalCollectedPaise)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Total Refunded</span>
                <div className="text-xl font-black text-rose-600 mt-1 font-mono">
                  {formatPaise(reportData.summary.totalRefundedPaise)}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 col-span-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Net Collected</span>
                <div className="text-xl font-black text-emerald-600 mt-1 font-mono">
                  {formatPaise(reportData.summary.netCollectedPaise)}
                </div>
              </div>
            </>
          )}

          {reportType === "outstanding" && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 col-span-4">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Total Receivables Outstanding</span>
              <div className="text-2xl font-black text-[#002050] mt-1 font-mono">
                {formatPaise(reportData.summary.totalOutstandingPaise)}
              </div>
            </div>
          )}

          {reportType === "stock_valuation" && (
            <>
              <div className="bg-white p-4 rounded-xl border border-slate-200 col-span-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Total Available Inventory Units</span>
                <div className="text-xl font-black text-[#002050] mt-1 font-mono">
                  {reportData.summary.totalAvailableUnits} units
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 col-span-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Inventory Asset Valuation</span>
                <div className="text-xl font-black text-indigo-600 mt-1 font-mono">
                  {formatPaise(reportData.summary.totalValuationPaise)}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Main Report Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-sm animate-pulse">
            Computing statutory totals and reconciling ledger rows...
          </div>
        ) : !reportData?.rows || reportData.rows.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No records found for the selected reporting parameters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                {reportType === "sales_register" && (
                  <tr>
                    <th className="py-3 px-4">Invoice No</th>
                    <th className="py-3 px-4">Order No</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Merchant</th>
                    <th className="py-3 px-4">GSTIN</th>
                    <th className="py-3 px-4 text-right">Taxable</th>
                    <th className="py-3 px-4 text-right">CGST</th>
                    <th className="py-3 px-4 text-right">SGST</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                )}
                {reportType === "gst_summary" && (
                  <tr>
                    <th className="py-3 px-4">HSN Code</th>
                    <th className="py-3 px-4">Rate (%)</th>
                    <th className="py-3 px-4 text-right">Taxable Value</th>
                    <th className="py-3 px-4 text-right">CGST</th>
                    <th className="py-3 px-4 text-right">SGST</th>
                    <th className="py-3 px-4 text-right">Total Tax</th>
                  </tr>
                )}
                {reportType === "payments_refunds" && (
                  <tr>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Method / UTR</th>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Merchant</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                )}
                {reportType === "outstanding" && (
                  <tr>
                    <th className="py-3 px-4">Merchant Code</th>
                    <th className="py-3 px-4">Business Name</th>
                    <th className="py-3 px-4 text-right">Total Invoiced</th>
                    <th className="py-3 px-4 text-right">Total Paid</th>
                    <th className="py-3 px-4 text-right">Balance Due</th>
                  </tr>
                )}
                {reportType === "stock_valuation" && (
                  <tr>
                    <th className="py-3 px-4">Variant SKU</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4 text-right">Available</th>
                    <th className="py-3 px-4 text-right">Reserved</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-right">Total Asset Valuation</th>
                  </tr>
                )}
              </thead>

              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {reportType === "sales_register" &&
                  (reportData.rows as unknown as SalesRegisterRow[]).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-bold text-[#002050] font-mono">{r.invoiceNo}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{r.orderNo}</td>
                      <td className="py-3 px-4 text-slate-500 font-mono text-xs">
                        {new Date(r.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-bold">{r.merchantName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">{r.gstin}</td>
                      <td className="py-3 px-4 text-right font-mono">{formatPaise(r.taxablePaise)}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{formatPaise(r.cgstPaise)}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{formatPaise(r.sgstPaise)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#002050]">
                        {formatPaise(r.grandTotalPaise)}
                      </td>
                    </tr>
                  ))}

                {reportType === "gst_summary" &&
                  (reportData.rows as unknown as GstSummaryRow[]).map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono font-bold text-[#002050]">{r.hsn}</td>
                      <td className="py-3 px-4 font-bold">{r.ratePercent}%</td>
                      <td className="py-3 px-4 text-right font-mono">{formatPaise(r.taxablePaise)}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{formatPaise(r.cgstPaise)}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{formatPaise(r.sgstPaise)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#F26A21]">
                        {formatPaise(r.totalTaxPaise)}
                      </td>
                    </tr>
                  ))}

                {reportType === "payments_refunds" &&
                  (reportData.rows as unknown as PaymentRefundRow[]).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            r.type === "refund" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {r.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">
                        {r.method} {r.utr ? `(${r.utr})` : ""}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">{r.orderNo}</td>
                      <td className="py-3 px-4 font-bold">{r.merchantName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">
                        {new Date(r.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#002050]">
                        {formatPaise(r.amountPaise)}
                      </td>
                    </tr>
                  ))}

                {reportType === "outstanding" &&
                  (reportData.rows as unknown as OutstandingRow[]).map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono text-slate-500">{r.merchantCode || "Pending"}</td>
                      <td className="py-3 px-4 font-bold text-[#002050]">{r.businessName}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{formatPaise(r.totalInvoicedPaise)}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-emerald-600">
                        {formatPaise(r.totalPaidPaise)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                        {formatPaise(r.balancePaise)}
                      </td>
                    </tr>
                  ))}

                {reportType === "stock_valuation" &&
                  (reportData.rows as unknown as StockValuationRow[]).map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono font-bold text-[#002050]">{r.variantSku}</td>
                      <td className="py-3 px-4 font-bold">{r.productName}</td>
                      <td className="py-3 px-4 text-right font-mono">{r.available}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-400">{r.reserved}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{formatPaise(r.unitPricePaise)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-indigo-700">
                        {formatPaise(r.valuationPaise)}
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
