"use client";

import React from "react";
import {
  LayoutGrid,
  CheckCircle2,
  ShoppingBag,
  FileText,
  Users,
  Package,
  Layers,
  Archive,
  Percent,
  CreditCard,
  Receipt,
  BarChart3,
  History,
  Webhook,
  UserCog,
  SlidersHorizontal,
  LucideIcon,
} from "lucide-react";
import { PortalShell, PortalMenuGroup } from "@/components/layout/PortalShell";
import { PageFade } from "@/components/motion/PageFade";
import { hasAdminPermission, AdminRole, Permission } from "@/server/lib/permissions";

interface AdminMenuItemDef {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
}

interface AdminGroupDef {
  groupTitle: string;
  items: AdminMenuItemDef[];
}

export default function AdminLayoutClient({
  children,
  adminEmail,
  adminRole = "super_admin",
}: {
  children: React.ReactNode;
  adminEmail: string;
  adminRole?: AdminRole;
}) {
  const groupsDefinition: AdminGroupDef[] = [
    {
      groupTitle: "Operations",
      items: [
        { label: "Overview", href: "/admin", icon: LayoutGrid },
        { label: "Approvals", href: "/admin/approvals", icon: CheckCircle2, permission: "approvals.read" },
        { label: "Orders", href: "/admin/orders", icon: ShoppingBag, permission: "orders.read" },
        { label: "Quotations", href: "/admin/quotations", icon: FileText, permission: "quotations.read" },
        { label: "Merchants", href: "/admin/merchants", icon: Users, permission: "merchants.read" },
      ],
    },
    {
      groupTitle: "Catalogue",
      items: [
        { label: "Products", href: "/admin/products", icon: Package, permission: "catalogue.read" },
        { label: "Categories", href: "/admin/categories", icon: Layers, permission: "catalogue.read" },
        { label: "Stock & Inventory", href: "/admin/stock", icon: Archive, permission: "stock.read" },
        { label: "Offers & Discounts", href: "/admin/offers", icon: Percent, permission: "offers.read" },
      ],
    },
    {
      groupTitle: "Finance",
      items: [
        { label: "Payments", href: "/admin/payments", icon: CreditCard, permission: "payments.read" },
        { label: "Invoices", href: "/admin/invoices", icon: Receipt, permission: "invoices.read" },
        { label: "Financial Reports", href: "/admin/reports", icon: BarChart3, permission: "reports.read" },
      ],
    },
    {
      groupTitle: "System",
      items: [
        { label: "Audit Logs", href: "/admin/audit-logs", icon: History, permission: "audit.read" },
        { label: "Webhooks", href: "/admin/webhooks", icon: Webhook, permission: "webhooks.read" },
        { label: "Admin Users", href: "/admin/users", icon: UserCog, permission: "admins.manage" },
        { label: "Settings & MOQ", href: "/admin/settings", icon: SlidersHorizontal, permission: "settings.read" },
      ],
    },
  ];

  // Filter groups based on admin role permissions
  const menuGroups: PortalMenuGroup[] = groupsDefinition
    .map((group) => {
      const allowedItems = group.items.filter((item) => {
        if (!item.permission) return true;
        return hasAdminPermission(adminRole, item.permission);
      });

      return {
        groupTitle: group.groupTitle,
        items: allowedItems,
      };
    })
    .filter((group) => group.items.length > 0);

  const roleNames: Record<AdminRole, string> = {
    super_admin: "Super Admin",
    operations: "Operations Admin",
    accounts: "Accounts Admin",
    support: "Support Admin",
  };

  return (
    <PortalShell
      portalType="admin"
      user={{
        name: "Administrator",
        email: adminEmail,
        code: roleNames[adminRole] || "Administrator",
        role: "admin",
      }}
      menuGroups={menuGroups}
    >
      <PageFade>{children}</PageFade>
    </PortalShell>
  );
}
