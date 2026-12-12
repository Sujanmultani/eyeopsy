"use client";

import React, { useSyncExternalStore } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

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
  const isTouch = useSyncExternalStore(
    subscribeTouch,
    getTouchSnapshot,
    getServerTouchSnapshot
  );

  // Use motion values + spring instead of React state to prevent re-renders on hover/scroll.
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 24, mass: 0.8 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 24, mass: 0.8 });

  const { scrollY } = useScroll();
  // Translate only (no dynamic full-bleed image scale) so GPU avoids mipmap resampling while scrolling.
  const scrollYShift = useTransform(scrollY, [0, 600], [0, 22]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || isTouch) return;
    const { clientX, clientY, currentTarget } = e;
    const { width, height, left, top } = currentTarget.getBoundingClientRect();
    if (!width || !height) return;
    pointerX.set(((clientX - left) / width - 0.5) * 14);
    pointerY.set(((clientY - top) / height - 0.5) * 14);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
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
                y: scrollYShift,
              }
        }
        className="w-full h-full relative transform-gpu"
      >
        <motion.div
          style={
            !shouldReduceMotion && !isTouch
              ? {
                  x: smoothX,
                  y: smoothY,
                }
              : undefined
          }
          className="w-full h-full relative scale-[1.03] transform-gpu"
        >
          <Image
            src="/images/lenzglow-hero-bg.jpg"
            alt="LENZ GLOW Spectacle Lens Cleaner Studio Photoshoot"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[78%_center] sm:object-[72%_center] md:object-[65%_center] lg:object-center select-none pointer-events-none"
          />
        </motion.div>
      </motion.div>
      {/* Subtle mobile readability overlay */}
      <div className="absolute inset-0 bg-[#eef5fc]/85 sm:bg-[#eef5fc]/65 lg:hidden pointer-events-none" />
    </div>
  );
}
