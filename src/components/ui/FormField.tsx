import React from "react";

export interface FormFieldProps {
  label: string;
  required?: boolean;
  helperText?: string;
  hint?: string;
  error?: string;
  id?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  required = false,
  helperText,
  hint,
  error,
  id,
  children,
  className = "",
}: FormFieldProps) {
  const displayHelper = helperText || hint;
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="block text-xs sm:text-sm font-bold text-[#002050] tracking-wide"
        >
          {label}
          {required && <span className="text-[#D64545] ml-1">*</span>}
        </label>
      </div>

      {children}

      {error ? (
        <p className="text-xs font-semibold text-[#D64545] flex items-center gap-1 mt-1">
          {error}
        </p>
      ) : displayHelper ? (
        <p className="text-xs text-[#6B7A90] mt-1">{displayHelper}</p>
      ) : null}
    </div>
  );
}
