"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Menu,
  X,
  Search,
  LogOut,
  Shield,
  LucideIcon,
  Command,
  FileText,
  ShoppingBag,
  Package,
  Users,
  Receipt,
  Loader2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export interface PortalMenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

export interface PortalMenuGroup {
  groupTitle: string;
  items: PortalMenuItem[];
}

export interface PortalShellProps {
  portalType: "merchant" | "admin";
  user: {
    name?: string;
    email: string;
    code?: string;
    role?: string;
  };
  menuItems?: PortalMenuItem[];
  menuGroups?: PortalMenuGroup[];
  children: React.ReactNode;
}

interface SearchResults {
  merchants: Array<{ id: string; title: string; subtitle: string; href: string }>;
  orders: Array<{ id: string; title: string; subtitle: string; href: string }>;
  products: Array<{ id: string; title: string; subtitle: string; href: string }>;
  quotations: Array<{ id: string; title: string; subtitle: string; href: string }>;
  invoices: Array<{ id: string; title: string; subtitle: string; href: string }>;
}

export function PortalShell({
  portalType,
  user,
  menuItems,
  menuGroups,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Ctrl+K Search Modal State
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = portalType === "admin";
  const portalTitle = isAdmin ? "Admin Portal" : "Merchant Portal";

  // Ctrl+K / Cmd+K listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (e.key === "Escape" && searchModalOpen) {
        setSearchModalOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchModalOpen]);

  // Focus input when search modal opens
  useEffect(() => {
    if (searchModalOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [searchModalOpen]);

  // Debounced search fetch
  useEffect(() => {
    if (!searchQuery.trim()) {
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const endpoint = isAdmin
          ? `/api/admin/search?q=${encodeURIComponent(searchQuery.trim())}`
          : `/api/merchant/search?q=${encodeURIComponent(searchQuery.trim())}`;
        const res = await fetch(endpoint);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch {
        // ignore
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery, isAdmin]);

  async function handleLogoutConfirm() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
      setLogoutDialogOpen(false);
    }
  }

  const isRouteActive = (href: string) => {
    if (href === "/admin" || href === "/merchant") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const renderNavLinks = (items: PortalMenuItem[], onNavigate?: () => void) => (
    <div className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isRouteActive(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`relative flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-bold transition-all duration-150 ${
              active
                ? "bg-white/10 text-white shadow-xs"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            {active && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-[#F26A21] rounded-r-full" />
            )}
            <Icon
              className={`w-4 h-4 flex-shrink-0 stroke-[2] ${
                active ? "text-[#F26A21]" : "text-slate-400"
              }`}
            />
            <span className="truncate">{item.label}</span>
            {item.badge !== undefined && (
              <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#F26A21] text-white">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] font-sans antialiased text-[#44546C]">
      {/* ========================================================================= */}
      {/* DESKTOP SIDEBAR */}
      {/* ========================================================================= */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#002050] text-slate-300 border-r border-[#001738] flex-shrink-0 z-30 select-none">
        {/* Brand Header */}
        <div className="h-20 flex items-center justify-between px-5 border-b border-white/10 bg-[#001738]/50">
          <Link href={isAdmin ? "/admin" : "/merchant"} className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/eyeopsy-logo.png"
              alt="EYEOPSY"
              className="h-8 w-auto brightness-0 invert object-contain"
            />
          </Link>

          <span
            className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
              isAdmin
                ? "bg-[#001738] text-[#F26A21] border border-[#F26A21]/40"
                : "bg-[#F26A21] text-white"
            }`}
          >
            {isAdmin ? "Admin" : "Merchant"}
          </span>
        </div>

        {/* User Quick Info */}
        <div className="p-3.5 mx-4 my-3 rounded-2xl bg-white/5 border border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#F26A21]/20 text-[#F26A21] flex items-center justify-center font-bold text-xs">
              {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-white truncate text-[13px]">
                {user.name || user.email.split("@")[0]}
              </div>
              <div className="text-slate-400 font-mono text-[11px] truncate">
                {user.code || (isAdmin ? "Administrator" : "Application Pending")}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-3 py-2 space-y-4 overflow-y-auto">
          {menuGroups && menuGroups.length > 0 ? (
            menuGroups.map((group) => (
              <div key={group.groupTitle} className="space-y-1">
                <div className="px-3.5 text-[10px] uppercase tracking-wider font-extrabold text-slate-400 mb-1">
                  {group.groupTitle}
                </div>
                {renderNavLinks(group.items)}
              </div>
            ))
          ) : menuItems ? (
            renderNavLinks(menuItems)
          ) : null}
        </nav>

        {/* Sidebar Footer Logout */}
        <div className="p-3 border-t border-white/10 bg-[#001738]/30">
          <button
            type="button"
            onClick={() => setLogoutDialogOpen(true)}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-4 h-4 text-red-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* MOBILE DRAWER SIDEBAR */}
      {/* ========================================================================= */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in"
            onClick={() => setMobileSidebarOpen(false)}
          />

          <aside className="relative flex flex-col w-72 max-w-[85vw] bg-[#002050] text-slate-300 shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
              <Link
                href={isAdmin ? "/admin" : "/merchant"}
                onClick={() => setMobileSidebarOpen(false)}
                className="flex items-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/eyeopsy-logo.png"
                  alt="EYEOPSY"
                  className="h-7 w-auto brightness-0 invert object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
              {menuGroups && menuGroups.length > 0 ? (
                menuGroups.map((group) => (
                  <div key={group.groupTitle} className="space-y-1">
                    <div className="px-3.5 text-[10px] uppercase tracking-wider font-extrabold text-slate-400 mb-1">
                      {group.groupTitle}
                    </div>
                    {renderNavLinks(group.items, () => setMobileSidebarOpen(false))}
                  </div>
                ))
              ) : menuItems ? (
                renderNavLinks(menuItems, () => setMobileSidebarOpen(false))
              ) : null}
            </nav>

            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false);
                  setLogoutDialogOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-red-300 hover:bg-white/5"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MAIN CONTENT AREA & TOPBAR */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-16 sm:h-20 bg-white border-b border-[#E4E8EF] shadow-2xs flex items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {/* Mobile Toggle */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#002050] hover:bg-[#F5F8FC]"
              aria-label="Open portal navigation"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Portal Title Badge */}
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-black text-[#002050] tracking-tight">
                {portalTitle}
              </span>
              {isAdmin && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#002050] text-white">
                  <Shield className="w-3 h-3 text-[#F26A21]" />
                  <span>Admin</span>
                </span>
              )}
            </div>
          </div>

          {/* Center Search Bar trigger (Ctrl+K) */}
          <div className="hidden md:flex items-center flex-1 max-w-md mx-6">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="w-full flex items-center justify-between pl-4 pr-3 py-2 text-xs sm:text-sm rounded-full bg-[#F5F8FC] border border-[#E4E8EF] text-[#6B7A90] hover:border-[#CBD5E1] hover:bg-white transition-all shadow-2xs cursor-text text-left"
            >
              <span className="flex items-center gap-2">
                <Search className="w-4 h-4 text-[#6B7A90]" />
                <span>Quick search across portal...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-500 bg-white border border-slate-200 rounded-md shadow-2xs">
                <Command className="w-3 h-3" /> K
              </kbd>
            </button>
          </div>

          {/* Right User Actions */}
          <div className="flex items-center gap-3">
            {/* Mobile Search button */}
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="md:hidden p-2 rounded-full text-[#002050] hover:bg-[#F5F8FC]"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* User Profile Pill */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-[#E4E8EF]">
              <div className="w-8 h-8 rounded-full bg-[#002050] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-bold text-[#002050] leading-none">
                  {user.name || user.email.split("@")[0]}
                </div>
                <div className="text-[10.5px] font-mono text-[#6B7A90] mt-0.5">
                  {user.code || (isAdmin ? "Admin" : "Verified")}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* ========================================================================= */}
      {/* GLOBAL SEARCH MODAL (CTRL+K) */}
      {/* ========================================================================= */}
      {searchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
            onClick={() => {
              setSearchModalOpen(false);
              setSearchQuery("");
              setSearchResults(null);
            }}
          />

          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 animate-in zoom-in-95 duration-150">
            <div className="flex items-center px-4 py-3.5 border-b border-slate-100 gap-3">
              <Search className="w-5 h-5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) {
                    setSearchResults(null);
                  }
                }}
                placeholder="Type to search merchants, orders, products, quotations, invoices..."
                className="flex-1 bg-transparent border-0 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {isSearching && <Loader2 className="w-4 h-4 animate-spin text-[#F26A21]" />}
              <button
                type="button"
                onClick={() => {
                  setSearchModalOpen(false);
                  setSearchQuery("");
                  setSearchResults(null);
                }}
                className="px-2 py-1 text-xs text-slate-400 hover:text-slate-600 rounded-md"
              >
                ESC
              </button>
            </div>

            {/* Results container */}
            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
              {!searchQuery.trim() ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  Search by Order No, Merchant name/code, Product SKU, Quotation No, or Invoice No.
                </div>
              ) : searchResults ? (
                <>
                  {searchResults.orders?.length > 0 && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <ShoppingBag className="w-3.5 h-3.5" /> Orders
                      </div>
                      <div className="space-y-1">
                        {searchResults.orders.map((item) => (
                          <Link
                            key={item.id}
                            href={item.href}
                            onClick={() => setSearchModalOpen(false)}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                          >
                            <span className="font-bold text-sm text-[#002050]">{item.title}</span>
                            <span className="text-xs text-slate-500">{item.subtitle}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.merchants?.length > 0 && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" /> Merchants
                      </div>
                      <div className="space-y-1">
                        {searchResults.merchants.map((item) => (
                          <Link
                            key={item.id}
                            href={item.href}
                            onClick={() => setSearchModalOpen(false)}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                          >
                            <span className="font-bold text-sm text-[#002050]">{item.title}</span>
                            <span className="text-xs text-slate-500">{item.subtitle}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.products?.length > 0 && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5" /> Products
                      </div>
                      <div className="space-y-1">
                        {searchResults.products.map((item) => (
                          <Link
                            key={item.id}
                            href={item.href}
                            onClick={() => setSearchModalOpen(false)}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                          >
                            <span className="font-bold text-sm text-[#002050]">{item.title}</span>
                            <span className="text-xs text-slate-500">{item.subtitle}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.quotations?.length > 0 && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" /> Quotations
                      </div>
                      <div className="space-y-1">
                        {searchResults.quotations.map((item) => (
                          <Link
                            key={item.id}
                            href={item.href}
                            onClick={() => setSearchModalOpen(false)}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                          >
                            <span className="font-bold text-sm text-[#002050]">{item.title}</span>
                            <span className="text-xs text-slate-500">{item.subtitle}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.invoices?.length > 0 && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5" /> Invoices
                      </div>
                      <div className="space-y-1">
                        {searchResults.invoices.map((item) => (
                          <Link
                            key={item.id}
                            href={item.href}
                            onClick={() => setSearchModalOpen(false)}
                            className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                          >
                            <span className="font-bold text-sm text-[#002050]">{item.title}</span>
                            <span className="text-xs text-slate-500">{item.subtitle}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {!searchResults.orders?.length &&
                    !searchResults.merchants?.length &&
                    !searchResults.products?.length &&
                    !searchResults.quotations?.length &&
                    !searchResults.invoices?.length && (
                      <div className="text-center py-8 text-xs text-slate-500">
                        No results found for &quot;{searchQuery}&quot;
                      </div>
                    )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        isOpen={logoutDialogOpen}
        title="Sign Out of Portal"
        message={`Are you sure you want to sign out of the ${portalTitle}? You will need to sign in again to access your account.`}
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={isLoggingOut}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}
