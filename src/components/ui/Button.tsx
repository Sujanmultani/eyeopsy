"use client";

import React, { forwardRef } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "destructive" | "outline";
  size?: "sm" | "md" | "lg";
  withArrow?: boolean;
  showArrow?: boolean;
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "primary",
      size = "md",
      withArrow = false,
      showArrow = false,
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const hasArrow = withArrow || showArrow;
    const baseStyles =
      "inline-flex items-center justify-center font-bold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21] focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";

    const sizeStyles = {
      sm: "min-h-[38px] px-4 py-1.5 text-xs rounded-full gap-1.5",
      md: "min-h-[44px] px-6 py-2.5 text-sm rounded-full gap-2",
      lg: "min-h-[50px] px-8 py-3.5 text-base rounded-full gap-2.5",
    };

    const variantStyles = {
      primary:
        "bg-[#F26A21] text-white hover:bg-[#D9560F] shadow-cta hover:shadow-lg hover:-translate-y-0.5",
      secondary:
        "border-2 border-[#002050] text-[#002050] bg-transparent hover:bg-[#F5F8FC] hover:-translate-y-0.5",
      ghost:
        "text-[#002050] bg-transparent hover:bg-[#F5F8FC] hover:text-[#F26A21]",
      destructive:
        "bg-[#D64545] text-white hover:bg-[#B91C1C] shadow-sm hover:-translate-y-0.5",
      outline:
        "border border-[#E4E8EF] text-[#44546C] bg-white hover:bg-[#F5F8FC] hover:text-[#002050]",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />}
        <span>{children}</span>
        {hasArrow && !isLoading && (
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
