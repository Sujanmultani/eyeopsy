"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";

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

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || isTouch) return;
    const { clientX, clientY, currentTarget } = e;
    const { width, height, left, top } = currentTarget.getBoundingClientRect();
    const xPct = (clientX - left) / width - 0.5;
    const yPct = (clientY - top) / height - 0.5;
    setOffset({
      x: Math.round(xPct * 16), // max 8px in each direction
      y: Math.round(yPct * 16),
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
      <div
        style={{
          transform: !shouldReduceMotion && !isTouch
            ? `translate3d(${offset.x}px, ${offset.y}px, 0)`
            : "none",
          transition: "transform 0.15s ease-out",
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
      {/* Subtle mobile readability gradient overlay - matches Hero layout 1:1 */}
      <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-transparent sm:via-white/60 md:via-white/40 lg:hidden pointer-events-none" />
    </div>
  );
}
