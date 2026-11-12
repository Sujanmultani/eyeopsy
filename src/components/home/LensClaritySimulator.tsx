"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sparkles, ShieldCheck, ArrowRight, Eye, Droplets, Zap } from "lucide-react";

interface LensPreset {
  id: string;
  name: string;
  subtitle: string;
  coating: string;
  transmission: string;
  antistaticDuration: string;
  dosage: string;
}

const PRESETS: LensPreset[] = [
  {
    id: "ar-prescription",
    name: "Multi-Layer AR Prescription",
    subtitle: "High-Index 1.67 / 1.74 Ophthalmic Lenses",
    coating: "100% Safe (Non-Delaminating)",
    transmission: "99.8% Light Transmittance",
    antistaticDuration: "8+ Hours Dust Repulsion",
    dosage: "1 Spray Front & Back",
  },
  {
    id: "blue-cut",
    name: "Blue-Light Nanocoating",
    subtitle: "Screen & Monitor Anti-Glare Filters",
    coating: "Zero Yellowing / Violet Distortion",
    transmission: "99.4% Crisp Clarity",
    antistaticDuration: "6+ Hours Dust Repulsion",
    dosage: "1 Light Mist Evenly",
  },
  {
    id: "polarized",
    name: "Hydrophobic Polarized Sun",
    subtitle: "Outdoor Glare & UV400 Nanofilms",
    coating: "Preserves Polarizing Film Integrity",
    transmission: "High Contrast Optical Definition",
    antistaticDuration: "12+ Hours Oil Shield",
    dosage: "2 Sprays per Surface",
  },
];

export function LensClaritySimulator() {
  const [activePreset, setActivePreset] = useState<string>("ar-prescription");
  const [sliderPos, setSliderPos] = useState<number>(55); // percentage (0 to 100)
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const current = PRESETS.find((p) => p.id === activePreset) || PRESETS[0];

  const handleSliderMove = (clientX: number, rect: DOMRect) => {
    const rawPct = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(5, Math.min(95, rawPct));
    setSliderPos(Math.round(clamped));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    const rect = e.currentTarget.getBoundingClientRect();
    handleSliderMove(e.clientX, rect);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging && e.buttons !== 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    handleSliderMove(e.clientX, rect);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="double-bezel max-w-5xl mx-auto shadow-xl">
      <div className="double-bezel-inner p-6 sm:p-10">
        {/* Header Ribbon */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-[#E4E8EF]">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#002050]/5 border border-[#002050]/10 text-[10px] font-bold uppercase tracking-[0.2em] text-[#002050] mb-2">
              <Sparkles className="w-3 h-3 text-[#F26A21]" />
              <span>Interactive Optical Physics Engine</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight">
              Compare Lens Clarity in Real Time
            </h3>
            <p className="text-xs sm:text-sm text-[#5E6E82] mt-1">
              Drag the divider below to test untreated optical glass versus LENZGLOW™ micellar molecular shield.
            </p>
          </div>

          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2 bg-[#F5F8FC] p-1.5 rounded-2xl border border-[#E4E8EF] shrink-0">
            {PRESETS.map((preset) => {
              const active = preset.id === activePreset;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setActivePreset(preset.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                    active
                      ? "bg-[#002050] text-white shadow-xs"
                      : "text-[#44546C] hover:text-[#002050] hover:bg-white/80"
                  }`}
                >
                  {preset.name.split(" ")[0]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Before / After Glass Stage */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative w-full h-[280px] sm:h-[360px] rounded-3xl overflow-hidden cursor-ew-resize select-none border border-[#CBD9E9] bg-slate-900 shadow-inner group"
          role="slider"
          aria-label="Lens clarity comparison slider"
          aria-valuenow={sliderPos}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {/* Layer 1: Left (Untreated / Smudged Lens) */}
          <div className="absolute inset-0 bg-gradient-to-tr from-[#1a2638] via-[#2c3d55] to-[#1e2a3c] flex items-center justify-center p-6">
            {/* Smudge / Distortion Visual simulation */}
            <div className="absolute inset-0 opacity-40 mix-blend-overlay bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-200 via-transparent to-transparent pointer-events-none" />
            <div className="absolute w-72 h-44 rounded-full bg-white/10 blur-xl top-12 left-10 pointer-events-none" />
            <div className="absolute w-48 h-32 rounded-full bg-orange-400/10 blur-2xl bottom-10 left-36 pointer-events-none" />

            {/* Test Chart Behind Glass (Untreated = Blurry & Low Contrast) */}
            <div className="relative text-center opacity-45 filter blur-[1.5px] max-w-sm pointer-events-none space-y-2">
              <div className="text-4xl sm:text-6xl font-black text-slate-400 tracking-widest font-mono">
                E Y E O P S Y
              </div>
              <div className="text-xs sm:text-sm font-mono text-slate-300 tracking-wider">
                0.20 • 20/100 • DIFFUSE OIL GLARE
              </div>
              <div className="inline-block px-3 py-1 rounded-full bg-red-500/20 text-red-300 text-[10px] font-bold uppercase tracking-wider border border-red-500/30">
                Untreated • Skin Oils &amp; Reflection
              </div>
            </div>
          </div>

          {/* Layer 2: Right (LENZGLOW™ Ultra-Clear Treated Lens) */}
          <div
            style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
            className="absolute inset-0 bg-gradient-to-tr from-[#001738] via-[#00245a] to-[#01357e] flex items-center justify-center p-6 transition-none"
          >
            {/* Crisp AR Nanocoating Glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(242,106,33,0.08)_0%,_transparent_70%)] pointer-events-none" />
            <div className="absolute top-4 right-4 z-20">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>LENZGLOW™ 100% AR Treated</span>
              </span>
            </div>

            {/* Test Chart Behind Glass (Treated = Ultra Crisp HD Snellen Lines) */}
            <div className="relative text-center max-w-sm pointer-events-none space-y-2.5">
              <div className="text-4xl sm:text-6xl font-black text-white tracking-widest font-mono drop-shadow-md">
                E Y E O P S Y
              </div>
              <div className="text-xs sm:text-sm font-mono text-emerald-300 tracking-wider font-bold">
                1.00 • 20/20 • CRYSTAL HD TRANSPARENCY
              </div>
              <div className="inline-block px-3 py-1 rounded-full bg-[#F26A21]/25 text-[#FFA372] text-[10px] font-bold uppercase tracking-wider border border-[#F26A21]/40">
                Zero Reflection • Antistatic Active
              </div>
            </div>
          </div>

          {/* Split Divider Bar with Handle */}
          <div
            style={{ left: `${sliderPos}%` }}
            className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)] z-30 -translate-x-1/2 flex items-center justify-center transition-none pointer-events-none"
          >
            <div className="w-10 h-10 rounded-full bg-white text-[#002050] font-black text-xs shadow-xl flex items-center justify-center border-2 border-[#F26A21] pointer-events-auto cursor-ew-resize">
              <span className="text-[10px] tracking-tighter font-mono font-bold select-none">
                ◀ ▶
              </span>
            </div>
          </div>

          {/* Bottom Labels */}
          <div className="absolute bottom-3 left-4 z-20 pointer-events-none">
            <span className="px-2.5 py-1 rounded-lg bg-black/60 text-white/80 text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
              Without Spray
            </span>
          </div>
          <div className="absolute bottom-3 right-4 z-20 pointer-events-none">
            <span className="px-2.5 py-1 rounded-lg bg-[#F26A21]/90 text-white text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
              LENZGLOW™ Applied
            </span>
          </div>
        </div>

        {/* Live Metrics Grid for Current Lens Preset */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-[#E4E8EF]">
          <div className="p-3.5 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF]">
            <span className="text-[10px] font-mono text-[#6B7A90] uppercase block">
              Optical Transmittance
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#002050] mt-0.5 block">
              {current.transmission}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF]">
            <span className="text-[10px] font-mono text-[#6B7A90] uppercase block">
              Coating Integrity
            </span>
            <span className="text-xs sm:text-sm font-bold text-emerald-700 mt-0.5 block flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{current.coating}</span>
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF]">
            <span className="text-[10px] font-mono text-[#6B7A90] uppercase block">
              Antistatic Duration
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#002050] mt-0.5 block flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[#F26A21]" />
              <span>{current.antistaticDuration}</span>
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F5F8FC] border border-[#E4E8EF]">
            <span className="text-[10px] font-mono text-[#6B7A90] uppercase block">
              Clinical Dosage
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#002050] mt-0.5 block flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-blue-600" />
              <span>{current.dosage}</span>
            </span>
          </div>
        </div>

        {/* Bottom Interactive Order Strip */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#E4E8EF]">
          <div className="text-xs text-[#5E6E82] text-center sm:text-left">
            <span className="font-bold text-[#002050]">Current Substrate: </span>
            <span>{current.subtitle}</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98]"
            >
              <span>Order Single Bottle (₹99)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
