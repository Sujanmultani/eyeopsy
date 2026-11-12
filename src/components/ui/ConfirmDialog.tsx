"use client";

import React, { useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";
import { Button } from "./Button";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "destructive";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isLoading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-navy/50 backdrop-blur-xs">
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="w-full max-w-md bg-surface rounded-2xl border border-border shadow-2xl p-6 sm:p-7 space-y-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {variant === "destructive" && (
                  <div className="w-9 h-9 rounded-full bg-status-danger/10 text-status-danger flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
                  </div>
                )}
                <h3 className="text-lg font-bold text-navy tracking-tight">
                  {title}
                </h3>
              </div>

              <button
                type="button"
                onClick={onCancel}
                disabled={isLoading}
                aria-label="Close dialog"
                className="text-text-muted hover:text-navy p-1.5 rounded-lg transition-colors focus:ring-2 focus:ring-orange"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-text-body leading-relaxed">{message}</p>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={onCancel}
                disabled={isLoading}
              >
                {cancelLabel}
              </Button>

              <Button
                type="button"
                variant={variant === "destructive" ? "destructive" : "primary"}
                size="md"
                onClick={onConfirm}
                isLoading={isLoading}
              >
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
