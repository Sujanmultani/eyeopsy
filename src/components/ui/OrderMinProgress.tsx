"use client";

import React from "react";
import { CheckCircle2, Package } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { ORDER_QUANTITY_RULES } from "@/lib/constants";

interface OrderMinProgressProps {
  currentQty: number;
  isFirstOrder: boolean;
  isTrialEligible?: boolean;
}

export function OrderMinProgress({
  currentQty,
  isFirstOrder,
  isTrialEligible = false,
}: OrderMinProgressProps) {
  const shouldReduceMotion = useReducedMotion();
  const requiredMin = isFirstOrder
    ? ORDER_QUANTITY_RULES.FIRST_ORDER_MIN_QTY
    : ORDER_QUANTITY_RULES.REPEAT_ORDER_MIN_QTY;

  const meetsMinCriteria = currentQty >= requiredMin || isTrialEligible;
  const progressPercent = Math.min(100, Math.round((currentQty / requiredMin) * 100));

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border shadow-soft space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
              meetsMinCriteria
                ? "bg-[#ECFDF5] text-status-success border-[#A7F3D0]"
                : "bg-orange/10 text-orange border-orange/30"
            }`}
          >
            {meetsMinCriteria ? (
              <motion.div
                initial={shouldReduceMotion ? { scale: 1 } : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
              >
                <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
              </motion.div>
            ) : (
              <Package className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="text-[10px] font-bold text-eyebrow uppercase tracking-wider">
              {isFirstOrder ? "First Order Requirement" : "Repeat Order Requirement"}
            </div>
            <div className="text-base font-extrabold text-navy">
              {isFirstOrder
                ? `First order: minimum ${ORDER_QUANTITY_RULES.FIRST_ORDER_MIN_QTY} units`
                : `Repeat order: minimum ${ORDER_QUANTITY_RULES.REPEAT_ORDER_MIN_QTY} units`}
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full border ${
              meetsMinCriteria
                ? "bg-[#ECFDF5] text-status-success border-[#A7F3D0]"
                : "bg-orange/10 text-orange border-orange/30"
            }`}
          >
            {meetsMinCriteria
              ? isTrialEligible
                ? "Trial Pack Exemption Active"
                : "MOQ Requirement Satisfied"
              : `${requiredMin - currentQty} units needed to order`}
          </span>
        </div>
      </div>

      {/* Animated Progress Bar */}
      <div className="space-y-1.5">
        <div className="h-3 w-full bg-surface-soft rounded-full overflow-hidden border border-border">
          <motion.div
            initial={shouldReduceMotion ? { width: `${progressPercent}%` } : { width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className={`h-full rounded-full transition-colors duration-300 ${
              meetsMinCriteria ? "bg-status-success" : "bg-orange"
            }`}
          />
        </div>
        <div className="flex justify-between items-center text-[11px] text-text-muted font-medium">
          <span>Current: {currentQty} units</span>
          <span>Required: {requiredMin} units</span>
        </div>
      </div>
    </div>
  );
}
