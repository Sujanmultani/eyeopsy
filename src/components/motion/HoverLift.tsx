"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface HoverLiftProps {
  children: React.ReactNode;
  className?: string;
  enableTilt3D?: boolean;
}

export function HoverLift({
  children,
  className = "",
  enableTilt3D = false,
}: HoverLiftProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      whileHover={{
        y: -3,
        rotateX: enableTilt3D ? 4 : 0,
        rotateY: enableTilt3D ? -4 : 0,
        transition: { duration: 0.25, ease: "easeOut" },
      }}
      style={enableTilt3D ? { transformStyle: "preserve-3d", perspective: 1000 } : undefined}
      className={`transition-shadow duration-300 hover:shadow-[0_16px_36px_rgba(0,32,80,0.12)] ${className}`}
    >
      {children}
    </motion.div>
  );
}
