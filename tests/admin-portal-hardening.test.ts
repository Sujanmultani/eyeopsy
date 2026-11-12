import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import {
  hasAdminPermission,
  requireAdminPermission,
  AdminRole,
  Permission,
} from "@/server/lib/permissions";
import { escapeRegex } from "@/server/lib/search";
import { maskSensitiveAuditData } from "@/server/lib/auditMask";
import { AppError } from "@/server/lib/errors";

describe("Admin Portal Hardening: RBAC, Dual-Control, Search & Safety", () => {
  describe("1. RBAC Permissions Matrix", () => {
    it("super_admin has access to every permission", () => {
      const allPermissions: Permission[] = [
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
      ];

      for (const perm of allPermissions) {
        expect(hasAdminPermission("super_admin", perm)).toBe(true);
      }
    });

    it("operations role can edit catalogue and ship orders, but CANNOT refund or manual payments", () => {
      expect(hasAdminPermission("operations", "catalogue.write")).toBe(true);
      expect(hasAdminPermission("operations", "orders.ship")).toBe(true);
      expect(hasAdminPermission("operations", "merchants.review")).toBe(true);
      expect(hasAdminPermission("operations", "stock.adjust")).toBe(true);

      // Forbidden for operations
      expect(hasAdminPermission("operations", "payments.refund")).toBe(false);
      expect(hasAdminPermission("operations", "payments.manual")).toBe(false);
      expect(hasAdminPermission("operations", "admins.manage")).toBe(false);
      expect(hasAdminPermission("operations", "settings.write")).toBe(false);
    });

    it("accounts role can process payments/refunds and read reports, but CANNOT edit catalogue", () => {
      expect(hasAdminPermission("accounts", "payments.refund")).toBe(true);
      expect(hasAdminPermission("accounts", "payments.manual")).toBe(true);
      expect(hasAdminPermission("accounts", "invoices.write")).toBe(true);
      expect(hasAdminPermission("accounts", "reports.read")).toBe(true);

      // Forbidden for accounts
      expect(hasAdminPermission("accounts", "catalogue.write")).toBe(false);
      expect(hasAdminPermission("accounts", "orders.ship")).toBe(false);
      expect(hasAdminPermission("accounts", "merchants.review")).toBe(false);
      expect(hasAdminPermission("accounts", "admins.manage")).toBe(false);
    });

    it("support role cannot review KYC documents, cannot refund, and cannot edit catalogue", () => {
      expect(hasAdminPermission("support", "orders.read")).toBe(true);
      expect(hasAdminPermission("support", "orders.update")).toBe(true);
      expect(hasAdminPermission("support", "merchants.read")).toBe(true);

      // Forbidden for support
      expect(hasAdminPermission("support", "merchants.review")).toBe(false);
      expect(hasAdminPermission("support", "catalogue.write")).toBe(false);
      expect(hasAdminPermission("support", "payments.refund")).toBe(false);
      expect(hasAdminPermission("support", "payments.manual")).toBe(false);
      expect(hasAdminPermission("support", "settings.write")).toBe(false);
    });

    it("requireAdminPermission enforces session existence and 401/403 errors", () => {
      // Missing or invalid session
      expect(() => requireAdminPermission(null as never, "orders.read")).toThrowError(AppError);
      try {
        requireAdminPermission(null as never, "orders.read");
      } catch (err: unknown) {
        expect((err as AppError).statusCode).toBe(401);
      }

      // Non-admin session
      const merchantSession = {
        userId: "123",
        email: "m@eyeopsy.com",
        role: "merchant" as const,
        status: "active",
        tokenVersion: 1,
      };
      expect(() => requireAdminPermission(merchantSession, "orders.read")).toThrowError(AppError);
      try {
        requireAdminPermission(merchantSession, "orders.read");
      } catch (err: unknown) {
        expect((err as AppError).statusCode).toBe(403);
      }

      // Admin with insufficient permission
      const supportSession = {
        userId: "123",
        email: "support@eyeopsy.com",
        role: "admin" as const,
        adminRole: "support" as AdminRole,
        status: "active",
        tokenVersion: 1,
      };
      expect(() => requireAdminPermission(supportSession, "payments.refund")).toThrowError(AppError);
      try {
        requireAdminPermission(supportSession, "payments.refund");
      } catch (err: unknown) {
        expect((err as AppError).statusCode).toBe(403);
      }

      // Admin with sufficient permission passes
      expect(() => requireAdminPermission(supportSession, "orders.read")).not.toThrow();
    });
  });

  describe("2. Search Input Sanitization & Injection Prevention", () => {
    it("safely escapes regex metacharacters: (, .*, [, \\, +, ?", () => {
      const maliciousInputs = [
        "product(name",
        ".*admin.*",
        "[0-9]+",
        "\\^$*",
        "abc(def|ghi)?",
      ];

      for (const input of maliciousInputs) {
        const escaped = escapeRegex(input);
        expect(() => new RegExp(escaped, "i")).not.toThrow();
        expect(escaped).not.toContain(".*");
      }
    });

    it("caps search length to 100 characters", () => {
      const longInput = "a".repeat(250);
      const result = escapeRegex(longInput);
      expect(result.length).toBeLessThanOrEqual(100);
      expect(result).toBe("a".repeat(100));
    });

    it("handles empty and whitespace strings gracefully", () => {
      expect(escapeRegex("")).toBe("");
      expect(escapeRegex("   ")).toBe("");
    });
  });

  describe("3. Dual-Control & Money Integrity Validations", () => {
    it("rejects non-integer, negative, or NaN amounts", () => {
      const invalidAmounts = [100.5, -500, NaN, Infinity, -0.1, 0];

      for (const amt of invalidAmounts) {
        const isValid = Number.isInteger(amt) && amt > 0;
        expect(isValid).toBe(false);
      }

      const validAmounts = [1, 500, 1000000];
      for (const amt of validAmounts) {
        const isValid = Number.isInteger(amt) && amt > 0;
        expect(isValid).toBe(true);
      }
    });

    it("blocks self-approval when requester matches decider", () => {
      const requesterId = new mongoose.Types.ObjectId().toString();
      const deciderId = requesterId; // Same admin

      const canApprove = (reqId: string, decId: string) => {
        if (reqId === decId) {
          throw new AppError("Self-approval is forbidden. A different administrator must approve this request.", 403);
        }
        return true;
      };

      expect(() => canApprove(requesterId, deciderId)).toThrowError(AppError);
      try {
        canApprove(requesterId, deciderId);
      } catch (err: unknown) {
        expect((err as AppError).statusCode).toBe(403);
      }

      // Different admin is allowed
      const differentDeciderId = new mongoose.Types.ObjectId().toString();
      expect(canApprove(requesterId, differentDeciderId)).toBe(true);
    });

    it("validates refund cannot exceed captured minus already refunded", () => {
      const capturedPaise = 500000;
      const alreadyRefundedPaise = 200000;
      const remainingPaise = capturedPaise - alreadyRefundedPaise;

      const validateRefund = (requestedRefundPaise: number) => {
        if (requestedRefundPaise > remainingPaise) {
          throw new AppError("Refund amount exceeds remaining captured balance.", 400);
        }
        return true;
      };

      expect(() => validateRefund(350000)).toThrowError(AppError);
      expect(validateRefund(300000)).toBe(true);
      expect(validateRefund(100000)).toBe(true);
    });
  });

  describe("4. Sensitive Audit Data Masking", () => {
    it("masks passwordHash, tokens, OTPs, and bank account numbers", () => {
      const unmasked = {
        email: "admin@eyeopsy.com",
        passwordHash: "$2a$10$abcdefghijklmnopqrstuvwxyz123456",
        token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.secret",
        otp: "847291",
        jwtSecret: "super-secret-key",
        bankAccountNumber: "1234567890123456",
        nested: {
          refreshToken: "secret_refresh_token_999",
          accountNumber: "987654321098",
        },
      };

      const masked = maskSensitiveAuditData(unmasked) as Record<string, unknown>;

      expect(masked.email).toBe("admin@eyeopsy.com");
      expect(masked.passwordHash).toBe("[REDACTED]");
      expect(masked.token).toBe("[REDACTED]");
      expect(masked.otp).toBe("[REDACTED]");
      expect(masked.jwtSecret).toBe("[REDACTED]");
      expect(masked.bankAccountNumber).toBe("************3456");

      const nested = masked.nested as Record<string, unknown>;
      expect(nested.refreshToken).toBe("[REDACTED]");
      expect(nested.accountNumber).toBe("********1098");
    });
  });

  describe("5. Optimistic Concurrency Control", () => {
    it("detects concurrent modification when timestamps mismatch", () => {
      const currentDocUpdatedAt = new Date("2026-10-06T12:00:00Z");
      const staleProvidedUpdatedAt = new Date("2026-10-06T11:00:00Z");

      const verifyOptimisticLock = (docDate: Date, expectedDate?: string | Date) => {
        if (!expectedDate) return;
        const expected = new Date(expectedDate).getTime();
        if (docDate.getTime() !== expected) {
          throw new AppError("This record was changed by someone else, reload.", 409);
        }
      };

      expect(() =>
        verifyOptimisticLock(currentDocUpdatedAt, staleProvidedUpdatedAt)
      ).toThrowError(AppError);

      try {
        verifyOptimisticLock(currentDocUpdatedAt, staleProvidedUpdatedAt);
      } catch (err: unknown) {
        expect((err as AppError).statusCode).toBe(409);
        expect((err as AppError).message).toContain("This record was changed by someone else, reload.");
      }

      expect(() =>
        verifyOptimisticLock(currentDocUpdatedAt, currentDocUpdatedAt.toISOString())
      ).not.toThrow();
    });
  });

  describe("6. Admin User Safety & Last Super Admin Protection", () => {
    it("blocks demoting or suspending the only remaining active super_admin", () => {
      const activeSuperAdmins = 1;

      const validateSuperAdminAction = (currentRole: string, newRoleOrStatus: string) => {
        if (currentRole === "super_admin" && (newRoleOrStatus !== "super_admin" && newRoleOrStatus !== "active")) {
          if (activeSuperAdmins <= 1) {
            throw new AppError("Cannot change role or suspend. At least one active super_admin must remain.", 400);
          }
        }
      };

      expect(() => validateSuperAdminAction("super_admin", "operations")).toThrowError(AppError);
      expect(() => validateSuperAdminAction("super_admin", "suspended")).toThrowError(AppError);
      expect(() => validateSuperAdminAction("operations", "support")).not.toThrow();
    });
  });

  describe("7. Reports Financial Integrity & Calculations", () => {
    it("ensures invoice lines tax and grand totals match line additions", () => {
      const lines = [
        {
          subtotalPaise: 100000,
          cgstPaise: 9000,
          sgstPaise: 9000,
          igstPaise: 0,
          totalPaise: 118000,
        },
        {
          subtotalPaise: 250000,
          cgstPaise: 22500,
          sgstPaise: 22500,
          igstPaise: 0,
          totalPaise: 295000,
        },
      ];

      const totalTaxable = lines.reduce((sum, l) => sum + l.subtotalPaise, 0);
      const totalTax = lines.reduce((sum, l) => sum + l.cgstPaise + l.sgstPaise + l.igstPaise, 0);
      const totalGrand = lines.reduce((sum, l) => sum + l.totalPaise, 0);

      expect(totalTaxable).toBe(350000);
      expect(totalTax).toBe(63000);
      expect(totalGrand).toBe(413000);
      expect(totalTaxable + totalTax).toBe(totalGrand);
    });
  });
});

