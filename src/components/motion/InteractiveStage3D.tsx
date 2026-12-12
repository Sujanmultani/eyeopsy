"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

interface InteractiveStage3DProps {
  src: string;
  alt: string;
  caption?: string;
  badge?: string;
  priority?: boolean;
  aspectClass?: string;
}

/**
 * Interactive 3D photography stage with pointer-driven perspective rotation
 * and an elevated Z-axis optical callout layer.
 */
export function InteractiveStage3D({
  src,
  alt,
  caption,
  badge,
  priority = false,
  aspectClass = "aspect-[4/5]",
}: InteractiveStage3DProps) {
  const shouldReduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const sx = useSpring(px, { stiffness: 210, damping: 24 });
  const sy = useSpring(py, { stiffness: 210, damping: 24 });

  const rotateX = useTransform(sy, [0, 1], [8, -8]);
  const rotateY = useTransform(sx, [0, 1], [-8, 8]);
  const imgX = useTransform(sx, [0, 1], [8, -8]);
  const imgY = useTransform(sy, [0, 1], [8, -8]);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    px.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    py.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
  };

  const handleLeave = () => {
    setActive(false);
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div style={{ perspective: 1300 }} className="w-full">
      <motion.div
        ref={stageRef}
        onMouseMove={handleMove}
        onMouseEnter={() => setActive(true)}
        onMouseLeave={handleLeave}
        style={
          shouldReduceMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        whileHover={shouldReduceMotion ? undefined : { scale: 1.015 }}
        transition={{ type: "spring", stiffness: 240, damping: 22 }}
        className={`relative ${aspectClass} w-full rounded-3xl bg-[#001738] overflow-visible select-none`}
      >
        {/* Back depth rim plate (Z-depth offset) */}
        <div
          aria-hidden="true"
          style={
            shouldReduceMotion
              ? undefined
              : { transform: "translateZ(-24px) translate(10px, 10px)" }
          }
          className="absolute inset-0 rounded-3xl bg-[#F26A21]/20 pointer-events-none"
        />

        {/* Primary Optical Media Surface */}
        <div
          style={shouldReduceMotion ? undefined : { transform: "translateZ(0px)" }}
          className="relative w-full h-full rounded-3xl overflow-hidden bg-[#E4E8EF]"
        >
          <motion.div
            style={
              shouldReduceMotion
                ? undefined
                : { x: imgX, y: imgY, scale: active ? 1.06 : 1.03 }
            }
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative w-full h-full"
          >
            <Image
              src={src}
              alt={alt}
              fill
              priority={priority}
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
          </motion.div>

          {/* Subtle dark scrim only under optional bottom caption */}
          {(badge || caption) && (
            <div className="absolute inset-x-0 bottom-0 h-28 bg-[#001738]/70 pointer-events-none" />
          )}
        </div>

        {/* Floating Z-Axis Callout Layer */}
        {(badge || caption) && (
          <div
            style={shouldReduceMotion ? undefined : { transform: "translateZ(34px)" }}
            className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 pointer-events-none"
          >
            <div className="text-white">
              {badge && (
                <span className="inline-block px-3 py-1 rounded-full bg-[#F26A21] text-white text-xs font-bold mb-1.5">
                  {badge}
                </span>
              )}
              {caption && (
                <p className="text-sm font-bold text-white leading-snug">{caption}</p>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
