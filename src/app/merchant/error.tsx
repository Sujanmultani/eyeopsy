"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw, LayoutGrid } from "lucide-react";

export default function MerchantError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MERCHANT_PORTAL_ERROR]", error);
  }, [error]);

  return (
    <div className="min-h-[50vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-2xl border border-border shadow-soft p-8 text-center space-y-6">
        <div className="w-14 h-14 rounded-full bg-status-danger/10 text-status-danger border border-status-danger/30 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7 stroke-[2]" />
        </div>
        <div>
          <h2 className="text-xl font-black text-navy tracking-tight">
            Portal Error
          </h2>
          <p className="text-sm text-text-body mt-2 leading-relaxed">
            Failed to load merchant data. Please try again or return to your portal dashboard.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-orange hover:bg-orange-hover text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-cta active:scale-[0.98]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
          <Link
            href="/merchant"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-border text-navy hover:bg-surface-soft font-bold text-xs uppercase tracking-wider transition-colors active:scale-[0.98]"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
