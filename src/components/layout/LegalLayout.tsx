import React from "react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { AlertCircle } from "lucide-react";

export const SHOW_CLIENT_REVIEW_BANNER = false;

export interface TocItem {
  id: string;
  title: string;
}

export interface LegalLayoutProps {
  title: string;
  lastUpdated: string;
  toc: TocItem[];
  children: React.ReactNode;
}

export function LegalLayout({
  title,
  lastUpdated,
  toc,
  children,
}: LegalLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PublicHeader />

      <main className="flex-1 py-16 sm:py-24">
        <div className="max-w-[760px] mx-auto px-4 sm:px-6">
          {/* Removable Notice Banner */}
          {SHOW_CLIENT_REVIEW_BANNER && (
            <div className="mb-8 p-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] text-[#D98A00] flex items-start gap-3 shadow-xs">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">
                <span className="font-bold uppercase tracking-wider block">
                  CLIENT TO REVIEW DRAFT NOTICE
                </span>
                <span className="text-slate-600">
                  This document serves as a standardized operational policy draft for
                  EYEOPSY. Please have your legal counsel review before commercial deployment.
                </span>
              </div>
            </div>
          )}

          {/* Double-Bezel Nested Card Container */}
          <div className="double-bezel shadow-xl">
            <div className="double-bezel-inner p-8 sm:p-12">
              {/* Header */}
              <div className="border-b border-[#E4E8EF] pb-6 mb-8">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F26A21] bg-[#F26A21]/10 px-3 py-1 rounded-full border border-[#F26A21]/20 inline-block mb-3">
                  LEGAL POLICIES &amp; COMPLIANCE
                </span>
                <h1 className="text-3xl sm:text-4xl font-black text-[#002050] tracking-tight mt-1">
                  {title}
                </h1>
                <p className="text-xs text-[#6B7A90] mt-2">
                  Last updated: {lastUpdated} • Version 1.2
                </p>
              </div>

              {/* Table of Contents */}
              {toc.length > 0 && (
                <div className="mb-10 p-5 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF]">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#002050] mb-3">
                    Table of Contents
                  </h2>
                  <ol className="space-y-1.5 text-xs sm:text-sm">
                    {toc.map((item, idx) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          className="text-[#44546C] hover:text-[#F26A21] transition-colors flex items-center gap-2"
                        >
                          <span className="font-mono text-slate-400">
                            {String(idx + 1).padStart(2, "0")}.
                          </span>
                          <span>{item.title}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Content */}
              <article className="prose prose-slate max-w-none text-[#44546C] text-sm sm:text-base leading-relaxed space-y-6">
                {children}
              </article>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
