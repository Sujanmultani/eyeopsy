"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  LogOut,
  Mail,
  FileText,
  Loader2,
} from "lucide-react";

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
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2A5B]" />
      </div>
    );
  }

  const statusConfig = {
    submitted: {
      label: "Application Received",
      desc: "Your registration documents have been uploaded and queued for review.",
      color: "text-amber-700 bg-amber-50 border-amber-200",
      icon: Clock,
    },
    under_review: {
      label: "Under Verification",
      desc: "Our compliance team is currently verifying your business licenses and GST details.",
      color: "text-blue-700 bg-blue-50 border-blue-200",
      icon: Clock,
    },
    needs_info: {
      label: "Action Required / More Info Needed",
      desc: "Our review team has requested additional clarification or updated documents.",
      color: "text-orange-700 bg-orange-50 border-orange-200",
      icon: AlertTriangle,
    },
    rejected: {
      label: "Application Declined",
      desc: "Unfortunately, your application does not meet our merchant onboarding criteria at this time.",
      color: "text-red-700 bg-red-50 border-red-200",
      icon: XCircle,
    },
  }[data?.status || "submitted"] || {
    label: "Under Review",
    desc: "Your application is being processed.",
    color: "text-slate-700 bg-slate-50 border-slate-200",
    icon: Clock,
  };

  const StatusIcon = statusConfig.icon;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-1.5">
          <span className="text-xl font-bold tracking-tight text-[#0B2A5B]">
            eyeopsy<span className="text-[#F26A21]">.</span>
          </span>
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider ml-2 px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
            Application Status
          </span>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Main card */}
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="max-w-lg w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border ${statusConfig.color}`}>
              <StatusIcon className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-[#0B2A5B]">
              {statusConfig.label}
            </h1>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {statusConfig.desc}
            </p>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
              <span className="text-slate-400 font-semibold uppercase">Business Name</span>
              <span className="text-slate-900 font-bold">{data?.businessName}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
              <span className="text-slate-400 font-semibold uppercase">Application ID</span>
              <span className="text-slate-900 font-mono font-bold">{data?.applicationId}</span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-400 font-semibold uppercase">Registered Email</span>
              <span className="text-slate-900">{data?.email}</span>
            </div>
          </div>

          {data?.reviewNote && (
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-900 space-y-1">
              <span className="font-bold block uppercase tracking-wider text-[10px] text-orange-700">
                Reviewer Comments / Action Required:
              </span>
              <p className="leading-relaxed">{data.reviewNote}</p>
            </div>
          )}

          <div className="border-t border-slate-100 pt-5 space-y-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>Questions? Contact compliance: <strong>eye.opsycare@gmail.com</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-400" />
              <span>Average review turnaround: <strong>24 to 48 business hours</strong></span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
