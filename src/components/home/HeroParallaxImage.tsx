"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

function subscribeTouch(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(pointer: coarse)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getTouchSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

function getServerTouchSnapshot() {
  return false;
}

export function HeroParallaxImage() {
  const shouldReduceMotion = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const isTouch = useSyncExternalStore(
    subscribeTouch,
    getTouchSnapshot,
    getServerTouchSnapshot
  );

  const { scrollY } = useScroll();
  const scrollScale = useTransform(scrollY, [0, 600], [1, 1.07]);
  const scrollYShift = useTransform(scrollY, [0, 600], [0, 28]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || isTouch) return;
    const { clientX, clientY, currentTarget } = e;
    const { width, height, left, top } = currentTarget.getBoundingClientRect();
    const xPct = (clientX - left) / width - 0.5;
    const yPct = (clientY - top) / height - 0.5;
    setOffset({
      x: Math.round(xPct * 18),
      y: Math.round(yPct * 18),
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="absolute inset-0 z-0 overflow-hidden"
    >
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : {
                scale: scrollScale,
                y: scrollYShift,
              }
        }
        className="w-full h-full relative will-change-transform"
      >
        <div
          style={{
            transform:
              !shouldReduceMotion && !isTouch
                ? `translate3d(${offset.x}px, ${offset.y}px, 0) scale(1.03)`
                : "none",
            transition: "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="w-full h-full relative"
        >
          <Image
            src="/images/lenzglow-hero-bg.jpg"
            alt="LENZ GLOW Spectacle Lens Cleaner Studio Photoshoot"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[78%_center] sm:object-[72%_center] md:object-[65%_center] lg:object-center select-none pointer-events-none"
          />
        </div>
      </motion.div>
      {/* Subtle mobile readability overlay */}
      <div className="absolute inset-0 bg-[#eef5fc]/85 sm:bg-[#eef5fc]/65 lg:hidden pointer-events-none" />
    </div>
  );
}
