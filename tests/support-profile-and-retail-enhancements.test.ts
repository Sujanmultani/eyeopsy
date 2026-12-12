import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";

vi.mock("@/server/lib/db", () => ({
  connectToDatabase: vi.fn().mockResolvedValue({}),
}));

vi.mock("@/server/lib/rate-limit", () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 9, reset: 0 }),
  createRateLimitResponse: vi.fn(),
}));

vi.mock("@/server/lib/email", () => ({
  sendEmail: vi.fn().mockResolvedValue(undefined),
  renderBrandedEmailHtml: vi.fn().mockImplementation(({ bodyHtml }: { bodyHtml: string }) => bodyHtml),
}));

vi.mock("@/server/lib/audit", () => ({
  logAudit: vi.fn().mockResolvedValue(undefined),
}));

const mockGetServerSession = vi.fn();
vi.mock("@/server/lib/auth", () => ({
  getServerSession: () => mockGetServerSession(),
}));

import { SupportTicket } from "@/server/models/SupportTicket";
import { Merchant } from "@/server/models/Merchant";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { Order } from "@/server/models/Order";
import { Payment } from "@/server/models/Payment";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { Invoice } from "@/server/models/Invoice";
import { Shipment } from "@/server/models/Shipment";
import { Counter } from "@/server/models/Counter";

describe("Support, Profile/Verification, Retail Invoice/Stock & Order Tracking", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockGetServerSession.mockReset();
    vi.spyOn(Counter, "findOneAndUpdate").mockResolvedValue({ seq: 7 } as never);
  });

  describe("POST /api/contact", () => {
    it("creates a SupportTicket and notifies support desk for valid contact inquiry", async () => {
      const createSpy = vi
        .spyOn(SupportTicket, "create")
        .mockResolvedValue({ ticketNo: "TKT-20261212-0007" } as never);

      const { POST } = await import("@/app/api/contact/route");
      const req = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Dr. Patel",
          businessName: "Vision Optics",
          email: "patel@visionoptics.in",
          phone: "9876543210",
          message: "Interested in LENZGLOW PEARL bulk pricing for 200 bottles.",
        }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.ticketNo).toMatch(/^TKT-\d{8}-0007$/);
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          source: "contact_form",
          contactEmail: "patel@visionoptics.in",
          status: "OPEN",
        })
      );
    });

    it("rejects invalid contact form payload with 400", async () => {
      const { POST } = await import("@/app/api/contact/route");
      const req = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "A",
          email: "not-an-email",
          message: "hi",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });

  describe("GET & POST /api/merchant/support", () => {
    it("blocks unauthenticated users with 401", async () => {
      mockGetServerSession.mockResolvedValue(null);
      const { GET } = await import("@/app/api/merchant/support/route");

      const res = await GET(new NextRequest("http://localhost:3000/api/merchant/support"));
      expect(res.status).toBe(401);
    });

    it("creates and lists real merchant support tickets", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const merchantId = new mongoose.Types.ObjectId();

      mockGetServerSession.mockResolvedValue({ userId, role: "merchant", email: "m@eye.in" });
      vi.spyOn(Merchant, "findOne").mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          _id: merchantId,
          businessName: "Surat Optics",
          businessEmail: "m@eye.in",
          mobile: "9876543210",
          merchantCode: "EOP-MER-00001",
          authorizedPerson: { fullName: "Sujan" },
        }),
      } as never);

      const createdTicket = {
        _id: new mongoose.Types.ObjectId(),
        ticketNo: "TKT-20261212-0007",
        subject: "Need GST address update",
        category: "Profile Update Request",
        status: "OPEN",
        orderNo: undefined,
        message: "Please update our branch street address.",
        lastReply: "Your request has been assigned to an Optical Account Manager.",
        createdAt: new Date(),
      };
      vi.spyOn(SupportTicket, "create").mockResolvedValue(createdTicket as never);

      const { POST } = await import("@/app/api/merchant/support/route");
      const req = new NextRequest("http://localhost:3000/api/merchant/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "Profile Update Request",
          subject: "Need GST address update",
          message: "Please update our branch street address.",
        }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(res.status).toBe(201);
      expect(data.ticket.ticketNo).toBe("TKT-20261212-0007");
    });
  });

  describe("GET /api/merchant/verification", () => {
    it("returns actual merchant KYC fields and uploaded MerchantDocuments", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const merchantId = new mongoose.Types.ObjectId();

      mockGetServerSession.mockResolvedValue({ userId, role: "merchant", email: "kyc@eye.in" });
      vi.spyOn(Merchant, "findOne").mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          _id: merchantId,
          applicationId: "EOP-APP-20261212-0001",
          merchantCode: "EOP-MER-00010",
          businessName: "Kiran Eye Care",
          businessType: "Optical Shop",
          businessEmail: "kyc@eye.in",
          mobile: "9988776655",
          pan: "ABCDE1234F",
          gstin: undefined,
          status: "approved",
          createdAt: new Date(),
        }),
      } as never);

      vi.spyOn(MerchantDocument, "find").mockReturnValue({
        select: vi.fn().mockReturnValue({
          sort: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue([
              {
                _id: new mongoose.Types.ObjectId(),
                type: "identity_pan",
                mimeType: "application/pdf",
                size: 102400,
                status: "approved",
                createdAt: new Date(),
              },
              {
                _id: new mongoose.Types.ObjectId(),
                type: "udyam",
                mimeType: "application/pdf",
                size: 204800,
                status: "approved",
                createdAt: new Date(),
              },
            ]),
          }),
        }),
      } as never);

      const { GET } = await import("@/app/api/merchant/verification/route");
      const res = await GET(new NextRequest("http://localhost:3000/api/merchant/verification"));
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.merchant.pan).toBe("ABCDE1234F");
      expect(data.merchant.gstin).toBeNull();
      expect(data.documents).toHaveLength(2);
    });
  });

  describe("Retail Payment Verification: Stock Deduction & Auto-Invoice", () => {
    it("deducts stock when StockSummary exists and creates GST invoice for retail order", async () => {
      process.env.RAZORPAY_KEY_SECRET = "test_rzp_secret_key";
      const orderId = new mongoose.Types.ObjectId();
      const productId = new mongoose.Types.ObjectId();
      const rzpOrderId = "order_RzpTest123";
      const rzpPaymentId = "pay_RzpTest456";
      const sig = crypto
        .createHmac("sha256", "test_rzp_secret_key")
        .update(`${rzpOrderId}|${rzpPaymentId}`)
        .digest("hex");

      const mockOrderDoc = {
        _id: orderId,
        orderNo: "EOP-RET-20261212-0007",
        orderType: "retail",
        source: "website_retail",
        paymentStatus: "unpaid",
        status: "pending_payment",
        paymentMethod: "online",
        razorpayOrderId: rzpOrderId,
        grandTotalPaise: 9900,
        subtotalPaise: 9900,
        discountPaise: 0,
        shippingPaise: 0,
        customer: {
          name: "Asha Mehta",
          email: "asha@example.com",
          phone: "9876543210",
        },
        shippingAddress: {
          line1: "10 Ring Road",
          city: "Surat",
          state: "Gujarat",
          pin: "394160",
        },
        lines: [
          {
            productId,
            variantSku: "LZG-PEARL-50ML",
            name: "LENZGLOW™ PEARL Spectacle Lens Cleaner",
            sku: "LZG-PEARL-50ML",
            hsn: "3402 90 99",
            qty: 1,
            unitPricePaise: 9900,
            gstRatePercent: 18,
            lineSubtotalPaise: 9900,
            lineGstPaise: 1510,
            lineTotalPaise: 9900,
          },
        ],
        statusHistory: [] as Array<{ status: string; at: Date; by: string; note?: string }>,
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Order, "findById").mockResolvedValue(mockOrderDoc as never);
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      vi.spyOn(StockLedger, "findOne").mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      } as never);
      const stockUpdateSpy = vi
        .spyOn(StockSummary, "findOneAndUpdate")
        .mockResolvedValue({ available: 49 } as never);
      const ledgerCreateSpy = vi
        .spyOn(StockLedger, "create")
        .mockResolvedValue({} as never);
      vi.spyOn(Invoice, "findOne").mockResolvedValue(null as never);
      const invId = new mongoose.Types.ObjectId();
      vi.spyOn(Invoice, "create").mockResolvedValue([
        { _id: invId, invoiceNo: "EOP/2026-27/00007" },
      ] as never);

      const { POST } = await import("@/app/api/orders/retail/verify/route");
      const req = new NextRequest("http://localhost:3000/api/orders/retail/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderId.toString(),
          razorpayOrderId: rzpOrderId,
          razorpayPaymentId: rzpPaymentId,
          razorpaySignature: sig,
        }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.order.status).toBe("confirmed");
      expect(data.invoice).toEqual({
        id: invId.toString(),
        invoiceNo: "EOP/2026-27/00007",
      });
      expect(stockUpdateSpy).toHaveBeenCalledTimes(1);
      expect(ledgerCreateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "sale",
          qty: -1,
          variantSku: "LZG-PEARL-50ML",
        })
      );
    });
  });

  describe("GET /api/orders/track", () => {
    it("requires orderNo and email when unauthenticated", async () => {
      mockGetServerSession.mockResolvedValue(null);
      const { GET } = await import("@/app/api/orders/track/route");
      const req = new NextRequest("http://localhost:3000/api/orders/track");

      const res = await GET(req);
      expect(res.status).toBe(400);
    });

    it("returns tracked order with invoice and shipment for matching orderNo + email", async () => {
      mockGetServerSession.mockResolvedValue(null);
      const orderId = new mongoose.Types.ObjectId();
      const invId = new mongoose.Types.ObjectId();

      vi.spyOn(Order, "find").mockReturnValue({
        sort: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue([
              {
                _id: orderId,
                orderNo: "EOP-RET-20261212-0007",
                orderType: "retail",
                status: "shipped",
                paymentStatus: "paid",
                grandTotalPaise: 9900,
                lines: [
                  {
                    name: "LENZGLOW™ PEARL",
                    variantSku: "LZG-PEARL-50ML",
                    qty: 1,
                    unitPricePaise: 9900,
                    lineTotalPaise: 9900,
                  },
                ],
                customer: { name: "Asha", email: "asha@example.com" },
                shippingAddress: { line1: "10 Ring Rd", city: "Surat", state: "Gujarat", pin: "394160" },
                statusHistory: [],
                createdAt: new Date(),
              },
            ]),
          }),
        }),
      } as never);

      vi.spyOn(Invoice, "find").mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([
            { _id: invId, invoiceNo: "EOP/2026-27/00007", orderId },
          ]),
        }),
      } as never);

      vi.spyOn(Shipment, "find").mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([
            { orderId, courier: "BlueDart", awb: "BD123456", status: "shipped" },
          ]),
        }),
      } as never);

      const { GET } = await import("@/app/api/orders/track/route");
      const req = new NextRequest(
        "http://localhost:3000/api/orders/track?orderNo=EOP-RET-20261212-0007&email=asha@example.com"
      );

      const res = await GET(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.orders).toHaveLength(1);
      expect(data.orders[0].invoice.invoiceNo).toBe("EOP/2026-27/00007");
      expect(data.orders[0].shipment.awb).toBe("BD123456");
    });
  });
});
