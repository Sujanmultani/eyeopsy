"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  LogOut,
  Mail,
  FileText,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

interface StatusData {
  applicationId: string;
  businessName: string;
  status: string;
  reviewNote?: string;
  email: string;
}

export default function ApplicationStatusPage() {
  const router = useRouter();
  const [data, setData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStatus() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const session = await res.json();
        if (!session.authenticated) {
          router.push("/login");
          return;
        }

        if (session.user.merchant?.status === "approved") {
          router.push("/merchant");
          return;
        }

        setData({
          applicationId: session.user.merchant?.applicationId || "N/A",
          businessName: session.user.merchant?.businessName || session.user.email,
          status: session.user.merchant?.status || "submitted",
          email: session.user.email,
        });
      } catch {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    }
    loadStatus();
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F8FC]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#F26A21]" />
          <span className="text-sm font-semibold text-[#002050]">Loading verification status...</span>
        </div>
      </div>
    );
  }

  const currentStatus = data?.status || "submitted";

  // Timeline steps
  const steps = [
    {
      id: "submitted",
      title: "1. Submitted",
      desc: "Registration details & KYC documents uploaded",
      isComplete: true,
      isActive: currentStatus === "submitted",
    },
    {
      id: "under_review",
      title: "2. Under Review",
      desc: "Legal & compliance verification in progress (24-48 hrs)",
      isComplete: currentStatus === "approved",
      isActive: currentStatus === "under_review" || currentStatus === "needs_info",
    },
    {
      id: "approved",
      title: "3. Approved",
      desc: "Merchant Portal access & wholesale pricing unlocked",
      isComplete: currentStatus === "approved",
      isActive: false,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC] font-sans">
      {/* Top Bar */}
      <header className="h-16 bg-white border-b border-[#E4E8EF] flex items-center justify-between px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl font-black tracking-tight text-[#002050]">
            EYEOPSY<span className="text-[#F26A21]">.</span>
          </span>
          <span className="text-[11px] font-bold text-[#2C4868] uppercase tracking-wider ml-2 px-2.5 py-0.5 rounded-full bg-[#F5F8FC] border border-[#E4E8EF]">
            Application Status
          </span>
        </Link>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#44546C] hover:text-[#D64545] rounded-full border border-[#E4E8EF] hover:bg-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="max-w-2xl w-full bg-white rounded-2xl shadow-[0_8px_24px_rgba(0,32,80,0.06)] border border-[#E4E8EF] p-6 sm:p-10 space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <span className="text-[11px] font-bold tracking-[0.2em] text-[#2C4868] uppercase block">
              MERCHANT ONBOARDING
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#002050] tracking-tight">
              Application <span className="text-[#F26A21]">Status</span>
            </h1>
            <p className="text-sm text-[#6B7A90] max-w-md mx-auto">
              Track your optical partner verification. Once approved, you gain full access to wholesale B2B pricing and bulk ordering.
            </p>
          </div>

          {/* Status Timeline */}
          <div className="py-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative">
              {steps.map((step, idx) => {
                const isCurrent = step.isActive;
                const isDone = step.isComplete;

                return (
                  <div
                    key={step.id}
                    className={`relative p-4 rounded-xl border transition-all ${
                      isCurrent
                        ? "bg-[#FFF9F5] border-[#F26A21] shadow-sm ring-1 ring-[#F26A21]"
                        : isDone
                        ? "bg-[#F5F8FC] border-[#E4E8EF]"
                        : "bg-white border-[#E4E8EF] opacity-60"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          isDone
                            ? "bg-[#1E8E5A] text-white"
                            : isCurrent
                            ? "bg-[#F26A21] text-white animate-pulse"
                            : "bg-[#E4E8EF] text-[#6B7A90]"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <span>{idx + 1}</span>
                        )}
                      </div>
                      <span className={`text-xs font-bold ${isCurrent ? "text-[#002050]" : "text-[#44546C]"}`}>
                        {step.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7A90] leading-snug">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Special States */}
          {currentStatus === "needs_info" && (
            <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] space-y-1">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[11px] text-[#D98A00]">
                <AlertTriangle className="w-4 h-4 text-[#D98A00]" />
                Action Required / Clarification Needed
              </div>
              <p className="leading-relaxed">
                {data?.reviewNote || "Our review team has requested additional clarification regarding your trade license or GST certificate."}
              </p>
            </div>
          )}

          {currentStatus === "rejected" && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] space-y-1">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[11px] text-[#D64545]">
                <XCircle className="w-4 h-4 text-[#D64545]" />
                Application Declined
              </div>
              <p className="leading-relaxed">
                {data?.reviewNote || "Your application could not be verified with the provided documents. Please contact compliance support for re-evaluation."}
              </p>
            </div>
          )}

          {/* Details Card */}
          <div className="bg-[#F5F8FC] rounded-xl p-5 border border-[#E4E8EF] space-y-3 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-[#E4E8EF]">
              <span className="text-[#6B7A90] font-semibold uppercase tracking-wider text-[11px]">Business Name</span>
              <span className="text-[#002050] font-bold">{data?.businessName}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[#E4E8EF]">
              <span className="text-[#6B7A90] font-semibold uppercase tracking-wider text-[11px]">Application ID</span>
              <span className="text-[#002050] font-mono font-bold">{data?.applicationId}</span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-[#6B7A90] font-semibold uppercase tracking-wider text-[11px]">Registered Email</span>
              <span className="text-[#002050] font-medium">{data?.email}</span>
            </div>
          </div>

          {/* Footer Assistance */}
          <div className="border-t border-[#E4E8EF] pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B7A90]">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#2C4868]" />
                <span>Need expedited review? Email <strong>eyeopsysupport@gmail.com</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#2C4868]" />
                <span>Verification turnaround: <strong>24 to 48 business hours</strong></span>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Refresh Status
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
