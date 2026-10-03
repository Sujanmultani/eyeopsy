"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Sparkles,
  Package,
  FileText,
  Layers,
  ShoppingBag,
  Receipt,
  User,
  HelpCircle,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Loader2,
} from "lucide-react";

interface UserSession {
  id: string;
  email: string;
  role: string;
  merchant?: {
    id: string;
    applicationId: string;
    merchantCode?: string;
    businessName: string;
    status: string;
  };
}

export default function MerchantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (!data.authenticated || data.user.role !== "merchant") {
          router.push("/login");
          return;
        }
        setUser(data.user);
      } catch {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [router]);

  async function handleLogout() {
    if (!confirm("Are you sure you want to log out of Merchant Portal?")) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-[#0B2A5B]" />
      </div>
    );
  }

  const menuItems = [
    { label: "LENZGLOW Cleaner", href: "/merchant#lenzglow", icon: Sparkles },
    { label: "Bulk Orders", href: "/merchant/bulk-orders", icon: Package },
    { label: "Quotations", href: "/merchant#quotes", icon: FileText },
    { label: "Products & Categories", href: "/merchant#catalog", icon: Layers },
    { label: "Order History", href: "/merchant#orders", icon: ShoppingBag },
    { label: "Invoices & Billing", href: "/merchant#invoices", icon: Receipt },
    { label: "Business Profile", href: "/merchant#profile", icon: User },
    { label: "Support & Help", href: "/merchant#support", icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen flex bg-slate-100 font-sans">
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#071C3D] text-slate-300 border-r border-[#0B2A5B]/40">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-white/10 gap-2">
          <span className="text-xl font-bold tracking-tight text-white font-inter">
            eyeopsy<span className="text-[#F26A21]">.</span>
          </span>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[#F26A21] text-white ml-auto">
            Merchant Portal
          </span>
        </div>

        {/* Merchant Info Pill */}
        <div className="p-4 mx-3 my-3 rounded-xl bg-white/5 border border-white/10 text-xs">
          <div className="font-semibold text-white truncate">
            {user?.merchant?.businessName || user?.email}
          </div>
          <div className="text-slate-400 font-mono text-[11px] mt-0.5">
            {user?.merchant?.merchantCode || user?.merchant?.applicationId}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-[#1D4ED8] text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-white" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Logout Bottom */}
        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/10 hover:text-red-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-base font-bold text-[#0B2A5B]">
              Merchant Portal
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Approved Merchant</span>
            </span>
            <button
              onClick={handleLogout}
              className="text-xs font-semibold text-slate-600 hover:text-red-600 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Body content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
