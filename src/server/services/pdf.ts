import PDFDocument from "pdfkit";
import { IInvoice } from "@/server/models/Invoice";
import { formatPaise } from "@/server/lib/indianCurrency";

/**
 * Generates a GST-compliant Tax Invoice, Invoice, or Credit Note PDF Buffer
 * strictly from the stored immutable snapshot of an Invoice document.
 * Never recalculates totals or prices.
 */
export async function generateInvoicePdf(invoice: IInvoice): Promise<Buffer> {
  const snapshot = invoice.immutableSnapshot;
  if (!snapshot) {
    throw new Error("Cannot generate PDF: Invoice snapshot is missing or external bill.");
  }

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 40,
        info: {
          Title: `${invoice.type === "credit_note" ? "Credit Note" : "Invoice"} ${invoice.invoiceNo}`,
          Author: snapshot.seller.name,
        },
      });

      const buffers: Buffer[] = [];
      doc.on("data", (chunk) => buffers.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(buffers)));
      doc.on("error", (err) => reject(err));

      const isCreditNote = invoice.type === "credit_note";
      const isTaxInvoice = !isCreditNote && Boolean(snapshot.buyer.gstin && snapshot.buyer.gstin.trim().length > 0);
      const title = isCreditNote ? "CREDIT NOTE" : isTaxInvoice ? "TAX INVOICE" : "INVOICE";
      const isDraft =
        snapshot.seller.gstin === "DEV ONLY - NOT A REAL GSTIN" ||
        snapshot.seller.gstin.includes("DEV ONLY");

      const renderDraftWatermark = () => {
        if (!isDraft) return;
        doc.save();
        doc.rotate(-45, { origin: [297, 420] });
        doc.font("Helvetica-Bold").fontSize(52).fillColor("#94A3B8").opacity(0.2);
        doc.text("DRAFT - DEV ONLY", 50, 400, { align: "center", width: 500 });
        doc.restore();
      };

      // Render watermark on first page
      renderDraftWatermark();

      // 1. Header Title & Brand
      doc
        .font("Helvetica-Bold")
        .fontSize(16)
        .fillColor("#0B2A5B")
        .text("EYEOPSY", 40, 40)
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#64748B")
        .text("B2B Optical Commerce Platform", 40, 58);

      doc
        .font("Helvetica-Bold")
        .fontSize(16)
        .fillColor("#0B2A5B")
        .text(title, 350, 40, { align: "right", width: 205 })
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#334155")
        .text(`Number: ${invoice.invoiceNo}`, 350, 58, { align: "right", width: 205 })
        .text(
          `Date: ${new Date(invoice.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}`,
          350,
          72,
          { align: "right", width: 205 }
        );

      if (isCreditNote && invoice.originalInvoiceId) {
        doc
          .font("Helvetica-Oblique")
          .fontSize(8)
          .fillColor("#D97706")
          .text(`Original Ref: ${snapshot.notes || invoice.originalInvoiceId.toString()}`, 350, 86, {
            align: "right",
            width: 205,
          });
      }

      // Horizontal Divider
      doc.moveTo(40, 105).lineTo(555, 105).strokeColor("#CBD5E1").lineWidth(1).stroke();

      // 2. Seller and Buyer Information
      const topPartyY = 115;

      // Seller Details
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#0B2A5B")
        .text("Sold By (Seller):", 40, topPartyY)
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor("#1E293B")
        .text(snapshot.seller.name, 40, topPartyY + 14)
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#475569")
        .text(snapshot.seller.address, 40, topPartyY + 28, { width: 230 })
        .text(`State: ${snapshot.seller.state} (Code: ${snapshot.seller.stateCode})`, 40, topPartyY + 52)
        .font("Helvetica-Bold")
        .text(`GSTIN: ${snapshot.seller.gstin}`, 40, topPartyY + 64);

      // Buyer Details
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#0B2A5B")
        .text("Billed To (Buyer):", 300, topPartyY)
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor("#1E293B")
        .text(snapshot.buyer.companyName || snapshot.buyer.name, 300, topPartyY + 14)
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#475569")
        .text(snapshot.buyer.address, 300, topPartyY + 28, { width: 245 })
        .text(`Place of Supply: ${snapshot.placeOfSupply}`, 300, topPartyY + 52)
        .font("Helvetica-Bold")
        .text(
          snapshot.buyer.gstin ? `GSTIN: ${snapshot.buyer.gstin}` : "Consumer / Unregistered B2B",
          300,
          topPartyY + 64
        );

      // Horizontal Divider
      doc.moveTo(40, 195).lineTo(555, 195).strokeColor("#CBD5E1").lineWidth(1).stroke();

      // 3. Table Header
      const tableTopY = 205;
      doc.rect(40, tableTopY, 515, 20).fill("#F1F5F9");

      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#0B2A5B")
        .text("#", 45, tableTopY + 5)
        .text("Item / Description", 65, tableTopY + 5)
        .text("HSN", 215, tableTopY + 5)
        .text("Qty", 265, tableTopY + 5, { align: "right", width: 25 })
        .text("Rate", 300, tableTopY + 5, { align: "right", width: 50 })
        .text("Taxable", 360, tableTopY + 5, { align: "right", width: 55 })
        .text("GST", 425, tableTopY + 5, { align: "right", width: 45 })
        .text("Total", 480, tableTopY + 5, { align: "right", width: 70 });

      // 4. Line items
      let currentY = tableTopY + 25;
      const isInterState = snapshot.igstTotalPaise > 0;

      snapshot.lines.forEach((line, index) => {
        // Check if page break is needed
        if (currentY > 680) {
          doc.addPage();
          currentY = 40;
        }

        const gstText = isInterState
          ? `IGST ${line.gstRatePercent}%`
          : `GST ${line.gstRatePercent}%`;

        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor("#334155")
          .text(String(index + 1), 45, currentY)
          .font("Helvetica-Bold")
          .text(line.name, 65, currentY, { width: 145 })
          .font("Helvetica")
          .fontSize(7)
          .fillColor("#64748B")
          .text(`SKU: ${line.variantSku}`, 65, currentY + 11, { width: 145 })
          .fontSize(8)
          .fillColor("#334155")
          .text(line.hsn, 215, currentY)
          .text(String(line.qty), 265, currentY, { align: "right", width: 25 })
          .text(formatPaise(line.ratePaise).replace("₹ ", ""), 300, currentY, { align: "right", width: 50 })
          .text(formatPaise(line.taxableValuePaise).replace("₹ ", ""), 360, currentY, {
            align: "right",
            width: 55,
          })
          .text(gstText, 425, currentY, { align: "right", width: 45 })
          .font("Helvetica-Bold")
          .text(formatPaise(line.totalPaise).replace("₹ ", ""), 480, currentY, {
            align: "right",
            width: 70,
          });

        currentY += 26;
        doc.moveTo(40, currentY - 3).lineTo(555, currentY - 3).strokeColor("#F1F5F9").lineWidth(0.5).stroke();
      });

      // 5. Totals Section
      if (currentY > 640) {
        doc.addPage();
        currentY = 40;
      }

      currentY += 10;
      const totalsStartX = 340;
      const valuesStartX = 450;
      const totalWidth = 100;

      doc.moveTo(totalsStartX, currentY).lineTo(555, currentY).strokeColor("#CBD5E1").lineWidth(1).stroke();
      currentY += 6;

      const addTotalRow = (label: string, amountPaise: number, isBold: boolean = false) => {
        doc
          .font(isBold ? "Helvetica-Bold" : "Helvetica")
          .fontSize(isBold ? 9 : 8)
          .fillColor(isBold ? "#0B2A5B" : "#475569")
          .text(label, totalsStartX, currentY)
          .text(formatPaise(amountPaise), valuesStartX, currentY, {
            align: "right",
            width: totalWidth,
          });
        currentY += 14;
      };

      addTotalRow("Subtotal:", snapshot.subtotalPaise);
      if (snapshot.discountPaise > 0) {
        addTotalRow("Discount:", -snapshot.discountPaise);
      }

      if (snapshot.cgstTotalPaise > 0) {
        addTotalRow("CGST Total:", snapshot.cgstTotalPaise);
      }
      if (snapshot.sgstTotalPaise > 0) {
        addTotalRow("SGST Total:", snapshot.sgstTotalPaise);
      }
      if (snapshot.igstTotalPaise > 0) {
        addTotalRow("IGST Total:", snapshot.igstTotalPaise);
      }
      if (snapshot.roundOffPaise !== 0) {
        addTotalRow("Round Off:", snapshot.roundOffPaise);
      }

      doc.moveTo(totalsStartX, currentY).lineTo(555, currentY).strokeColor("#0B2A5B").lineWidth(1.5).stroke();
      currentY += 5;
      addTotalRow("Grand Total:", snapshot.grandTotalPaise, true);
      doc.moveTo(totalsStartX, currentY).lineTo(555, currentY).strokeColor("#0B2A5B").lineWidth(1.5).stroke();

      currentY += 15;

      // 6. Amount in Words
      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#0B2A5B")
        .text("Amount in Words:", 40, currentY)
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#1E293B")
        .text(snapshot.amountInWords, 125, currentY, { width: 420 });

      currentY += 25;

      // 7. Terms & Conditions and Signature
      if (currentY > 670) {
        doc.addPage();
        renderDraftWatermark();
        currentY = 40;
      }

      const terms = snapshot.terms && snapshot.terms.length > 0
        ? snapshot.terms
        : [
            "1. Goods once dispatched can only be returned in accordance with EYEOPSY return policy.",
            "2. All payments are strictly in INR.",
            "3. Subject to jurisdiction of Bangalore, Karnataka.",
          ];

      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#0B2A5B")
        .text("Terms & Conditions:", 40, currentY);

      terms.forEach((term, idx) => {
        doc
          .font("Helvetica")
          .fontSize(7)
          .fillColor("#64748B")
          .text(term, 40, currentY + 12 + idx * 10, { width: 300 });
      });

      // Authorized Signatory Block
      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#0B2A5B")
        .text(`For ${snapshot.seller.name}`, 380, currentY, { align: "right", width: 170 })
        .font("Helvetica")
        .fontSize(7)
        .fillColor("#64748B")
        .text("Authorized Signatory", 380, currentY + 45, { align: "right", width: 170 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
