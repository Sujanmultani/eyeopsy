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

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface InteractiveStage3DProps {
  src: string;
  alt: string;
  caption?: string;
  badge?: string;
  priority?: boolean;
  aspectClass?: string;
}

/**
 * Machined double-bezel 3D optical photography stage with smooth aperture
 * entrance, heavy-damped pointer depth, and glass rim elevation.
 */
export function InteractiveStage3D({
  src,
  alt,
  caption,
  badge,
  priority = false,
  aspectClass = "aspect-[16/10] sm:aspect-[4/3] lg:aspect-[4/5]",
}: InteractiveStage3DProps) {
  const shouldReduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const sx = useSpring(px, { stiffness: 140, damping: 28, mass: 1 });
  const sy = useSpring(py, { stiffness: 140, damping: 28, mass: 1 });

  const rotateX = useTransform(sy, [0, 1], [4, -4]);
  const rotateY = useTransform(sx, [0, 1], [-4, 4]);
  const imgX = useTransform(sx, [0, 1], [6, -6]);
  const imgY = useTransform(sy, [0, 1], [6, -6]);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    px.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    py.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
  };

  const handleLeave = () => {
    setHovered(false);
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div style={{ perspective: 1500 }} className="w-full">
      <motion.div
        ref={stageRef}
        onPointerMove={handleMove}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={handleLeave}
        initial={shouldReduceMotion ? undefined : { opacity: 0, y: 12 }}
        whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        style={
          shouldReduceMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        whileHover={shouldReduceMotion ? undefined : { scale: 1.008 }}
        transition={{ duration: 0.5, ease: LUXURY_EASE }}
        className={`relative ${aspectClass} w-full p-1.5 sm:p-2 rounded-2xl sm:rounded-[2rem] bg-[#002050]/[0.06] ring-1 ring-[#002050]/10 precision-surface select-none`}
      >
        {/* Inner Machined Optical Frame */}
        <div
          style={shouldReduceMotion ? undefined : { transform: "translateZ(6px)" }}
          className="relative w-full h-full rounded-[calc(1rem-0.375rem)] sm:rounded-[calc(2rem-0.5rem)] overflow-hidden bg-[#001738]"
        >
          <motion.div
            style={
              shouldReduceMotion
                ? undefined
                : { x: imgX, y: imgY, scale: hovered ? 1.045 : 1.02 }
            }
            transition={{ duration: 0.4, ease: LUXURY_EASE }}
            className="relative w-full h-full transform-gpu"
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

          {/* Subtle optical top glass edge highlight */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[calc(2rem-0.5rem)] ring-1 ring-inset ring-white/20 pointer-events-none"
          />

          {/* Scrim under caption */}
          {(badge || caption) && (
            <div className="absolute inset-x-0 bottom-0 h-28 bg-[#001738]/75 pointer-events-none" />
          )}
        </div>

        {/* Elevated Caption Plane */}
        {(badge || caption) && (
          <div
            style={shouldReduceMotion ? undefined : { transform: "translateZ(26px)" }}
            className="absolute inset-x-7 bottom-7 flex items-end justify-between gap-3 pointer-events-none"
          >
            <div className="text-white">
              {badge && (
                <span className="inline-block px-3 py-1 rounded-full bg-[#F26A21] text-white text-xs font-bold mb-1.5">
                  {badge}
                </span>
              )}
              {caption && (
                <p className="text-sm font-semibold text-white/95 leading-snug max-w-xs">
                  {caption}
                </p>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
