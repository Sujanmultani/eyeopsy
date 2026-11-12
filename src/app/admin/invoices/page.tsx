"use client";

import { useEffect, useState } from "react";
import { formatPaiseToINR } from "@/lib/format";
import {
  Receipt,
  Download,
  Upload,
  Search,
  Filter,
  Loader2,
  AlertCircle,
  X,
  FileText,
  FileCheck,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";

interface AdminInvoiceItem {
  _id: string;
  invoiceNo: string;
  type: "invoice" | "credit_note" | "external_bill";
  merchantId?: {
    _id: string;
    businessName: string;
  };
  immutableSnapshot?: {
    grandTotalPaise: number;
    buyer: {
      name: string;
      gstin?: string;
    };
  };
  externalBill?: {
    billNo: string;
    billDate: string;
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
  };
  createdAt: string;
}

export default function AdminInvoicesPage() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<AdminInvoiceItem[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMerchantId, setUploadMerchantId] = useState("");
  const [uploadOrderId, setUploadOrderId] = useState("");
  const [uploadBillNo, setUploadBillNo] = useState("");
  const [uploadBillDate, setUploadBillDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [uploadReference, setUploadReference] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [sendNotification, setSendNotification] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadInvoices() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (typeFilter !== "all") params.set("type", typeFilter);

        const res = await fetch(`/api/admin/invoices?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (active) setInvoices(data.invoices || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(() => {
      loadInvoices();
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, typeFilter]);

  async function handleUploadExternalBill(e: React.FormEvent) {
    e.preventDefault();
    setUploadError(null);

    if (!uploadFile) {
      setUploadError("Please select a PDF invoice file");
      return;
    }

    if (uploadFile.type !== "application/pdf") {
      setUploadError("Only PDF files are supported");
      return;
    }

    if (uploadFile.size > 5 * 1024 * 1024) {
      setUploadError("File exceeds 5MB size limit");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("merchantId", uploadMerchantId.trim());
      if (uploadOrderId.trim()) formData.append("orderId", uploadOrderId.trim());
      formData.append("billNo", uploadBillNo.trim());
      formData.append("billDate", uploadBillDate);
      if (uploadReference.trim()) formData.append("reference", uploadReference.trim());
      formData.append("sendNotification", sendNotification ? "true" : "false");

      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload external bill");
      }

      setShowUploadModal(false);
      setUploadMerchantId("");
      setUploadOrderId("");
      setUploadBillNo("");
      setUploadFile(null);

      // Reload
      const reload = await fetch("/api/admin/invoices");
      if (reload.ok) {
        const reloadData = await reload.json();
        setInvoices(reloadData.invoices || []);
      }
    } catch (err: unknown) {
      setUploadError((err as Error).message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const invoiceCount = invoices.filter((i) => i.type === "invoice").length;
  const creditNoteCount = invoices.filter((i) => i.type === "credit_note").length;
  const externalBillCount = invoices.filter((i) => i.type === "external_bill").length;

  return (
    <div className="space-y-8 max-w-7xl font-sans pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          eyebrow="FINANCIAL AUDIT"
          title="Invoice"
          titleAccent="Central"
          subtitle="Audit auto-generated GST invoices, credit notes, and upload third-party optical bills."
        />

        <Button
          variant="primary"
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-2 self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          <span>Upload External Bill (PDF)</span>
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          icon={Receipt}
          label="Total Invoices"
          value={invoices.length}
        />
        <StatCard
          icon={FileCheck}
          label="Tax Invoices (GST)"
          value={invoiceCount}
        />
        <StatCard
          icon={FileText}
          label="Credit Notes"
          value={creditNoteCount}
        />
        <StatCard
          icon={Upload}
          label="External Bills"
          value={externalBillCount}
        />
      </div>

      {/* Search and Filters */}
      <Card className="p-4 bg-white border border-[#E4E8EF] shadow-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-[#6B7A90] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search invoice no, bill no, merchant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21] focus:ring-2 focus:ring-[#F26A21]/20 transition"
            />
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#6B7A90] mr-2">
              <Filter className="w-4 h-4 text-[#F26A21]" />
              <span>TYPE:</span>
            </div>
            {[
              { label: "All Docs", val: "all" },
              { label: "Tax Invoices", val: "invoice" },
              { label: "Credit Notes", val: "credit_note" },
              { label: "External Bills", val: "external_bill" },
            ].map((tab) => (
              <button
                key={tab.val}
                onClick={() => setTypeFilter(tab.val)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  typeFilter === tab.val
                    ? "bg-[#002050] text-white shadow-sm"
                    : "bg-[#F5F8FC] text-[#44546C] hover:bg-[#E4E8EF]/60 hover:text-[#002050]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Invoices List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-white border border-[#E4E8EF] rounded-2xl" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <Card className="text-center py-16 p-8 border-[#E4E8EF] bg-white">
          <div className="w-14 h-14 rounded-full bg-[#F5F8FC] border border-[#E4E8EF] flex items-center justify-center mx-auto mb-4 text-[#6B7A90]">
            <Receipt className="w-7 h-7 text-[#002050]" />
          </div>
          <h3 className="font-extrabold text-[#002050] text-base">No invoice documents found</h3>
          <p className="text-xs text-[#6B7A90] mt-1 max-w-sm mx-auto">
            Documents will appear automatically on order confirmation or after an external bill PDF is uploaded.
          </p>
        </Card>
      ) : (
        <div className="bg-white border border-[#E4E8EF] rounded-2xl divide-y divide-[#E4E8EF] shadow-sm overflow-hidden">
          {invoices.map((inv) => {
            const isExternal = inv.type === "external_bill";
            const downloadUrl = isExternal
              ? inv.externalBill?.fileUrl || "#"
              : `/api/admin/invoices/${inv._id}/pdf`;

            return (
              <div
                key={inv._id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F5F8FC]/60 transition"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-black text-[#002050] text-base tracking-tight">
                      {inv.invoiceNo}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                        inv.type === "credit_note"
                          ? "bg-[#FFFBEB] text-[#D98A00] border border-[#FDE68A]"
                          : isExternal
                          ? "bg-[#F3E8FF] text-[#7E22CE] border border-[#E9D5FF]"
                          : "bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]"
                      }`}
                    >
                      {inv.type.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="text-xs text-[#6B7A90] flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      Date:{" "}
                      <span className="text-[#44546C] font-semibold">
                        {new Date(
                          isExternal && inv.externalBill?.billDate
                            ? inv.externalBill.billDate
                            : inv.createdAt
                        ).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </span>
                    {inv.merchantId && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-[#E4E8EF]" />
                        <span>
                          Merchant:{" "}
                          <strong className="text-[#002050]">{inv.merchantId.businessName}</strong>
                        </span>
                      </>
                    )}
                    {isExternal && inv.externalBill && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-[#E4E8EF]" />
                        <span className="font-mono text-[#002050] font-bold">
                          Bill Ref: {inv.externalBill.billNo}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E4E8EF]">
                  {inv.immutableSnapshot && (
                    <div className="text-left sm:text-right">
                      <div className="text-[10px] uppercase font-bold tracking-wider text-[#6B7A90]">
                        Invoice Total
                      </div>
                      <div className="text-base font-black text-[#002050]">
                        {formatPaiseToINR(inv.immutableSnapshot.grandTotalPaise)}
                      </div>
                    </div>
                  )}

                  <a
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="secondary" size="sm" className="flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-[#F26A21]" />
                      <span>Download PDF</span>
                    </Button>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload External Bill Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-[#002050]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-[#E4E8EF] relative">
            <button
              onClick={() => setShowUploadModal(false)}
              className="absolute top-5 right-5 text-[#6B7A90] hover:text-[#002050] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#F26A21]">
                EXTERNAL DOCUMENT
              </span>
              <h3 className="font-black text-[#002050] text-xl">Upload PDF Bill</h3>
              <p className="text-xs text-[#6B7A90] mt-1">
                Attach an external manual bill or vendor invoice to a merchant profile. PDF only (max 5MB).
              </p>
            </div>

            {uploadError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[#D64545] text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUploadExternalBill} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Merchant MongoDB ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 64f1a2b3c4d5e6f7..."
                  value={uploadMerchantId}
                  onChange={(e) => setUploadMerchantId(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl font-mono text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Order MongoDB ID (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Optional linked order ID"
                  value={uploadOrderId}
                  onChange={(e) => setUploadOrderId(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl font-mono text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#002050] block mb-1">Bill Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BILL-9988"
                    value={uploadBillNo}
                    onChange={(e) => setUploadBillNo(e.target.value)}
                    className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
                  />
                </div>

                <div>
                  <label className="font-bold text-[#002050] block mb-1">Bill Date *</label>
                  <input
                    type="date"
                    required
                    value={uploadBillDate}
                    onChange={(e) => setUploadBillDate(e.target.value)}
                    className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">
                  Reference / Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Courier Docket or Purchase Order ref"
                  value={uploadReference}
                  onChange={(e) => setUploadReference(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21]"
                />
              </div>

              <div>
                <label className="font-bold text-[#002050] block mb-1">PDF File (Max 5MB) *</label>
                <input
                  type="file"
                  accept="application/pdf"
                  required
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full p-2 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="sendNotif"
                  checked={sendNotification}
                  onChange={(e) => setSendNotification(e.target.checked)}
                  className="w-4 h-4 rounded text-[#F26A21] focus:ring-[#F26A21]"
                />
                <label htmlFor="sendNotif" className="text-xs font-semibold text-[#44546C] cursor-pointer">
                  Send email notification to merchant upon upload
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={uploading}
                >
                  {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Upload Document
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
