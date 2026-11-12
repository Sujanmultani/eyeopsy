import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Mock services
vi.mock("@/server/services/reservationExpiry", () => ({
  expireUnpaidOrders: vi.fn().mockResolvedValue({ expiredCount: 2, orderIds: ["id1", "id2"] }),
}));

vi.mock("@/server/services/quotations", () => ({
  expireQuotationsCron: vi.fn().mockResolvedValue(1),
}));

vi.mock("@/server/services/payments", () => ({
  reconcilePendingPayments: vi.fn().mockResolvedValue({ reconciledCount: 1, orderIds: ["id1"] }),
}));

const mockPing = vi.fn().mockResolvedValue({ ok: 1 });
vi.mock("@/server/lib/db", () => ({
  connectToDatabase: vi.fn().mockImplementation(async () => ({
    connection: {
      db: {
        admin: () => ({
          ping: mockPing,
        }),
      },
    },
  })),
}));

// Mock env
vi.mock("@/server/lib/env", () => ({
  env: {
    CRON_SECRET: "test-cron-secret-12345",
  },
}));

describe("Cron and Health Endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET and POST /api/cron/expire-orders", () => {
    it("should reject GET requests with missing Authorization header", async () => {
      const { GET } = await import("@/app/api/cron/expire-orders/route");
      const req = new NextRequest("http://localhost:3000/api/cron/expire-orders", {
        method: "GET",
      });

      const res = await GET(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Unauthorized");
    });

    it("should reject POST requests with invalid Bearer token", async () => {
      const { POST } = await import("@/app/api/cron/expire-orders/route");
      const req = new NextRequest("http://localhost:3000/api/cron/expire-orders", {
        method: "POST",
        headers: {
          authorization: "Bearer wrong-secret",
        },
      });

      const res = await POST(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Unauthorized");
    });

    it("should accept valid GET request and run reconcile before expireUnpaidOrders", async () => {
      const { GET } = await import("@/app/api/cron/expire-orders/route");
      const { reconcilePendingPayments } = await import("@/server/services/payments");
      const { expireUnpaidOrders } = await import("@/server/services/reservationExpiry");

      const executionOrder: string[] = [];
      vi.mocked(reconcilePendingPayments).mockImplementation(async () => {
        executionOrder.push("reconcile");
        return { reconciledCount: 1, orderIds: ["id1"] };
      });
      vi.mocked(expireUnpaidOrders).mockImplementation(async () => {
        executionOrder.push("expire");
        return { expiredCount: 0, orderIds: [] };
      });

      const req = new NextRequest("http://localhost:3000/api/cron/expire-orders", {
        method: "GET",
        headers: {
          authorization: "Bearer test-cron-secret-12345",
        },
      });

      const res = await GET(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(executionOrder).toEqual(["reconcile", "expire"]);
    });

    it("should accept valid POST request and succeed", async () => {
      const { POST } = await import("@/app/api/cron/expire-orders/route");
      const req = new NextRequest("http://localhost:3000/api/cron/expire-orders", {
        method: "POST",
        headers: {
          authorization: "Bearer test-cron-secret-12345",
        },
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
    });
  });

  describe("GET and POST /api/cron/quotations", () => {
    it("should reject requests without authorization", async () => {
      const { GET } = await import("@/app/api/cron/quotations/route");
      const req = new NextRequest("http://localhost:3000/api/cron/quotations", {
        method: "GET",
      });

      const res = await GET(req);
      expect(res.status).toBe(401);
    });

    it("should accept valid GET request and expire quotations", async () => {
      const { GET } = await import("@/app/api/cron/quotations/route");
      const req = new NextRequest("http://localhost:3000/api/cron/quotations", {
        method: "GET",
        headers: {
          authorization: "Bearer test-cron-secret-12345",
        },
      });

      const res = await GET(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.expiredQuotationsCount).toBe(1);
    });
  });

  describe("GET /api/health", () => {
    it("should return 200 ok when db ping succeeds", async () => {
      mockPing.mockResolvedValueOnce({ ok: 1 });
      const { GET } = await import("@/app/api/health/route");
      const res = await GET();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("ok");
      expect(data.database).toBe("connected");
    });

    it("should return 503 error when db ping fails", async () => {
      mockPing.mockRejectedValueOnce(new Error("Connection lost"));
      const { GET } = await import("@/app/api/health/route");
      const res = await GET();
      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.status).toBe("error");
      expect(data.database).toBe("disconnected");
    });
  });
});
