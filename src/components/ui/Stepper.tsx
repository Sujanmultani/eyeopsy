"use client";

import React from "react";
import { Check } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

export interface StepItem {
  id: number;
  title: string;
  subtitle?: string;
}

export interface StepperProps {
  steps: StepItem[];
  currentStep: number;
  className?: string;
}

export function Stepper({ steps, currentStep, className = "" }: StepperProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className={`w-full py-4 ${className}`}>
      <div className="flex items-center justify-between relative">
        {/* Connecting line behind icons */}
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-border z-0" />
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-orange transition-all duration-300 z-0"
          style={{
            width: `${Math.min(
              100,
              ((currentStep - 1) / Math.max(1, steps.length - 1)) * 100
            )}%`,
          }}
        />

        {steps.map((step, idx) => {
          const isCompleted = step.id < currentStep;
          const isCurrent = step.id === currentStep;

          return (
            <motion.div
              key={step.id}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.3 }}
              className="relative z-10 flex flex-col items-center group"
            >
              <div
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 border-2 ${
                  isCompleted
                    ? "bg-status-success border-status-success text-white shadow-sm"
                    : isCurrent
                    ? "bg-orange border-orange text-white shadow-cta scale-105"
                    : "bg-surface border-border text-text-muted"
                }`}
              >
                {isCompleted ? (
                  <Check className="w-5 h-5 stroke-[2.5]" />
                ) : (
                  <span>{step.id}</span>
                )}
              </div>

              <span
                className={`mt-2 text-xs sm:text-[13px] font-bold text-center hidden md:block max-w-[120px] truncate ${
                  isCurrent
                    ? "text-orange"
                    : isCompleted
                    ? "text-navy"
                    : "text-text-muted"
                }`}
              >
                {step.title}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
