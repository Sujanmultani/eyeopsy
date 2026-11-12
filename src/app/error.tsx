"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw, Home } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[APP_ROUTE_ERROR]", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-2xl border border-border shadow-soft p-8 text-center space-y-6">
        <div className="w-14 h-14 rounded-full bg-status-danger/10 text-status-danger border border-status-danger/30 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7 stroke-[2]" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-navy tracking-tight">
            Unable to Load Page
          </h1>
          <p className="text-sm text-text-body mt-2 leading-relaxed">
            We encountered an unexpected error while loading this content. Please try again.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-navy hover:bg-navy-light text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border border-border text-navy hover:bg-surface-soft font-bold text-xs uppercase tracking-wider transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Go Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
