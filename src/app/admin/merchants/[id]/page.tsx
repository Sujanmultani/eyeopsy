"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { formatPaiseToINR } from "@/lib/format";
import {
  ArrowLeft,
  Building2,
  User,
  FileText,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ShoppingBag,
  History,
  CreditCard,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  Download,
  X,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { Toast } from "@/components/ui/Toast";

interface DocumentItem {
  id: string;
  type: string;
  status: string;
  mimeType: string;
  size: number;
  reviewNote?: string;
  signedUrl: string;
  createdAt: string;
}

interface MerchantDetail {
  merchant: {
    id: string;
    applicationId: string;
    merchantCode?: string;
    businessName: string;
    businessType: string;
    businessEmail: string;
    mobile: string;
    address: {
      line1: string;
      city: string;
      state: string;
      pin: string;
    };
    gstin?: string;
    pan?: string;
    authorizedPerson: {
      fullName: string;
      dob?: string;
      role: string;
      isOwner: boolean;
    };
    status: string;
    reviewNote?: string;
    completedOrderCount?: number;
    trialUsed?: boolean;
    applicableMoq?: number;
    createdAt: string;
  };
  user: {
    email: string;
    status: string;
    lastLoginAt?: string;
  };
  documents: DocumentItem[];
  recentOrders?: Array<{
    id: string;
    orderNo: string;
    status: string;
    paymentStatus: string;
    grandTotalPaise: number;
    createdAt: string;
  }>;
  recentPayments?: Array<{
    id: string;
    amountPaise: number;
    type: string;
    status: string;
    createdAt: string;
  }>;
  auditLogs?: Array<{
    id?: string;
    _id?: string;
    action: string;
    reason?: string;
    createdAt: string;
  }>;
}

export default function AdminMerchantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [data, setData] = useState<MerchantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"profile" | "documents" | "orders" | "payments" | "audit">("profile");

  // Merchant Application review modal
  const [modalAction, setModalAction] = useState<"approve" | "reject" | "needs_info" | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "danger"; message: string } | null>(null);

  // Document viewer modal
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [docReviewNote, setDocReviewNote] = useState("");
  const [submittingDocReview, setSubmittingDocReview] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/admin/merchants/${id}`);
        if (!res.ok) {
          throw new Error("Failed to load merchant details.");
        }
        const json = await res.json();
        if (active) {
          setData(json);
        }
      } catch (err: unknown) {
        const e = err as Error;
        if (active) {
          setError(e.message);
        }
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
  }, [id]);

  async function loadDetail() {
    try {
      const res = await fetch(`/api/admin/merchants/${id}`);
      if (!res.ok) {
        throw new Error("Failed to load merchant details.");
      }
      const json = await res.json();
      setData(json);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    }
  }

  async function handleReviewSubmit() {
    if (!modalAction) return;

    if ((modalAction === "reject" || modalAction === "needs_info") && !actionReason.trim()) {
      setReasonError("A reason is mandatory when rejecting or requesting more info.");
      return;
    }

    setReasonError(null);
    setSubmittingAction(true);
    try {
      const res = await fetch(`/api/admin/merchants/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: modalAction,
          reason: actionReason.trim(),
        }),
      });

      const resJson = await res.json();
      if (!res.ok) {
        throw new Error(resJson.error || "Failed to submit review action.");
      }

      setToast({ type: "success", message: `Merchant application status updated to: ${resJson.status.toUpperCase()}` });
      setModalAction(null);
      setActionReason("");
      loadDetail();
    } catch (err: unknown) {
      const e = err as Error;
      setToast({ type: "danger", message: e.message || "Failed to submit review action." });
    } finally {
      setSubmittingAction(false);
    }
  }

  async function handleDocReview(docId: string, status: "verified" | "rejected") {
    if (status === "rejected" && !docReviewNote.trim()) {
      setToast({ type: "danger", message: "Please provide a reason when rejecting a document." });
      return;
    }

    setSubmittingDocReview(true);
    try {
      const res = await fetch(`/api/admin/merchants/${id}/documents/${docId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNote: docReviewNote.trim(),
        }),
      });

      const resJson = await res.json();
      if (!res.ok) {
        throw new Error(resJson.error || "Failed to review document.");
      }

      setToast({ type: "success", message: `Document marked as ${status.toUpperCase()}.` });
      setSelectedDoc(null);
      setDocReviewNote("");
      loadDetail();
    } catch (err: unknown) {
      const e = err as Error;
      setToast({ type: "danger", message: e.message || "Failed to review document." });
    } finally {
      setSubmittingDocReview(false);
    }
  }

  if (loading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F26A21]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-8 text-center text-sm text-[#D64545] border-[#FECACA] bg-[#FEF2F2]">
        {error || "Merchant not found."}
      </Card>
    );
  }

  const { merchant, user, documents, recentOrders = [], recentPayments = [], auditLogs = [] } = data;

  const docTypeLabels: Record<string, string> = {
    gst_certificate: "GST Registration Certificate",
    business_pan: "Business PAN Card",
    shop_license: "Shop Establishment License",
    udyam: "Udyam Aadhar Registration",
    identity_pan: "Owner Identity Proof",
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans pb-16 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Top breadcrumb and actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/merchants"
            className="p-2.5 rounded-full bg-white border border-[#E4E8EF] hover:bg-[#F5F8FC] text-[#002050] transition shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight">
                {merchant.businessName}
              </h2>
              <StatusChip status={merchant.status} />
            </div>
            <div className="flex items-center gap-2 text-xs text-[#6B7A90] font-mono mt-0.5">
              <span>App ID: {merchant.applicationId}</span>
              {merchant.merchantCode && (
                <span className="text-[#1E8E5A] font-bold bg-[#ECFDF5] px-2 py-0.5 rounded border border-[#A7F3D0]">
                  Code: {merchant.merchantCode}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {merchant.status !== "approved" && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setModalAction("approve");
                setActionReason("Verification completed. Approved for wholesale operations.");
              }}
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              Approve
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setModalAction("needs_info");
              setActionReason("");
            }}
          >
            <AlertTriangle className="w-4 h-4 mr-1.5 text-[#D98A00]" />
            Request Info
          </Button>

          {merchant.status !== "rejected" && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setModalAction("reject");
                setActionReason("");
              }}
            >
              <XCircle className="w-4 h-4 mr-1.5" />
              Reject
            </Button>
          )}
        </div>
      </div>

      {/* Commercial Qualification Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 bg-white rounded-xl border border-[#E4E8EF] flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-[#6B7A90]">Completed Orders</div>
            <div className="text-base font-black text-[#002050]">{merchant.completedOrderCount ?? 0}</div>
          </div>
          <ShoppingBag className="w-5 h-5 text-[#2C4868]/40" />
        </div>
        <div className="p-3 bg-white rounded-xl border border-[#E4E8EF] flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-[#6B7A90]">Sample Kit Status</div>
            <div className={`text-xs font-bold ${merchant.trialUsed ? "text-[#D98A00]" : "text-[#1E8E5A]"}`}>
              {merchant.trialUsed ? "Trial Kit Redeemed" : "Trial Kit Eligible"}
            </div>
          </div>
          <ShieldCheck className="w-5 h-5 text-[#2C4868]/40" />
        </div>
        <div className="p-3 bg-white rounded-xl border border-[#E4E8EF] flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-[#6B7A90]">Current Order Minimum (MOQ)</div>
            <div className="text-xs font-bold text-[#002050]">
              {(merchant.completedOrderCount ?? 0) === 0 ? "First Order MOQ: 50 units" : "Repeat Order MOQ: 100 units"}
            </div>
          </div>
          <Building2 className="w-5 h-5 text-[#2C4868]/40" />
        </div>
      </div>

      {/* Tabs Bar (Profile, Documents, Orders, Payments, Audit) */}
      <div className="flex items-center gap-2 border-b border-[#E4E8EF] pb-2 text-xs font-bold overflow-x-auto">
        {[
          { id: "profile", label: "Profile", icon: Building2 },
          { id: "documents", label: `Documents (${documents.length})`, icon: FileText },
          { id: "orders", label: `Orders (${merchant.completedOrderCount ?? 0})`, icon: ShoppingBag },
          { id: "payments", label: `Payments (${recentPayments.length})`, icon: CreditCard },
          { id: "audit", label: "Audit & Review", icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-[#002050] text-white shadow-xs"
                  : "bg-white text-[#44546C] border border-[#E4E8EF] hover:bg-[#F5F8FC]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: Profile */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 border-[#E4E8EF] space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2C4868] uppercase tracking-wider border-b border-[#E4E8EF] pb-3">
              <Building2 className="w-4 h-4 text-[#F26A21]" />
              <span>Business Entity Information</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Business Name</span>
                <span className="text-[#002050] font-bold text-sm">{merchant.businessName}</span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Business Type</span>
                <span className="text-[#44546C]">{merchant.businessType}</span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Email</span>
                <span className="text-[#44546C]">{merchant.businessEmail}</span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Mobile</span>
                <span className="text-[#44546C] font-mono">{merchant.mobile}</span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">GSTIN</span>
                <span className="text-[#002050] font-mono font-bold">
                  {merchant.gstin || "Not provided"}
                </span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">PAN</span>
                <span className="text-[#002050] font-mono font-bold">
                  {merchant.pan || "Not provided"}
                </span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Address</span>
                <span className="text-[#44546C]">
                  {merchant.address.line1}, {merchant.address.city}, {merchant.address.state} - {merchant.address.pin}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-[#E4E8EF] space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2C4868] uppercase tracking-wider border-b border-[#E4E8EF] pb-3">
              <User className="w-4 h-4 text-[#F26A21]" />
              <span>Authorized Signatory & Portal User</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Signatory Name</span>
                <span className="text-[#002050] font-bold text-sm">{merchant.authorizedPerson.fullName}</span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Designation / Role</span>
                <span className="text-[#44546C]">{merchant.authorizedPerson.role}</span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Primary Ownership</span>
                <span className="text-[#44546C]">
                  {merchant.authorizedPerson.isOwner ? "Proprietor / Managing Partner" : "Authorized Representative"}
                </span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Login Account</span>
                <span className="text-[#002050]">{user.email}</span>
              </div>
              <div>
                <span className="text-[#6B7A90] font-bold uppercase text-[10px] block">Submitted Date</span>
                <span className="text-[#44546C]">
                  {new Date(merchant.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Documents */}
      {activeTab === "documents" && (
        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E8EF] pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2C4868] uppercase tracking-wider">
              <FileText className="w-4 h-4 text-[#F26A21]" />
              <span>Verification Documents (KYC)</span>
            </div>
            <span className="text-xs text-[#6B7A90]">{documents.length} files attached</span>
          </div>

          {documents.length === 0 ? (
            <p className="text-xs text-[#6B7A90] py-6 text-center">No documents uploaded.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-4 rounded-xl border border-[#E4E8EF] bg-[#F5F8FC] flex flex-col justify-between text-xs space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-[#002050]">
                        {docTypeLabels[doc.type] || doc.type}
                      </div>
                      <div className="text-[11px] text-[#6B7A90] mt-0.5">
                        {doc.mimeType} • {(doc.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                    <StatusChip status={doc.status} />
                  </div>

                  {doc.reviewNote && (
                    <div className="text-[11px] text-[#44546C] bg-white p-2 rounded border border-[#E4E8EF]">
                      <strong>Note:</strong> {doc.reviewNote}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#E4E8EF]/60">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedDoc(doc);
                        setZoomLevel(100);
                        setDocReviewNote(doc.reviewNote || "");
                      }}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      View & Review
                    </Button>
                    {doc.signedUrl && (
                      <a href={doc.signedUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="sm">
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab: Orders */}
      {activeTab === "orders" && (
        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E8EF] pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2C4868] uppercase tracking-wider">
              <ShoppingBag className="w-4 h-4 text-[#F26A21]" />
              <span>Merchant Orders</span>
            </div>
            <Link href={`/admin/orders?search=${encodeURIComponent(merchant.businessName)}`}>
              <Button variant="outline" size="sm">View In Orders Table</Button>
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-xs text-[#6B7A90] py-6 text-center">No orders placed by this merchant yet.</p>
          ) : (
            <div className="divide-y divide-[#E4E8EF]">
              {recentOrders.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <Link href={`/admin/orders/${o.id}`} className="font-bold text-[#002050] hover:text-[#F26A21]">
                      {o.orderNo}
                    </Link>
                    <div className="text-[11px] text-[#6B7A90]">
                      {new Date(o.createdAt).toLocaleDateString("en-IN")} • {formatPaiseToINR(o.grandTotalPaise)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusChip status={o.status} />
                    <StatusChip status={o.paymentStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab: Payments */}
      {activeTab === "payments" && (
        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E8EF] pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2C4868] uppercase tracking-wider">
              <CreditCard className="w-4 h-4 text-[#F26A21]" />
              <span>Payment Transactions</span>
            </div>
            <Link href="/admin/payments">
              <Button variant="outline" size="sm">All Payments</Button>
            </Link>
          </div>

          {recentPayments.length === 0 ? (
            <p className="text-xs text-[#6B7A90] py-6 text-center">No recorded payment transactions for this merchant.</p>
          ) : (
            <div className="divide-y divide-[#E4E8EF]">
              {recentPayments.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-[#002050]">{formatPaiseToINR(p.amountPaise)}</span>
                    <span className="text-[11px] text-[#6B7A90] ml-2">({p.type})</span>
                    <div className="text-[11px] text-[#6B7A90]">
                      {new Date(p.createdAt).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <StatusChip status={p.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab: Audit */}
      {activeTab === "audit" && (
        <Card className="p-6 border-[#E4E8EF] space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E8EF] pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2C4868] uppercase tracking-wider">
              <History className="w-4 h-4 text-[#F26A21]" />
              <span>Audit Trail & Activity Log</span>
            </div>
            <Link
              href={`/admin/audit-logs?entityType=Merchant&entityId=${id}`}
              className="text-xs font-bold text-[#F26A21] hover:underline flex items-center gap-1"
            >
              <span>View Full History</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {merchant.reviewNote && (
            <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF] space-y-1">
              <span className="font-bold uppercase tracking-wider text-[10px] text-[#2563EB]">
                Latest Compliance Remark:
              </span>
              <p className="leading-relaxed">{merchant.reviewNote}</p>
            </div>
          )}

          {auditLogs.length > 0 ? (
            <div className="space-y-3 pt-2">
              {auditLogs.map((log, i) => (
                <div key={log.id || log._id || i} className="p-3 bg-[#F5F8FC] rounded-xl border border-[#E4E8EF] text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#002050] uppercase text-[11px]">{log.action}</span>
                    <span className="text-[10px] text-[#6B7A90]">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                  {log.reason && <p className="text-[#44546C] mt-1">{log.reason}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#6B7A90] py-4">No logged events on record.</p>
          )}
        </Card>
      )}

      {/* Document Viewer Modal with Zoom & Per-Document Review */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-4xl w-full bg-white rounded-2xl shadow-2xl border border-[#E4E8EF] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-[#E4E8EF] flex items-center justify-between bg-[#F5F8FC]">
              <div>
                <h3 className="font-black text-[#002050] text-sm">
                  {docTypeLabels[selectedDoc.type] || selectedDoc.type}
                </h3>
                <div className="text-[11px] text-[#6B7A90]">
                  {selectedDoc.mimeType} • {(selectedDoc.size / 1024).toFixed(1)} KB • Status: {selectedDoc.status}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setZoomLevel((z) => Math.max(50, z - 25))}
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </Button>
                <span className="text-xs font-mono font-bold w-12 text-center">{zoomLevel}%</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setZoomLevel((z) => Math.min(250, z + 25))}
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setZoomLevel(100)}
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </Button>
                {selectedDoc.signedUrl && (
                  <a href={selectedDoc.signedUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="secondary" size="sm">
                      <Download className="w-3.5 h-3.5 mr-1" /> Download
                    </Button>
                  </a>
                )}
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="p-1.5 rounded-lg text-[#6B7A90] hover:text-[#002050]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Preview Pane */}
            <div className="flex-1 overflow-auto p-4 bg-slate-100 flex items-center justify-center min-h-[300px]">
              {selectedDoc.signedUrl ? (
                selectedDoc.mimeType.includes("pdf") ? (
                  <iframe
                    src={selectedDoc.signedUrl}
                    className="w-full h-[500px] rounded border bg-white"
                    title="PDF Document Preview"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedDoc.signedUrl}
                    alt="Document Preview"
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: "center center" }}
                    className="max-h-[500px] object-contain transition-transform duration-150"
                  />
                )
              ) : (
                <div className="text-center text-xs text-[#6B7A90] p-12">
                  Preview not available for this role or URL expired.
                </div>
              )}
            </div>

            {/* Per-document review controls */}
            <div className="p-4 border-t border-[#E4E8EF] bg-white space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-[#2C4868] uppercase tracking-wider mb-1">
                  Document Audit Note / Rejection Reason
                </label>
                <input
                  type="text"
                  placeholder="e.g. Document image is clear and verified / Name mismatch with PAN"
                  value={docReviewNote}
                  onChange={(e) => setDocReviewNote(e.target.value)}
                  className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:ring-2 focus:ring-[#F26A21] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDoc(null)}
                >
                  Close
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={submittingDocReview}
                  onClick={() => handleDocReview(selectedDoc.id, "rejected")}
                >
                  <XCircle className="w-3.5 h-3.5 mr-1" />
                  Reject Document
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={submittingDocReview}
                  onClick={() => handleDocReview(selectedDoc.id, "verified")}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  Verify Document
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Confirmation Modal */}
      {modalAction && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 space-y-4 shadow-xl border-[#E4E8EF] bg-white">
            <h3 className="text-lg font-black text-[#002050] capitalize">
              {modalAction === "approve"
                ? "Approve Merchant Application"
                : modalAction === "reject"
                ? "Reject Merchant Application"
                : "Request Additional Information"}
            </h3>

            <p className="text-xs text-[#44546C] leading-relaxed">
              {modalAction === "approve"
                ? "This will atomically generate the official Merchant Code (EOP-MER-XXXXX), unlock wholesale purchasing, and notify the partner."
                : modalAction === "reject"
                ? "Provide the justification for rejecting this application. This remark will be logged and dispatched to the applicant."
                : "Specify what clarification or updated document is required."}
            </p>

            <div>
              <label className="block text-[10px] font-bold text-[#2C4868] uppercase tracking-wider mb-1">
                {modalAction === "approve" ? "Approval Remarks (Optional)" : "Reason / Required Clarification *"}
              </label>
              <textarea
                rows={3}
                required={modalAction !== "approve"}
                placeholder="Enter review remarks..."
                value={actionReason}
                onChange={(e) => {
                  setActionReason(e.target.value);
                  if (reasonError) setReasonError(null);
                }}
                aria-invalid={Boolean(reasonError)}
                aria-describedby={reasonError ? "action-reason-error" : undefined}
                className={`w-full p-2.5 bg-[#F5F8FC] border rounded-xl text-xs text-[#002050] focus:outline-none focus:ring-2 focus:ring-[#F26A21] ${
                  reasonError ? "border-status-danger ring-1 ring-status-danger" : "border-[#E4E8EF]"
                }`}
              />
              {reasonError && (
                <p id="action-reason-error" className="text-xs text-status-danger font-semibold mt-1">
                  {reasonError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setModalAction(null)}
              >
                Cancel
              </Button>
              <Button
                variant={modalAction === "approve" ? "primary" : modalAction === "reject" ? "destructive" : "secondary"}
                size="sm"
                onClick={handleReviewSubmit}
                disabled={submittingAction}
              >
                {submittingAction && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />}
                <span>Confirm {modalAction.toUpperCase()}</span>
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
