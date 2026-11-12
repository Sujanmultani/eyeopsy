"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Menu, X, ArrowRight, Store, ShoppingBag } from "lucide-react";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    { label: "Single Buy (1+)", href: "/checkout?mode=single" },
    { label: "Bulk Purchase (50+)", href: "/checkout?mode=bulk" },
    { label: "About Us", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 w-full transition-all duration-300">
      <div
        className={`w-full transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          scrolled
            ? "bg-white/95 backdrop-blur-xl border-b border-[#E4E8EF] shadow-md shadow-slate-900/5 py-3"
            : "bg-white/85 backdrop-blur-md border-b border-[#E4E8EF]/60 py-4"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* Eyeopsy Logo */}
            <Link
              href="/"
              className="flex items-center gap-2 focus:outline-none group shrink-0"
            >
              <Image
                src="/images/eyeopsy-logo.png"
                alt="EYEOPSY"
                width={150}
                height={42}
                priority
                className="h-8 sm:h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
              />
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center space-x-1 p-1.5 rounded-full bg-[#002050]/[0.03] border border-[#002050]/[0.06]">
              {navLinks.map((link) => {
                const active = isLinkActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${
                      active
                        ? "bg-[#002050] text-white shadow-sm shadow-[#002050]/20"
                        : "text-[#44546C] hover:text-[#002050] hover:bg-black/5"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop Action Buttons: Explicit Single Buy vs Bulk Purchase */}
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/checkout?mode=single"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-[#002050] bg-blue-50/80 hover:bg-blue-100/90 border border-blue-200 transition-all duration-200 active:scale-[0.98]"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
                <span>Single Buy (1+)</span>
              </Link>

              <Link
                href="/checkout?mode=bulk"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white bg-[#002050] hover:bg-[#003882] transition-all duration-200 active:scale-[0.98] shadow-xs"
              >
                <Store className="w-3.5 h-3.5 text-emerald-400" />
                <span>Bulk Buy (50+)</span>
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-[#002050] hover:bg-[#F5F8FC] border border-[#E4E8EF] transition-all duration-200 active:scale-[0.98]"
              >
                <span>Sign In</span>
              </Link>

              <Link
                href="/merchant/signup"
                className="inline-flex items-center justify-between gap-1.5 pl-3 pr-1 py-1 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold shadow-xs hover:shadow-sm transition-all duration-200 active:scale-[0.98] group/btn"
              >
                <span>Merchant</span>
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center group-hover/btn:translate-x-0.5 transition-all">
                  <ArrowRight className="w-3 h-3 text-white" />
                </span>
              </Link>
            </div>

            {/* Mobile Menu Toggle Button */}
            <div className="flex lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2.5 rounded-full bg-[#F5F8FC] border border-[#E4E8EF] text-[#002050] hover:bg-[#EBF1F9] transition-all"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Animated Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#E4E8EF] bg-white/98 backdrop-blur-2xl px-5 pt-4 pb-7 space-y-3 shadow-xl">
          <div className="space-y-1">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                    active
                      ? "bg-[#002050] text-white"
                      : "text-[#002050] hover:bg-[#F5F8FC]"
                  }`}
                >
                  <span>{link.label}</span>
                  <ArrowRight className="w-4 h-4 opacity-70" />
                </Link>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E4E8EF] flex flex-col gap-2.5">
            <Link
              href="/checkout?mode=single"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-3 text-center text-xs font-bold text-blue-700 bg-blue-50/80 border border-blue-200 rounded-full hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4 text-blue-600" />
              <span>Option 1: Single Product Buy (1+)</span>
            </Link>

            <Link
              href="/checkout?mode=bulk"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-3 text-center text-xs font-bold text-white bg-[#002050] hover:bg-[#003882] rounded-full transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              <Store className="w-4 h-4 text-emerald-400" />
              <span>Option 2: Bulk Purchase (50+ Wholesale)</span>
            </Link>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-center text-xs font-bold text-[#002050] border border-[#E4E8EF] rounded-full hover:bg-[#F5F8FC] transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Sign In</span>
              </Link>
              <Link
                href="/merchant/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-center text-xs font-bold text-white bg-[#F26A21] hover:bg-[#D95612] rounded-full transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Register Store</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
