"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

export type ToastType = "success" | "warning" | "danger" | "info";

export interface ToastProps {
  type?: ToastType;
  title?: string;
  message: string;
  onClose?: () => void;
  className?: string;
}

export function Toast({
  type = "info",
  title,
  message,
  onClose,
  className = "",
}: ToastProps) {
  const shouldReduceMotion = useReducedMotion();

  const configs = {
    success: {
      bg: "bg-[#ECFDF5] border-[#A7F3D0] text-status-success",
      icon: CheckCircle2,
    },
    warning: {
      bg: "bg-[#FFFBEB] border-[#FDE68A] text-status-warning",
      icon: AlertTriangle,
    },
    danger: {
      bg: "bg-[#FEF2F2] border-[#FECACA] text-status-danger",
      icon: AlertCircle,
    },
    info: {
      bg: "bg-[#EFF6FF] border-[#BFDBFE] text-status-info",
      icon: Info,
    },
  };

  const { bg, icon: Icon } = configs[type];

  return (
    <motion.div
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 28 }}
      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 28 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={`flex items-start gap-3 p-4 rounded-xl border ${bg} shadow-md ${className}`}
      role="alert"
    >
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="flex-1 text-sm">
        {title && <div className="font-bold mb-0.5 text-navy">{title}</div>}
        <div className="font-medium text-text-body">{message}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-text-muted hover:text-navy p-1 transition-colors focus:ring-2 focus:ring-orange rounded"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </motion.div>
  );
}
