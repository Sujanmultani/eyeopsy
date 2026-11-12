"use client";

import React from "react";
import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { CountUp } from "@/components/motion/CountUp";

export interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  subtext?: string;
  href?: string;
  trend?: {
    value?: string;
    label?: string;
    isPositive?: boolean;
    positive?: boolean;
  };
  className?: string;
}

export function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  href,
  trend,
  className = "",
}: StatCardProps) {
  const trendText = trend ? trend.label || trend.value || "" : "";
  const isPos = trend ? (trend.isPositive ?? trend.positive ?? true) : true;

  const isNumber = typeof value === "number";
  const numValue = isNumber ? value : Number(String(value).replace(/[^0-9.-]/g, ""));
  const canCountUp = isNumber || (!isNaN(numValue) && String(value).trim().length > 0 && !isNaN(Number(value)));

  const content = (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 transition-all duration-200 hover:shadow-md hover:border-[#F26A21]/30 flex items-start gap-4 ${
        href ? "cursor-pointer group" : ""
      } ${className}`}
    >
      <div className="w-12 h-12 rounded-full border border-slate-100 bg-slate-50 flex items-center justify-center text-[#002050] group-hover:bg-[#F26A21]/10 group-hover:text-[#F26A21] transition-colors flex-shrink-0">
        <Icon className="w-6 h-6 stroke-[1.75]" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
          {label}
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight group-hover:text-[#F26A21] transition-colors">
            {canCountUp ? <CountUp value={numValue} /> : value}
          </span>
          {trend && trendText && (
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                isPos
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {trendText}
            </span>
          )}
        </div>
        {subtext && (
          <p className="mt-1 text-xs text-slate-500 truncate">{subtext}</p>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}
