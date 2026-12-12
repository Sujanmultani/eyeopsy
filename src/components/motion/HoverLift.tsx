"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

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
        rotateX: enableTilt3D ? 4 : 0,
        rotateY: enableTilt3D ? -4 : 0,
        transition: { type: "spring", stiffness: 320, damping: 24 },
      }}
      whileTap={{ scale: 0.99 }}
      style={enableTilt3D ? { transformStyle: "preserve-3d", perspective: 1000 } : undefined}
      className={className}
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
  glare?: boolean;
}

/**
 * Interactive pointer-tracked 3D perspective card.
 * Respects prefers-reduced-motion and avoids resting shadows.
 */
export function Tilt3D({
  children,
  className = "",
  maxTilt = 7,
  scaleOnHover = 1.015,
  glare = true,
}: Tilt3DProps) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 24 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const glintX = useTransform(smoothX, [0, 1], [-40, 40]);
  const glintY = useTransform(smoothY, [0, 1], [-40, 40]);

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseEnter = () => setIsHovered(true);

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <div style={{ perspective: 1100 }} className="h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        whileHover={{ scale: scaleOnHover, y: -4 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className={`relative h-full will-change-transform ${className}`}
      >
        {children}

        {glare && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden"
            style={{
              opacity: isHovered ? 1 : 0,
              transition: "opacity 220ms ease-out",
            }}
          >
            <motion.div
              className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/[0.08]"
              style={{ x: glintX, y: glintY }}
            />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
