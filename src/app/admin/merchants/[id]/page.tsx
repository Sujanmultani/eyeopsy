"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Calendar,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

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
    createdAt: string;
  };
  user: {
    email: string;
    status: string;
    lastLoginAt?: string;
  };
  documents: {
    id: string;
    type: string;
    status: string;
    mimeType: string;
    size: number;
    reviewNote?: string;
    signedUrl: string;
    createdAt: string;
  }[];
}

export default function AdminMerchantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [data, setData] = useState<MerchantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Review modal state
  const [modalAction, setModalAction] = useState<"approve" | "reject" | "needs_info" | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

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
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [id]);

  async function handleReviewSubmit() {
    if (!modalAction) return;

    if ((modalAction === "reject" || modalAction === "needs_info") && !actionReason.trim()) {
      alert("A reason is mandatory when rejecting or requesting more info.");
      return;
    }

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

      alert(`Merchant application status updated to: ${resJson.status.toUpperCase()}`);
      setModalAction(null);
      setActionReason("");
      loadDetail();
    } catch (err: unknown) {
      const e = err as Error;
      alert(e.message);
    } finally {
      setSubmittingAction(false);
    }
  }

  if (loading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2A5B]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center text-sm text-red-600 bg-white rounded-2xl border border-red-200">
        {error || "Merchant not found."}
      </div>
    );
  }

  const { merchant, user, documents } = data;

  const docTypeLabels: Record<string, string> = {
    gst_certificate: "GST Registration Certificate",
    business_pan: "Business PAN Card",
    shop_license: "Shop Establishment License",
    udyam: "Udyam Aadhar Registration",
    identity_pan: "Owner Identity Proof",
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top breadcrumb and actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/merchants"
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#0B2A5B]">
              {merchant.businessName}
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
              <span>App ID: {merchant.applicationId}</span>
              {merchant.merchantCode && (
                <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Code: {merchant.merchantCode}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {merchant.status !== "approved" && (
            <button
              onClick={() => {
                setModalAction("approve");
                setActionReason("Verification completed. Approved for wholesale operations.");
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Approve Application</span>
            </button>
          )}

          <button
            onClick={() => {
              setModalAction("needs_info");
              setActionReason("");
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Request Info</span>
          </button>

          {merchant.status !== "rejected" && (
            <button
              onClick={() => {
                setModalAction("reject");
                setActionReason("");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 text-xs font-semibold transition-colors"
            >
              <XCircle className="w-4 h-4" />
              <span>Reject</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Alert if Reviewed */}
      {merchant.reviewNote && (
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
          <span className="font-bold uppercase tracking-wider text-[10px] text-blue-700">
            Latest Review Note / History:
          </span>
          <p>{merchant.reviewNote}</p>
        </div>
      )}

      {/* Grid of details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Business Information Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B2A5B] border-b border-slate-100 pb-3">
            <Building2 className="w-4 h-4 text-[#F26A21]" />
            <span>Store / Business Entity</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Business Name</span>
              <span className="text-slate-900 font-bold">{merchant.businessName}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Business Type</span>
              <span className="text-slate-800">{merchant.businessType}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Registered Email</span>
              <span className="text-slate-800">{merchant.businessEmail}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Mobile</span>
              <span className="text-slate-800 font-mono">{merchant.mobile}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">GSTIN</span>
              <span className="text-slate-800 font-mono font-bold">
                {merchant.gstin || "Not provided"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">PAN</span>
              <span className="text-slate-800 font-mono font-bold">
                {merchant.pan || "Not provided"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Completed Orders</span>
              <span className="text-slate-900 font-bold font-mono">
                {merchant.completedOrderCount ?? 0}{" "}
                <span className="text-slate-500 font-normal">
                  ({(merchant.completedOrderCount ?? 0) === 0 ? "First-Order Buyer" : "Repeat Buyer"})
                </span>
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Physical Address</span>
              <span className="text-slate-800">
                {merchant.address.line1}, {merchant.address.city}, {merchant.address.state} - {merchant.address.pin}
              </span>
            </div>
          </div>
        </div>

        {/* Authorized Person & User Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B2A5B] border-b border-slate-100 pb-3">
            <User className="w-4 h-4 text-[#F26A21]" />
            <span>Authorized Signatory & Account</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Signatory Full Name</span>
              <span className="text-slate-900 font-bold">{merchant.authorizedPerson.fullName}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Designation / Role</span>
              <span className="text-slate-800">{merchant.authorizedPerson.role}</span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Primary Owner</span>
              <span className="text-slate-800">
                {merchant.authorizedPerson.isOwner ? "Yes (Proprietor / Owner)" : "Authorized Representative"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Portal User Status</span>
              <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {user.status.toUpperCase()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-semibold uppercase block">Application Submitted On</span>
              <span className="text-slate-800">
                {new Date(merchant.createdAt).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KYC Documents Section */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B2A5B]">
            <FileText className="w-4 h-4 text-[#F26A21]" />
            <span>Verification Documents (KYC)</span>
          </div>
          <span className="text-xs text-slate-400">
            {documents.length} files attached
          </span>
        </div>

        {documents.length === 0 ? (
          <p className="text-xs text-slate-400">No documents uploaded.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-800">
                    {docTypeLabels[doc.type] || doc.type}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {doc.mimeType} • {(doc.size / 1024).toFixed(1)} KB
                  </div>
                </div>

                <a
                  href={doc.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold transition-colors"
                >
                  <span>View Doc</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Confirmation Modal */}
      {modalAction && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#0B2A5B] capitalize">
              {modalAction === "approve"
                ? "Approve Merchant Application"
                : modalAction === "reject"
                ? "Reject Merchant Application"
                : "Request Additional Information"}
            </h3>

            <p className="text-xs text-slate-600">
              {modalAction === "approve"
                ? "This will atomically generate the official Merchant Code (EOP-MER-XXXXX), activate their bulk ordering privileges, and send a confirmation email."
                : modalAction === "reject"
                ? "Please provide the reason for declining this application. This note will be recorded and sent to the applicant."
                : "Specify what information or updated document is required from the merchant."}
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                {modalAction === "approve" ? "Approval Note (Optional)" : "Reason / Note *"}
              </label>
              <textarea
                rows={3}
                required={modalAction !== "approve"}
                placeholder="Enter review remarks..."
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalAction(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReviewSubmit}
                disabled={submittingAction}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white ${
                  modalAction === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : modalAction === "reject"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-orange-600 hover:bg-orange-700"
                }`}
              >
                {submittingAction && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm {modalAction.toUpperCase()}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
