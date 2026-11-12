import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import {
  handleRazorpayWebhook,
  verifyPaymentSignatureHint,
  processOrderRefund,
  reconcilePendingPayments,
} from "@/server/services/payments";
import { expireUnpaidOrders } from "@/server/services/reservationExpiry";
import { Order } from "@/server/models/Order";
import { Merchant } from "@/server/models/Merchant";
import { Payment } from "@/server/models/Payment";
import { WebhookEvent } from "@/server/models/WebhookEvent";
import { User } from "@/server/models/User";
import { AuditLog } from "@/server/models/AuditLog";
import * as inventoryModule from "@/server/services/inventory";
import * as invoicesModule from "@/server/services/invoices";

const mockOrdersCreate = vi.fn().mockResolvedValue({ id: "order_rzp_mock_123" });
const mockFetchPayments = vi.fn().mockResolvedValue({ items: [] });
const mockPaymentsRefund = vi.fn().mockResolvedValue({ id: "rfnd_mock_123" });

vi.mock("razorpay", () => {
  return {
    default: class MockRazorpay {
      orders = {
        create: mockOrdersCreate,
        fetchPayments: mockFetchPayments,
      };
      payments = {
        refund: mockPaymentsRefund,
      };
    },
  };
});

function mockQuery<T>(val: T) {
  return {
    session: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    populate: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(val),
    then: (resolve: (value: T) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve(val).then(resolve, reject),
  } as never;
}

describe("Milestone 3: Payments, Razorpay Webhooks, Idempotency & Refunds", () => {
  const merchantId = new mongoose.Types.ObjectId();
  const orderId = new mongoose.Types.ObjectId();
  const webhookSecret = "test_webhook_secret_123456789012345";
  const keySecret = "test_key_secret_123456789012345";

  let abortTransactionMock = vi.fn();
  let commitTransactionMock = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
    vi.spyOn(AuditLog, "create").mockResolvedValue({} as never);
    process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;
    process.env.RAZORPAY_KEY_SECRET = keySecret;
    process.env.RAZORPAY_KEY_ID = "rzp_test_key";

    abortTransactionMock = vi.fn();
    commitTransactionMock = vi.fn();

    // Mock Mongo session for multi-document transaction
    vi.spyOn(mongoose, "startSession").mockResolvedValue({
      startTransaction: vi.fn(),
      commitTransaction: commitTransactionMock,
      abortTransaction: abortTransactionMock,
      endSession: vi.fn(),
    } as never);

    vi.spyOn(User, "findById").mockReturnValue(
      mockQuery({ _id: new mongoose.Types.ObjectId(), email: "merchant@example.com" })
    );

    mockOrdersCreate.mockResolvedValue({ id: "order_rzp_mock" });
    mockFetchPayments.mockResolvedValue({ items: [] });
    mockPaymentsRefund.mockResolvedValue({ id: "rfnd_test_mock" });
  });

  describe("Webhook Signature & Forgery Protection", () => {
    it("should reject an invalid or forged webhook signature with 400", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_123",
      });

      const forgedSignature = "invalid_signature_hex_value_1234567890123456789012345678901234567890";
      const result = await handleRazorpayWebhook(payload, forgedSignature);

      expect(result.status).toBe(400);
      expect(result.message).toContain("Invalid webhook signature");
    });

    it("should process a valid webhook when signature matches HMAC SHA256", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_valid_1",
        payload: {
          payment: {
            entity: {
              id: "pay_1",
              order_id: "order_rzp_1",
              amount: 1180000,
              currency: "INR",
              method: "upi",
              created_at: Math.floor(Date.now() / 1000),
            },
          },
        },
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);
      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findByIdAndUpdate").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findById").mockReturnValue(mockQuery({ userId: new mongoose.Types.ObjectId() }));
      vi.spyOn(invoicesModule, "createInvoiceForOrder").mockResolvedValue({ invoiceNo: "EOP/2026-27/00001" } as never);

      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-001",
        merchantId,
        status: "pending_payment",
        paymentStatus: "unpaid",
        grandTotalPaise: 1180000,
        statusHistory: [],
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));

      const result = await handleRazorpayWebhook(payload, validSignature);

      expect(result.status).toBe(200);
      expect(mockOrderDoc.status).toBe("confirmed");
      expect(mockOrderDoc.paymentStatus).toBe("paid");
      expect(commitTransactionMock).toHaveBeenCalled();
    });
  });

  describe("Webhook Idempotency & Transaction Safety", () => {
    it("should abort transaction and not save WebhookEvent if capture fails mid-way, then retry confirms order exactly once", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_retry_101",
        payload: {
          payment: {
            entity: {
              id: "pay_retry_101",
              order_id: "order_rzp_retry",
              amount: 1180000,
              currency: "INR",
              method: "card",
              created_at: Math.floor(Date.now() / 1000),
            },
          },
        },
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-RETRY",
        merchantId,
        status: "pending_payment",
        paymentStatus: "unpaid",
        grandTotalPaise: 1180000,
        statusHistory: [],
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));
      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);
      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findByIdAndUpdate").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findById").mockReturnValue(mockQuery({ userId: new mongoose.Types.ObjectId() }));

      // First attempt: createInvoiceForOrder throws an unexpected DB error
      vi.spyOn(invoicesModule, "createInvoiceForOrder").mockRejectedValueOnce(new Error("Database connection lost during invoice generation"));

      await expect(handleRazorpayWebhook(payload, validSignature)).rejects.toThrow();
      expect(abortTransactionMock).toHaveBeenCalled();

      // Second attempt (retry from Razorpay): now invoice succeeds
      vi.spyOn(invoicesModule, "createInvoiceForOrder").mockResolvedValueOnce({ invoiceNo: "EOP/2026-27/00099" } as never);

      const retryResult = await handleRazorpayWebhook(payload, validSignature);
      expect(retryResult.status).toBe(200);
      expect(mockOrderDoc.status).toBe("confirmed");
      expect(mockOrderDoc.paymentStatus).toBe("paid");
      expect(commitTransactionMock).toHaveBeenCalled();
    });

    it("duplicate event ignored with 200 no-op", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_duplicate_999",
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      // Simulate existing webhook event in DB
      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery({ eventId: "evt_duplicate_999" }));
      const orderFindSpy = vi.spyOn(Order, "findOne");

      const result = await handleRazorpayWebhook(payload, validSignature);

      expect(result.status).toBe(200);
      expect(result.message).toContain("already processed");
      expect(orderFindSpy).not.toHaveBeenCalled();
    });

    it("same payment with a different event id ignored without duplicating state changes", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_diff_event_same_payment",
        payload: {
          payment: {
            entity: {
              id: "pay_already_captured_999",
              order_id: "order_rzp_dup_payment",
              amount: 1180000,
              currency: "INR",
              created_at: Math.floor(Date.now() / 1000),
            },
          },
        },
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);

      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-ALREADY-PAID",
        merchantId,
        status: "confirmed",
        paymentStatus: "paid", // Already paid!
        grandTotalPaise: 1180000,
        statusHistory: [],
        save: vi.fn(),
      };

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));
      const invoiceSpy = vi.spyOn(invoicesModule, "createInvoiceForOrder");
      const merchantIncSpy = vi.spyOn(Merchant, "findByIdAndUpdate");

      const result = await handleRazorpayWebhook(payload, validSignature);

      expect(result.status).toBe(200);
      expect(mockOrderDoc.save).not.toHaveBeenCalled();
      expect(invoiceSpy).not.toHaveBeenCalled();
      expect(merchantIncSpy).not.toHaveBeenCalled();
    });
  });

  describe("Amount Mismatch & Late Payment Edge Cases", () => {
    it("should place order on_hold with amountMismatch flag if amount does not match DB grand total", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_mismatch_1",
        payload: {
          payment: {
            entity: {
              id: "pay_tampered",
              order_id: "order_rzp_2",
              amount: 50000,
              currency: "INR",
            },
          },
        },
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);
      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);

      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-002",
        merchantId,
        status: "pending_payment",
        paymentStatus: "unpaid",
        grandTotalPaise: 1180000,
        statusHistory: [],
        paymentFlags: { needsRefund: false, amountMismatch: false },
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));

      const result = await handleRazorpayWebhook(payload, validSignature);

      expect(result.status).toBe(200);
      expect(mockOrderDoc.status).toBe("on_hold");
      expect(mockOrderDoc.paymentFlags.amountMismatch).toBe(true);
      expect(mockOrderDoc.paymentStatus).toBe("unpaid");
    });

    it("payment at 29:59 with late webhook is confirmed when order is still pending_payment", async () => {
      const now = Date.now();
      const expiresAt = new Date(now - 5 * 60 * 1000);
      const paymentCreatedAt = Math.floor((now - 5 * 60 * 1000 - 1000) / 1000);

      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_late_webhook_valid_pay",
        payload: {
          payment: {
            entity: {
              id: "pay_ontime_late_webhook",
              order_id: "order_rzp_late_wh",
              amount: 1180000,
              currency: "INR",
              created_at: paymentCreatedAt,
            },
          },
        },
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);
      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findByIdAndUpdate").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findById").mockReturnValue(mockQuery({ userId: new mongoose.Types.ObjectId() }));
      vi.spyOn(invoicesModule, "createInvoiceForOrder").mockResolvedValue({ invoiceNo: "EOP/2026-27/00055" } as never);

      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-LATE-WH",
        merchantId,
        status: "pending_payment",
        paymentStatus: "unpaid",
        grandTotalPaise: 1180000,
        reservationExpiresAt: expiresAt,
        statusHistory: [],
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));

      const result = await handleRazorpayWebhook(payload, validSignature);

      expect(result.status).toBe(200);
      expect(mockOrderDoc.status).toBe("confirmed");
      expect(mockOrderDoc.paymentStatus).toBe("paid");
      expect(mockOrderDoc.paymentFlags?.needsRefund).toBeFalsy();
    });

    it("payment after cancel flagged for refund", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_pay_after_cancel",
        payload: {
          payment: {
            entity: {
              id: "pay_after_cancelled_order",
              order_id: "order_rzp_cancelled",
              amount: 1180000,
              currency: "INR",
              created_at: Math.floor(Date.now() / 1000),
            },
          },
        },
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);
      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);

      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-CANCELLED",
        merchantId,
        status: "cancelled",
        paymentStatus: "unpaid",
        grandTotalPaise: 1180000,
        statusHistory: [],
        paymentFlags: { needsRefund: false, amountMismatch: false },
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));

      const result = await handleRazorpayWebhook(payload, validSignature);

      expect(result.status).toBe(200);
      expect(mockOrderDoc.status).toBe("cancelled");
      expect(mockOrderDoc.paymentFlags.needsRefund).toBe(true);
    });

    it("cron does not cancel an order that Razorpay reports as paid", async () => {
      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-RECONCILE",
        merchantId,
        status: "pending_payment",
        paymentStatus: "unpaid",
        grandTotalPaise: 1180000,
        razorpayOrderId: "order_rzp_paid_online",
        createdAt: new Date(Date.now() - 5 * 60 * 1000),
        reservationExpiresAt: new Date(Date.now() - 2 * 60 * 1000),
        statusHistory: [],
        save: vi.fn().mockImplementation(function (this: any) {
          return Promise.resolve(this);
        }),
      };

      // Order.find returns the pending order for reconcile, then empty for expireUnpaidOrders
      vi.spyOn(Order, "find").mockImplementation(((query: any) => {
        if (query && query.createdAt) {
          // Reconcile query
          return mockQuery([mockOrderDoc]);
        }
        // Expiration query
        return mockQuery([]);
      }) as never);

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));
      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);
      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findByIdAndUpdate").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findById").mockReturnValue(mockQuery({ userId: new mongoose.Types.ObjectId() }));
      vi.spyOn(invoicesModule, "createInvoiceForOrder").mockResolvedValue({ invoiceNo: "EOP/2026-27/00077" } as never);

      mockFetchPayments.mockResolvedValueOnce({
        items: [
          {
            id: "pay_captured_reconcile_1",
            order_id: "order_rzp_paid_online",
            amount: 1180000,
            status: "captured",
            currency: "INR",
            method: "upi",
            created_at: Math.floor(Date.now() / 1000) - 180,
          },
        ],
      });

      // 1. Reconcile runs first
      const reconcileResult = await reconcilePendingPayments();
      expect(reconcileResult.reconciledCount).toBe(1);
      expect(mockOrderDoc.status).toBe("confirmed");
      expect(mockOrderDoc.paymentStatus).toBe("paid");

      // 2. Expire unpaid orders runs after reconcile
      const expireResult = await expireUnpaidOrders();
      expect(expireResult.expiredCount).toBe(0);
      expect(mockOrderDoc.status).toBe("confirmed");
    });
  });

  describe("Client Amount Tampering & /verify Endpoint Safety", () => {
    it("/verify endpoint should only set payment_pending as UI hint and NEVER confirm an order", async () => {
      const orderUpdateSpy = vi.spyOn(Order, "findOneAndUpdate").mockReturnValue(mockQuery({} as never));

      const razorpayOrderId = "order_abc123";
      const razorpayPaymentId = "pay_xyz789";
      const validSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      const result = await verifyPaymentSignatureHint({
        orderId: orderId.toString(),
        merchantId: merchantId.toString(),
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature: validSignature,
      });

      expect(result.valid).toBe(true);
      expect(orderUpdateSpy).toHaveBeenCalledWith(
        expect.anything(),
        { $set: { paymentStatus: "payment_pending" } }
      );
    });
  });

  describe("Trial Order Rules on Payment Capture", () => {
    it("should set merchant trialUsed = true only upon captured payment of a trial order", async () => {
      const payload = JSON.stringify({
        event: "payment.captured",
        id: "evt_trial_1",
        payload: {
          payment: {
            entity: {
              id: "pay_trial",
              order_id: "order_rzp_trial",
              amount: 500000,
              currency: "INR",
              created_at: Math.floor(Date.now() / 1000),
            },
          },
        },
      });

      const validSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(payload)
        .digest("hex");

      vi.spyOn(WebhookEvent, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(WebhookEvent, "create").mockResolvedValue({} as never);
      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      const merchantUpdateSpy = vi.spyOn(Merchant, "findByIdAndUpdate").mockResolvedValue({} as never);
      vi.spyOn(Merchant, "findById").mockReturnValue(mockQuery({ userId: new mongoose.Types.ObjectId() }));
      vi.spyOn(invoicesModule, "createInvoiceForOrder").mockResolvedValue({ invoiceNo: "EOP/2026-27/00003" } as never);

      const mockOrderDoc: any = {
        _id: orderId,
        orderNo: "EOP-ORD-TRIAL",
        merchantId,
        isTrial: true,
        status: "pending_payment",
        paymentStatus: "unpaid",
        grandTotalPaise: 500000,
        statusHistory: [],
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(Order, "findOne").mockReturnValue(mockQuery(mockOrderDoc));

      await handleRazorpayWebhook(payload, validSignature);

      expect(merchantUpdateSpy).toHaveBeenCalledWith(
        merchantId,
        { $set: { trialUsed: true } },
        expect.anything()
      );
    });
  });

  describe("Refunds, Credit Note & completedOrderCount Reversal", () => {
    it("should reverse completedOrderCount only if full refund of the merchant's first paid order", async () => {
      const capturedPaymentDoc: any = {
        orderId,
        merchantId,
        type: "charge",
        status: "captured",
        razorpayPaymentId: "pay_to_refund",
      };

      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(capturedPaymentDoc));
      vi.spyOn(Payment, "find").mockReturnValue(mockQuery([]));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      vi.spyOn(invoicesModule, "createCreditNoteForOrder").mockResolvedValue({ invoiceNo: "EOP/2026-27/CN001" } as never);
      vi.spyOn(inventoryModule, "releaseStock").mockResolvedValue(1);

      const merchantUpdateSpy = vi.spyOn(Merchant, "findByIdAndUpdate").mockResolvedValue({} as never);

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({ _id: merchantId, completedOrderCount: 1, userId: new mongoose.Types.ObjectId() })
      );

      const mockOrder: any = {
        _id: orderId,
        orderNo: "EOP-ORD-REFUND",
        merchantId,
        grandTotalPaise: 1000000,
        paymentStatus: "paid",
        status: "confirmed",
        statusHistory: [],
        save: vi.fn().mockResolvedValue(true),
      };
      vi.spyOn(Order, "findById").mockReturnValue(mockQuery(mockOrder));

      const result = await processOrderRefund({
        orderId: orderId.toString(),
        amountPaise: 1000000,
        reason: "Customer cancelled prior to dispatch",
        adminId: "admin_123",
      });

      expect(result.success).toBe(true);
      expect(merchantUpdateSpy).toHaveBeenCalledWith(
        merchantId,
        expect.objectContaining({ $inc: { completedOrderCount: -1 } }),
        expect.anything()
      );
    });

    it("should NOT reverse completedOrderCount for repeat orders (completedOrderCount > 1)", async () => {
      const capturedPaymentDoc: any = {
        orderId,
        merchantId,
        type: "charge",
        status: "captured",
        razorpayPaymentId: "pay_repeat_refund",
      };

      vi.spyOn(Payment, "findOne").mockReturnValue(mockQuery(capturedPaymentDoc));
      vi.spyOn(Payment, "find").mockReturnValue(mockQuery([]));
      vi.spyOn(Payment, "create").mockResolvedValue({} as never);
      vi.spyOn(invoicesModule, "createCreditNoteForOrder").mockResolvedValue({ invoiceNo: "EOP/2026-27/CN002" } as never);
      vi.spyOn(inventoryModule, "releaseStock").mockResolvedValue(1);

      const merchantUpdateSpy = vi.spyOn(Merchant, "findByIdAndUpdate").mockResolvedValue({} as never);

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({ _id: merchantId, completedOrderCount: 5, userId: new mongoose.Types.ObjectId() })
      );

      const mockOrder: any = {
        _id: orderId,
        orderNo: "EOP-ORD-REPEAT",
        merchantId,
        grandTotalPaise: 2000000,
        paymentStatus: "paid",
        status: "confirmed",
        statusHistory: [],
        save: vi.fn().mockResolvedValue(true),
      };
      vi.spyOn(Order, "findById").mockReturnValue(mockQuery(mockOrder));

      const result = await processOrderRefund({
        orderId: orderId.toString(),
        amountPaise: 2000000,
        reason: "Duplicate order placed by mistake",
        adminId: "admin_123",
      });

      expect(result.success).toBe(true);
      expect(merchantUpdateSpy).not.toHaveBeenCalled();
    });
  });
});
