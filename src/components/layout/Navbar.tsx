"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, ShieldCheck } from "lucide-react";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-1.5 focus:outline-none">
            <span className="text-2xl font-bold tracking-tight text-[#0B2A5B] font-inter">
              eyeopsy<span className="text-[#F26A21]">.</span>
            </span>
            <span className="hidden sm:inline-block text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 ml-2">
              Optical Care
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-[#0B2A5B] transition-colors">
              Home
            </Link>
            <Link href="#services" className="hover:text-[#0B2A5B] transition-colors">
              Eye Care
            </Link>
            <Link href="#services" className="hover:text-[#0B2A5B] transition-colors">
              Eyewear
            </Link>
            <Link href="#services" className="hover:text-[#0B2A5B] transition-colors">
              Contact Lenses
            </Link>
            <Link href="#lenzglow" className="text-[#0B2A5B] font-semibold hover:text-[#F26A21] transition-colors">
              LENZGLOW
            </Link>
          </nav>

          {/* Action Buttons */}
          <div className="hidden sm:flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold text-[#0B2A5B] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/merchant/signup"
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#F26A21] hover:bg-[#D95612] rounded-lg shadow-sm transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Merchant Sign Up</span>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-6 space-y-3">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-base font-medium text-slate-700 hover:text-[#0B2A5B]"
          >
            Home
          </Link>
          <Link
            href="#services"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-base font-medium text-slate-700 hover:text-[#0B2A5B]"
          >
            Services & Categories
          </Link>
          <Link
            href="#lenzglow"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-base font-medium text-[#0B2A5B]"
          >
            LENZGLOW
          </Link>
          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2.5">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-2.5 font-semibold text-[#0B2A5B] border border-slate-300 rounded-lg"
            >
              Sign In
            </Link>
            <Link
              href="/merchant/signup"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-2.5 font-semibold text-white bg-[#F26A21] rounded-lg"
            >
              Merchant Sign Up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
