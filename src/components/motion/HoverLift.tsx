"use client";

import React, { useRef } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
        y: -4,
        rotateX: enableTilt3D ? 2.5 : 0,
        rotateY: enableTilt3D ? -2.5 : 0,
        transition: { duration: 0.28, ease: LUXURY_EASE },
      }}
      whileTap={{ scale: 0.992 }}
      style={enableTilt3D ? { transformStyle: "preserve-3d", perspective: 1200 } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface PrecisionCardProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Calm architectural card lift with zero rotational wobble — suited for
 * editorial copy, specifications, and information containers.
 */
export function PrecisionCard({ children, className = "" }: PrecisionCardProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.28, ease: LUXURY_EASE }}
      className={`precision-surface ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface Tilt3DProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  scaleOnHover?: number;
  sheen?: boolean;
}

/**
 * Heavy-damped 3D showcase surface with subtle optical glass sheen.
 * Intended for hero product cards and featured showcase panels.
 */
export function Tilt3D({
  children,
  className = "",
  maxTilt = 3.2,
  scaleOnHover = 1.01,
  sheen = true,
}: Tilt3DProps) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  // Heavy optical damping for smooth architectural mass instead of bouncy wobble
  const smoothX = useSpring(mouseX, { stiffness: 150, damping: 28, mass: 0.9 });
  const smoothY = useSpring(mouseY, { stiffness: 150, damping: 28, mass: 0.9 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const handleMouseMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <div style={{ perspective: 1400 }} className="h-full">
      <motion.div
        ref={cardRef}
        onPointerMove={handleMouseMove}
        onPointerLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        whileHover={{ scale: scaleOnHover, y: -4 }}
        whileTap={{ scale: 0.99 }}
        transition={{ duration: 0.28, ease: LUXURY_EASE }}
        className={`group/tilt relative h-full precision-surface ${
          sheen ? "optical-sheen" : ""
        } ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
