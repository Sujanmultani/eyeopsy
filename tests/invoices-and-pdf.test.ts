import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import {
  numberToWordsIndian,
  paiseToWords,
  formatPaise,
} from "@/server/lib/indianCurrency";
import { getFinancialYear, generateInvoiceNumber } from "@/server/lib/counter";
import { createInvoiceForOrder, getInvoiceById } from "@/server/services/invoices";
import { generateInvoicePdf } from "@/server/services/pdf";
import { Invoice } from "@/server/models/Invoice";
import { Merchant } from "@/server/models/Merchant";
import { Counter } from "@/server/models/Counter";
import { IOrder } from "@/server/models/Order";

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

describe("Milestone 3: Invoices, PDF Generation & Indian Financial Year Numbering", () => {
  const merchantIdA = new mongoose.Types.ObjectId();
  const merchantIdB = new mongoose.Types.ObjectId();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
    process.env.SELLER_NAME = "EYEOPSY OPTICALS PRIVATE LIMITED";
    process.env.SELLER_GSTIN = "29AAAAA0000A1Z5";
    process.env.SELLER_ADDRESS = "123 Commercial Street, Bangalore, Karnataka";
    process.env.SELLER_STATE = "Karnataka";
    process.env.SELLER_STATE_CODE = "29";
    process.env.INVOICE_PREFIX = "EOP";
  });

  describe("Indian Number to Words & Currency Formatting", () => {
    it("should correctly convert standard numbers to words in the Indian numbering system", () => {
      expect(numberToWordsIndian(0)).toBe("Zero");
      expect(numberToWordsIndian(1)).toBe("One");
      expect(numberToWordsIndian(100)).toBe("One Hundred");
      expect(numberToWordsIndian(1000)).toBe("One Thousand");
      expect(numberToWordsIndian(100000)).toBe("One Lakh");
      expect(numberToWordsIndian(10000000)).toBe("One Crore");
      expect(numberToWordsIndian(123456)).toBe(
        "One Lakh Twenty Three Thousand Four Hundred Fifty Six"
      );
    });

    it("should correctly convert paise amounts into formal Indian currency words", () => {
      // 1,23,456.00 INR -> 12345600 paise
      expect(paiseToWords(12345600)).toBe(
        "One Lakh Twenty Three Thousand Four Hundred Fifty Six Rupees Only"
      );

      // 1,23,456.75 INR -> 12345675 paise
      expect(paiseToWords(12345675)).toBe(
        "One Lakh Twenty Three Thousand Four Hundred Fifty Six Rupees and Seventy Five Paise Only"
      );

      // 50 paise only
      expect(paiseToWords(50)).toBe("Fifty Paise Only");

      // 1 Rupee only
      expect(paiseToWords(100)).toBe("One Rupee Only");
    });

    it("should format paise into standard Indian rupee currency strings", () => {
      expect(formatPaise(12345600)).toBe("₹ 1,23,456.00");
      expect(formatPaise(50000)).toBe("₹ 500.00");
      expect(formatPaise(1000000000)).toBe("₹ 1,00,00,000.00");
    });
  });

  describe("Financial Year Logic & Concurrency", () => {
    it("should correctly calculate financial year across the April 1 boundary", () => {
      // March 31, 2026 -> FY 2025-26
      const march31 = new Date(2026, 2, 31, 23, 59);
      expect(getFinancialYear(march31)).toBe("2025-26");

      // April 1, 2026 -> FY 2026-27 (resets on 1 April)
      const april1 = new Date(2026, 3, 1, 0, 1);
      expect(getFinancialYear(april1)).toBe("2026-27");

      // October 4, 2026 -> FY 2026-27
      const oct4 = new Date(2026, 9, 4);
      expect(getFinancialYear(oct4)).toBe("2026-27");

      // January 15, 2027 -> FY 2026-27
      const jan15 = new Date(2027, 0, 15);
      expect(getFinancialYear(jan15)).toBe("2026-27");
    });

    it("should generate atomic Indian FY invoice numbers like EOP/2026-27/00001", async () => {
      let seq = 0;
      (vi.spyOn(Counter, "findOneAndUpdate") as any).mockImplementation(async () => {
        seq++;
        return { seq };
      });

      const date = new Date(2026, 9, 4);
      const invoiceNo1 = await generateInvoiceNumber("EOP", undefined, date);
      const invoiceNo2 = await generateInvoiceNumber("EOP", undefined, date);

      expect(invoiceNo1).toBe("EOP/2026-27/00001");
      expect(invoiceNo2).toBe("EOP/2026-27/00002");
    });
  });

  describe("Tax Invoice vs Regular Invoice & Intra-state vs Inter-state GST", () => {
    it("should split into CGST + SGST for intra-state (same state as seller)", async () => {
      // Seller is Karnataka. Buyer is Karnataka.
      vi.spyOn(Invoice, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Counter, "findOneAndUpdate").mockResolvedValue({ seq: 1 } as never);

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          businessName: "Bangalore Optical Centre",
          gstin: "29BBBBB1111B1Z1",
          address: { line1: "MG Road", city: "Bangalore", state: "Karnataka", pin: "560001" },
        })
      );

      let savedInvoice: any = null;
      vi.spyOn(Invoice, "create").mockImplementation(async (docs: any) => {
        savedInvoice = docs[0];
        return docs;
      });

      const sampleOrder: Partial<IOrder> = {
        _id: new mongoose.Types.ObjectId(),
        orderNo: "EOP-ORD-20261004-0001",
        merchantId: merchantIdA,
        subtotalPaise: 1000000, // Rs 10,000
        discountPaise: 0,
        gstPaise: 180000, // 18% = Rs 1,800
        shippingPaise: 0,
        grandTotalPaise: 1180000,
        shippingAddress: { line1: "MG Road", city: "Bangalore", state: "Karnataka", pin: "560001" },
        lines: [
          {
            productId: new mongoose.Types.ObjectId(),
            variantSku: "LENZ-100",
            name: "LenzGlow 100ml",
            sku: "LENZ-100",
            hsn: "3402",
            qty: 50,
            unitPricePaise: 20000,
            gstRatePercent: 18,
            lineSubtotalPaise: 1000000,
            lineGstPaise: 180000,
            lineTotalPaise: 1180000,
          },
        ],
      };

      const invoice = await createInvoiceForOrder(sampleOrder as IOrder);
      expect(invoice).toBeDefined();

      expect(savedInvoice.immutableSnapshot.cgstTotalPaise).toBe(90000); // 9%
      expect(savedInvoice.immutableSnapshot.sgstTotalPaise).toBe(90000); // 9%
      expect(savedInvoice.immutableSnapshot.igstTotalPaise).toBe(0);
      expect(savedInvoice.immutableSnapshot.grandTotalPaise).toBe(1180000);
      expect(savedInvoice.immutableSnapshot.amountInWords).toBe("Eleven Thousand Eight Hundred Rupees Only");
    });

    it("should charge IGST for inter-state transactions (different state from seller)", async () => {
      // Seller is Karnataka. Buyer is Maharashtra.
      vi.spyOn(Invoice, "findOne").mockReturnValue(mockQuery(null));
      vi.spyOn(Counter, "findOneAndUpdate").mockResolvedValue({ seq: 2 } as never);

      vi.spyOn(Merchant, "findById").mockReturnValue(
        mockQuery({
          _id: merchantIdA,
          businessName: "Mumbai Vision Care",
          gstin: "27CCCCC2222C1Z2",
          address: { line1: "Bandra", city: "Mumbai", state: "Maharashtra", pin: "400050" },
        })
      );

      let savedInvoice: any = null;
      vi.spyOn(Invoice, "create").mockImplementation(async (docs: any) => {
        savedInvoice = docs[0];
        return docs;
      });

      const sampleOrder: Partial<IOrder> = {
        _id: new mongoose.Types.ObjectId(),
        orderNo: "EOP-ORD-20261004-0002",
        merchantId: merchantIdA,
        subtotalPaise: 2000000, // Rs 20,000
        discountPaise: 0,
        gstPaise: 360000, // 18% = Rs 3,600
        shippingPaise: 0,
        grandTotalPaise: 2360000,
        shippingAddress: { line1: "Bandra", city: "Mumbai", state: "Maharashtra", pin: "400050" },
        lines: [
          {
            productId: new mongoose.Types.ObjectId(),
            variantSku: "LENZ-200",
            name: "LenzGlow 200ml",
            sku: "LENZ-200",
            hsn: "3402",
            qty: 100,
            unitPricePaise: 20000,
            gstRatePercent: 18,
            lineSubtotalPaise: 2000000,
            lineGstPaise: 360000,
            lineTotalPaise: 2360000,
          },
        ],
      };

      await createInvoiceForOrder(sampleOrder as IOrder);

      expect(savedInvoice.immutableSnapshot.cgstTotalPaise).toBe(0);
      expect(savedInvoice.immutableSnapshot.sgstTotalPaise).toBe(0);
      expect(savedInvoice.immutableSnapshot.igstTotalPaise).toBe(360000);
      expect(savedInvoice.immutableSnapshot.grandTotalPaise).toBe(2360000);
    });
  });

  describe("PDFKit Invoice Generation", () => {
    it("should generate a valid PDF buffer strictly from the stored immutable snapshot", async () => {
      const mockInvoice = {
        invoiceNo: "EOP/2026-27/00001",
        type: "invoice",
        createdAt: new Date(),
        immutableSnapshot: {
          seller: {
            name: "EYEOPSY OPTICALS PRIVATE LIMITED",
            gstin: "29AAAAA0000A1Z5",
            address: "123 Commercial Street, Bangalore",
            state: "Karnataka",
            stateCode: "29",
          },
          buyer: {
            name: "Bangalore Optical Centre",
            companyName: "Bangalore Optical Centre",
            gstin: "29BBBBB1111B1Z1",
            address: "MG Road, Bangalore - 560001",
            state: "Karnataka",
          },
          placeOfSupply: "Karnataka",
          lines: [
            {
              variantSku: "LENZ-100",
              name: "LenzGlow Lens Cleaner",
              hsn: "3402",
              qty: 50,
              ratePaise: 20000,
              taxableValuePaise: 1000000,
              gstRatePercent: 18,
              cgstPaise: 90000,
              sgstPaise: 90000,
              igstPaise: 0,
              totalPaise: 1180000,
            },
          ],
          subtotalPaise: 1000000,
          discountPaise: 0,
          cgstTotalPaise: 90000,
          sgstTotalPaise: 90000,
          igstTotalPaise: 0,
          roundOffPaise: 0,
          grandTotalPaise: 1180000,
          amountInWords: "Eleven Lakh Eighty Thousand Rupees Only",
        },
      };

      const buffer = await generateInvoicePdf(mockInvoice as any);
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(100);
      // PDF header magic bytes %PDF-
      expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
    });
  });

  describe("Tenant Isolation on Invoices", () => {
    it("should prevent Merchant B from accessing Merchant A's invoice", async () => {
      vi.spyOn(Invoice, "findOne").mockImplementation((query: any) => {
        if (query.merchantId?.toString() === merchantIdB.toString()) {
          return mockQuery(null);
        }
        return mockQuery({ _id: new mongoose.Types.ObjectId(), merchantId: merchantIdA });
      });

      const invoiceForB = await getInvoiceById("some-id", merchantIdB.toString());
      expect(invoiceForB).toBeNull();
    });
  });
});
