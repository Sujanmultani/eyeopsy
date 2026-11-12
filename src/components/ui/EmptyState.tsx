import React from "react";
import { LucideIcon, PackageOpen } from "lucide-react";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon = PackageOpen,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-white rounded-2xl border border-[#E4E8EF] shadow-soft ${className}`}
    >
      <div className="w-16 h-16 rounded-full border border-[#E4E4E8] bg-[#F5F8FC] flex items-center justify-center text-[#002050] mb-4">
        <Icon className="w-8 h-8 stroke-[1.6]" />
      </div>

      <h3 className="text-lg sm:text-xl font-bold text-[#002050] tracking-tight">
        {title}
      </h3>

      <p className="mt-2 text-sm text-[#44546C] max-w-md leading-relaxed">
        {description}
      </p>

      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
