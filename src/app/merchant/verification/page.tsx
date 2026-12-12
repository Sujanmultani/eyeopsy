"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  FileCheck,
  Building,
  FileText,
  MailCheck,
  Calendar,
  AlertCircle,
  Store,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";

interface MerchantVerificationResp {
  merchant: {
    applicationId: string;
    merchantCode: string | null;
    businessName: string;
    businessEmail: string;
    gstin: string | null;
    pan: string | null;
    status: string;
    reviewNote: string | null;
    reviewedAt: string | null;
    createdAt: string;
  };
  documents: Array<{
    id: string;
    type: "gst_certificate" | "business_pan" | "shop_license" | "udyam" | "identity_pan";
    mimeType: string;
    size: number;
    status: string;
    reviewNote: string | null;
    createdAt: string;
  }>;
}

function formatDate(iso?: string | null): string {
  if (!iso) return "Pending";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function mapDocStatus(docStatus?: string, merchantStatus?: string): string {
  if (!docStatus) {
    return merchantStatus === "approved" ? "NOT_STARTED" : "NOT_STARTED";
  }
  const s = docStatus.toUpperCase();
  if (s === "APPROVED" || s === "VERIFIED") return "APPROVED";
  if (s === "REJECTED") return "REJECTED";
  if (s === "NEEDS_INFO") return "RESUBMIT";
  if (merchantStatus === "approved") return "APPROVED";
  return "SUBMITTED";
}

export default function MerchantVerificationPage() {
  const [data, setData] = useState<MerchantVerificationResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/merchant/verification", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load KYC verification records.");
        const json = await res.json();
        if (active) setData(json);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load verification data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-5xl font-sans pb-16">
        <div className="h-8 bg-[#E4E8EF] rounded w-1/3" />
        <div className="h-44 bg-white border border-[#E4E8EF] rounded-2xl" />
        <div className="h-32 bg-white border border-[#E4E8EF] rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-6 max-w-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-3">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        <span>{error || "Verification status unavailable."}</span>
      </Card>
    );
  }

  const { merchant, documents } = data;
  const docByType = new Map(documents.map((d) => [d.type, d]));
  const panDoc = docByType.get("identity_pan") || docByType.get("business_pan");
  const udyamDoc = docByType.get("udyam");
  const gstDoc = docByType.get("gst_certificate");
  const shopDoc = docByType.get("shop_license");

  const isMerchantApproved = merchant.status === "approved";

  const checkpoints = [
    {
      title: "Business Email OTP Verification",
      category: "Account Security",
      icon: MailCheck,
      mandatory: true,
      status: "APPROVED",
      identifier: merchant.businessEmail,
      dateLabel: `Verified ${formatDate(merchant.createdAt)}`,
      notes: "Business contact email verified via OTP during merchant registration.",
    },
    {
      title: "PAN Card Verification (Mandatory)",
      category: "Tax & Identity",
      icon: Building,
      mandatory: true,
      status: panDoc
        ? mapDocStatus(panDoc.status, merchant.status)
        : merchant.pan
        ? isMerchantApproved
          ? "APPROVED"
          : "SUBMITTED"
        : "NOT_STARTED",
      identifier: merchant.pan || "PAN Not Provided",
      dateLabel: panDoc
        ? `Uploaded ${formatDate(panDoc.createdAt)}`
        : formatDate(merchant.createdAt),
      notes: panDoc
        ? `Document attached (${(panDoc.size / 1024).toFixed(0)} KB).${
            panDoc.reviewNote ? ` Note: ${panDoc.reviewNote}` : ""
          }`
        : "Mandatory PAN document for statutory business identity.",
    },
    {
      title: "Udyam / MSME Registration Certificate (Mandatory)",
      category: "MSME Optical Practice",
      icon: ShieldCheck,
      mandatory: true,
      status: udyamDoc
        ? mapDocStatus(udyamDoc.status, merchant.status)
        : isMerchantApproved
        ? "APPROVED"
        : "NOT_STARTED",
      identifier: udyamDoc ? "Udyam Certificate Attached" : "Not Uploaded",
      dateLabel: udyamDoc
        ? `Uploaded ${formatDate(udyamDoc.createdAt)}`
        : "Pending Upload",
      notes: udyamDoc
        ? `Certificate on file (${(udyamDoc.size / 1024).toFixed(0)} KB).${
            udyamDoc.reviewNote ? ` Note: ${udyamDoc.reviewNote}` : ""
          }`
        : "Mandatory Government of India Udyam / MSME certificate.",
    },
    {
      title: "GST Registration Certificate (Optional)",
      category: "Tax Compliance • Optional",
      icon: FileCheck,
      mandatory: false,
      status:
        gstDoc || merchant.gstin
          ? mapDocStatus(gstDoc?.status || (isMerchantApproved ? "approved" : "submitted"), merchant.status)
          : "SKIPPED (OPTIONAL)",
      identifier: merchant.gstin || (gstDoc ? "GST Certificate Attached" : "Not Provided (Optional)"),
      dateLabel: gstDoc ? `Uploaded ${formatDate(gstDoc.createdAt)}` : "Optional",
      notes:
        merchant.gstin || gstDoc
          ? "GSTIN / GST Certificate registered for B2B GST invoicing."
          : "Optional — Not required unless claiming GST input tax credit.",
    },
    {
      title: "Shop & Establishment License / Gumasta (Optional)",
      category: "Municipal License • Optional",
      icon: Store,
      mandatory: false,
      status: shopDoc
        ? mapDocStatus(shopDoc.status, merchant.status)
        : "SKIPPED (OPTIONAL)",
      identifier: shopDoc ? "Shop License Attached" : "Not Provided (Optional)",
      dateLabel: shopDoc ? `Uploaded ${formatDate(shopDoc.createdAt)}` : "Optional",
      notes: shopDoc
        ? `Municipal license on file (${(shopDoc.size / 1024).toFixed(0)} KB).`
        : "Optional — Not required when PAN + Udyam/MSME are submitted.",
    },
  ];

  const mandatoryItems = checkpoints.filter((c) => c.mandatory);
  const completedMandatory = mandatoryItems.filter(
    (c) => c.status === "APPROVED" || c.status === "SUBMITTED"
  ).length;
  const approvedMandatory = mandatoryItems.filter((c) => c.status === "APPROVED").length;
  const percentage = Math.round(
    ((isMerchantApproved ? mandatoryItems.length : approvedMandatory) / mandatoryItems.length) * 100
  );

  return (
    <div className="space-y-8 max-w-5xl font-sans pb-16">
      <PageHeader
        eyebrow="KYC & REGULATORY STATUS"
        title="Merchant"
        titleAccent="Verification"
        subtitle="Real-time status of your mandatory PAN & Udyam/MSME KYC records and optional registrations."
      />

      {/* Progress Ring Hero Banner */}
      <Card className="p-6 sm:p-8 bg-[#002050] text-white border-none shadow-lg relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21]">
              {merchant.merchantCode || merchant.applicationId}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {isMerchantApproved
                ? "Verified EYEOPSY Wholesale Partner"
                : `Application Status: ${merchant.status.toUpperCase().replace("_", " ")}`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md">
              {isMerchantApproved
                ? "Mandatory PAN and Udyam/MSME KYC checks are cleared. Your practice has active wholesale ordering access."
                : `${completedMandatory}/${mandatoryItems.length} mandatory checks submitted. ${merchant.reviewNote || "Under compliance review."}`}
            </p>
          </div>

          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  className="text-white/10"
                  strokeWidth="10"
                  stroke="currentColor"
                  fill="transparent"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  className="text-[#F26A21]"
                  strokeWidth="10"
                  strokeDasharray={314.159}
                  strokeDashoffset={314.159 * (1 - percentage / 100)}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-white">{percentage}%</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  {isMerchantApproved ? mandatoryItems.length : approvedMandatory}/{mandatoryItems.length} CORE
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-[#F26A21]/20 rounded-full blur-3xl pointer-events-none" />
      </Card>

      {/* Real Checkpoints */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#002050] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#F26A21]" />
            KYC &amp; Compliance Records ({documents.length} Uploaded Document{documents.length === 1 ? "" : "s"})
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {checkpoints.map((item, idx) => {
            const Icon = item.icon;
            const isApproved = item.status === "APPROVED";
            return (
              <Card
                key={idx}
                className="p-5 sm:p-6 bg-white border border-[#E4E8EF] shadow-sm hover:border-[#F26A21]/40 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        isApproved
                          ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#1E8E5A]"
                          : "bg-[#F5F8FC] border-[#E4E8EF] text-[#002050]"
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h4 className="font-extrabold text-[#002050] text-sm">{item.title}</h4>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A90] bg-[#F5F8FC] border border-[#E4E8EF] px-2 py-0.5 rounded-md">
                          {item.category}
                        </span>
                      </div>

                      <div className="text-xs text-[#44546C] font-semibold flex items-center gap-2">
                        <span>Ref / ID:</span>
                        <span className="font-mono text-[#002050] font-bold">{item.identifier}</span>
                      </div>

                      <p className="text-xs text-[#6B7A90] pt-1">{item.notes}</p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 border-t sm:border-t-0 border-[#E4E8EF] pt-3 sm:pt-0">
                    <StatusChip status={item.status} size="sm" />
                    <span className="text-[11px] text-[#6B7A90] font-medium flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#F26A21]" />
                      <span>{item.dateLabel}</span>
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
