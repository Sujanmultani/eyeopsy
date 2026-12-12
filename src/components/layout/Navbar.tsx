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
      const next = window.scrollY > 16;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    { label: "Track Order", href: "/orders" },
    { label: "About Us", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const isLinkActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white">
      <div
        className={`w-full py-4 transition-colors duration-200 ${
          scrolled ? "bg-[#F5F8FC]" : "bg-white"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="flex items-center focus:outline-none group shrink-0"
            >
              <Image
                src="/images/eyeopsy-logo.png"
                alt="EYEOPSY"
                width={150}
                height={42}
                priority
                className="h-8 sm:h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </Link>

            {/* Plain inline navigation links */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                const active = isLinkActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors duration-200 ${
                      active
                        ? "bg-[#002050] text-white"
                        : "text-[#44546C] hover:text-[#002050] hover:bg-[#F5F8FC]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Direct Action Buttons */}
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/checkout?mode=single"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-[#002050] bg-[#EEF4FB] hover:bg-[#E1ECF8] transition-colors duration-200"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#002050]" />
                <span>Single Buy (1+)</span>
              </Link>

              <Link
                href="/checkout?mode=bulk"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-white bg-[#002050] hover:bg-[#003882] transition-colors duration-200"
              >
                <Store className="w-3.5 h-3.5 text-[#F26A21]" />
                <span>Bulk Buy (50+)</span>
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center px-3.5 py-2 rounded-full text-xs font-bold text-[#002050] hover:bg-[#F5F8FC] transition-colors duration-200"
              >
                <span>Sign In</span>
              </Link>

              <Link
                href="/merchant/signup"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F26A21] hover:bg-[#D95612] text-white text-xs font-bold transition-colors duration-200"
              >
                <span>Merchant</span>
                <ArrowRight className="w-3.5 h-3.5 text-white" />
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <div className="flex lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2.5 rounded-full bg-[#F5F8FC] text-[#002050] hover:bg-[#EBF1F9] transition-colors"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Overlay Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-16 bottom-0 z-50">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#001738]/45"
            aria-hidden="true"
          />
          <div className="relative bg-white px-4 pt-3 pb-6 rounded-b-3xl max-h-[calc(100dvh-4rem)] overflow-y-auto space-y-4">
            <div className="space-y-1">
              {navLinks.map((link) => {
                const active = isLinkActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-colors ${
                      active ? "bg-[#002050] text-white" : "text-[#002050] bg-[#F5F8FC]/60 hover:bg-[#F5F8FC]"
                    }`}
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 opacity-70" />
                  </Link>
                );
              })}
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <Link
                href="/checkout?mode=single"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3.5 text-center text-xs font-bold text-[#002050] bg-[#EEF4FB] rounded-full hover:bg-[#E1ECF8] transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-[#002050]" />
                <span>Single Product Buy (1+)</span>
              </Link>

              <Link
                href="/checkout?mode=bulk"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3.5 text-center text-xs font-bold text-white bg-[#002050] hover:bg-[#003882] rounded-full transition-colors flex items-center justify-center gap-2"
              >
                <Store className="w-4 h-4 text-[#F26A21]" />
                <span>Bulk Purchase (50+ Wholesale)</span>
              </Link>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3 text-center text-xs font-bold text-[#002050] bg-[#F5F8FC] rounded-full hover:bg-[#EBF1F9] transition-colors flex items-center justify-center"
                >
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/merchant/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3 text-center text-xs font-bold text-white bg-[#F26A21] hover:bg-[#D95612] rounded-full transition-colors flex items-center justify-center"
                >
                  <span>Register Store</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
