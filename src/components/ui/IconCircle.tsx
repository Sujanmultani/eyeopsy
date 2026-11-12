import React from "react";
import { LucideIcon } from "lucide-react";

export interface IconCircleProps {
  icon: LucideIcon;
  label: string;
  sublabel?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function IconCircle({
  icon: Icon,
  label,
  sublabel,
  size = "md",
  className = "",
}: IconCircleProps) {
  const sizeStyles = {
    sm: {
      circle: "w-10 h-10",
      icon: "w-4.5 h-4.5",
      text: "text-[11px]",
    },
    md: {
      circle: "w-12 h-12 sm:w-14 sm:h-14",
      icon: "w-5 h-5 sm:w-6 sm:h-6",
      text: "text-xs sm:text-[13px]",
    },
    lg: {
      circle: "w-16 h-16 sm:w-20 sm:h-20",
      icon: "w-7 h-7 sm:w-9 sm:h-9",
      text: "text-sm sm:text-base",
    },
  };

  return (
    <div
      className={`flex flex-col items-center text-center group cursor-default ${className}`}
    >
      <div
        className={`${sizeStyles[size].circle} rounded-full border border-[#E4E4E8] bg-white shadow-soft flex items-center justify-center text-[#002050] group-hover:border-[#F26A21] group-hover:text-[#F26A21] transition-all duration-300 mb-2.5`}
      >
        <Icon className={`${sizeStyles[size].icon} stroke-[1.6]`} />
      </div>
      <span
        className={`${sizeStyles[size].text} font-bold text-[#002050] leading-tight`}
      >
        {label}
        {sublabel && (
          <>
            <br />
            <span className="font-semibold text-[#44546C]">{sublabel}</span>
          </>
        )}
      </span>
    </div>
  );
}
