"use client";

import {
  ShieldCheck,
  FileCheck,
  Building,
  CreditCard,
  UserCheck,
  Calendar,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";

export default function MerchantVerificationPage() {
  const totalSteps = 5;
  const verifiedSteps = 5;
  const percentage = Math.round((verifiedSteps / totalSteps) * 100);

  const verificationItems = [
    {
      title: "GSTIN Tax Registration",
      category: "Tax Compliance",
      icon: FileCheck,
      status: "APPROVED",
      identifier: "27AABCU9603R1ZM",
      verifiedOn: "12 Oct 2025",
      notes: "Verified against GSTN portal. Active Regular Taxpayer.",
    },
    {
      title: "Business PAN Card",
      category: "Corporate Identity",
      icon: Building,
      status: "APPROVED",
      identifier: "AABCU9603R",
      verifiedOn: "12 Oct 2025",
      notes: "Verified against NSDL database with matched legal trade name.",
    },
    {
      title: "Optical Establishment / Clinic License",
      category: "Regulatory Practice",
      icon: ShieldCheck,
      status: "APPROVED",
      identifier: "OPT-LIC-2024-8841",
      verifiedOn: "14 Oct 2025",
      notes: "Authorized optical lens & frame dispensing retail premises.",
    },
    {
      title: "Commercial Bank Account Verification",
      category: "Settlement & Refunds",
      icon: CreditCard,
      status: "APPROVED",
      identifier: "HDFC Bank •••• 9102",
      verifiedOn: "14 Oct 2025",
      notes: "Penny-drop verified for instant refund routing and automated debit reconciliation.",
    },
    {
      title: "Authorized Signatory Identification",
      category: "KYC Personnel",
      icon: UserCheck,
      status: "APPROVED",
      identifier: "Aadhaar e-KYC Completed",
      verifiedOn: "12 Oct 2025",
      notes: "Designated proprietor/director identity verified with biometric token.",
    },
  ];

  return (
    <div className="space-y-8 max-w-5xl font-sans pb-16">
      {/* Header */}
      <PageHeader
        eyebrow="KYC & REGULATORY STATUS"
        title="Merchant"
        titleAccent="Verification"
        subtitle="Track the compliance and regulatory approval status of your optical business credentials."
      />

      {/* Progress Ring Hero Banner */}
      <Card className="p-6 sm:p-8 bg-[#002050] text-white border-none shadow-lg relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F26A21]">
              REGULATORY CLEARANCE
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              100% Fully Verified Partner
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md">
              All 5 verification checkpoints have been approved by the Eyeopsy compliance committee. Your account has full wholesale purchasing privileges and unlimited monthly order volume.
            </p>
          </div>

          {/* Progress Ring */}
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
                  {verifiedSteps}/{totalSteps} DONE
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Ambient glow */}
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-[#F26A21]/20 rounded-full blur-3xl pointer-events-none" />
      </Card>

      {/* 5 Verification Cards */}
      <div className="space-y-4">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#002050]">
          Verification Checkpoints ({verifiedSteps}/{totalSteps})
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {verificationItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Card
                key={idx}
                className="p-5 sm:p-6 bg-white border border-[#E4E8EF] shadow-sm hover:border-[#F26A21]/40 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#1E8E5A] flex-shrink-0 mt-0.5">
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

                      <p className="text-xs text-[#6B7A90] pt-1">
                        {item.notes}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 border-t sm:border-t-0 border-[#E4E8EF] pt-3 sm:pt-0">
                    <StatusChip status={item.status} size="sm" />
                    <span className="text-[11px] text-[#6B7A90] font-medium flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#F26A21]" />
                      <span>Approved {item.verifiedOn}</span>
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
