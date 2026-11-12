"use client";

import React from "react";
import {
  Sparkles,
  Package,
  Layers,
  ShoppingBag,
  FileText,
  Receipt,
  LayoutGrid,
  ShieldCheck,
  User,
  Headphones,
} from "lucide-react";
import { PortalShell, PortalMenuItem } from "@/components/layout/PortalShell";
import { PageFade } from "@/components/motion/PageFade";
import { SessionPayload } from "@/server/lib/session-types";

export default function MerchantLayoutClient({
  children,
  session,
}: {
  children: React.ReactNode;
  session: SessionPayload;
}) {
  const menuItems: PortalMenuItem[] = [
    { label: "Merchant Portal", href: "/merchant", icon: LayoutGrid },
    { label: "LENZGLOW Cleaner", href: "/merchant/lenzglow", icon: Sparkles },
    { label: "Products & Categories", href: "/merchant/products", icon: Layers },
    { label: "Bulk Order Cart", href: "/merchant/bulk-orders", icon: Package },
    { label: "Quotations", href: "/merchant/quotations", icon: FileText },
    { label: "My Orders", href: "/merchant/orders", icon: ShoppingBag },
    { label: "Invoices", href: "/merchant/invoices", icon: Receipt },
    { label: "Verification", href: "/merchant/verification", icon: ShieldCheck },
    { label: "My Profile", href: "/merchant/profile", icon: User },
    { label: "Support", href: "/merchant/support", icon: Headphones },
  ];

  return (
    <PortalShell
      portalType="merchant"
      user={{
        name: ((session.businessName as string) || session.email.split("@")[0]),
        email: session.email,
        code: session.merchantCode || session.applicationId || "Application Pending",
        role: session.role,
      }}
      menuItems={menuItems}
    >
      <PageFade>{children}</PageFade>
    </PortalShell>
  );
}
