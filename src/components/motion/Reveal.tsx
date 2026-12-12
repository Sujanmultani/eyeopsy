"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  yOffset = 18,
}: RevealProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.68, ease: LUXURY_EASE, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MaskedRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Editorial masked baseline reveal: text glides up from behind its clip edge
 * with calm deceleration (no bounce, no blur).
 */
export function MaskedReveal({
  children,
  className = "",
  delay = 0,
}: MaskedRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`overflow-hidden pb-1 -mb-1 ${className}`}>
      <motion.div
        initial={{ y: "102%", opacity: 0 }}
        whileInView={{ y: "0%", opacity: 1 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.78, ease: LUXURY_EASE, delay }}
      >
        {children}
      </motion.div>
    </div>
  );
}
