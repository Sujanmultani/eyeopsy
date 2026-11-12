import { AppError } from "@/server/lib/errors";
import { SessionPayload } from "@/server/lib/session-types";

export type AdminRole = "super_admin" | "operations" | "accounts" | "support";

export type Permission =
  | "merchants.read"
  | "merchants.review"
  | "catalogue.read"
  | "catalogue.write"
  | "catalogue.publish"
  | "stock.read"
  | "stock.adjust"
  | "orders.read"
  | "orders.update"
  | "orders.ship"
  | "quotations.read"
  | "quotations.write"
  | "payments.read"
  | "payments.manual"
  | "payments.refund"
  | "invoices.read"
  | "invoices.write"
  | "offers.read"
  | "offers.write"
  | "settings.read"
  | "settings.write"
  | "audit.read"
  | "webhooks.read"
  | "webhooks.retry"
  | "approvals.read"
  | "approvals.decide"
  | "reports.read"
  | "admins.manage";

export const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<Permission>> = {
  super_admin: new Set<Permission>([
    "merchants.read",
    "merchants.review",
    "catalogue.read",
    "catalogue.write",
    "catalogue.publish",
    "stock.read",
    "stock.adjust",
    "orders.read",
    "orders.update",
    "orders.ship",
    "quotations.read",
    "quotations.write",
    "payments.read",
    "payments.manual",
    "payments.refund",
    "invoices.read",
    "invoices.write",
    "offers.read",
    "offers.write",
    "settings.read",
    "settings.write",
    "audit.read",
    "webhooks.read",
    "webhooks.retry",
    "approvals.read",
    "approvals.decide",
    "reports.read",
    "admins.manage",
  ]),

  operations: new Set<Permission>([
    "merchants.read",
    "merchants.review",
    "catalogue.read",
    "catalogue.write",
    "stock.read",
    "stock.adjust",
    "orders.read",
    "orders.update",
    "orders.ship",
    "quotations.read",
    "quotations.write",
    "invoices.read",
    "payments.read",
    "offers.read",
    "offers.write",
    "approvals.read",
    "approvals.decide",
    "webhooks.read",
    "reports.read",
  ]),

  accounts: new Set<Permission>([
    "merchants.read",
    "stock.read",
    "orders.read",
    "quotations.read",
    "invoices.read",
    "invoices.write",
    "payments.read",
    "payments.manual",
    "payments.refund",
    "reports.read",
    "approvals.read",
    "approvals.decide",
  ]),

  support: new Set<Permission>([
    "merchants.read",
    "orders.read",
    "orders.update",
    "quotations.read",
    "catalogue.read",
    "stock.read",
    "invoices.read",
    "payments.read",
  ]),
};

export function hasAdminPermission(
  role: AdminRole | undefined | null,
  permission: Permission
): boolean {
  const adminRole: AdminRole = role || "super_admin";
  const permissions = ROLE_PERMISSIONS[adminRole];
  if (!permissions) return false;
  return permissions.has(permission);
}

export function requireAdminPermission(
  session: SessionPayload | null | undefined,
  permission: Permission
): void {
  if (!session || session.status !== "active") {
    throw new AppError("Unauthorized. Please sign in.", 401);
  }

  if (session.role !== "admin") {
    throw new AppError("Forbidden. Administrator access required.", 403);
  }

  const role = (session.adminRole as AdminRole) || "super_admin";
  if (!hasAdminPermission(role, permission)) {
    throw new AppError(
      `Forbidden: Your administrator role (${role}) does not have permission '${permission}'.`,
      403
    );
  }
}
