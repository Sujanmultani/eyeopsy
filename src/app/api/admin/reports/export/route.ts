import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { generateAdminReportsService } from "@/server/services/admin.service";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "reports.read");

  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type") as
    | "sales_register"
    | "gst_summary"
    | "payments_refunds"
    | "outstanding"
    | "stock_valuation"
    | null;

  if (!type) {
    throw new AppError("Report type is required", 400);
  }

  const startDate = searchParams.get("startDate") || undefined;
  const endDate = searchParams.get("endDate") || undefined;

  const report = await generateAdminReportsService({
    type,
    startDate,
    endDate,
  });

  let csvContent = "";

  if (type === "sales_register") {
    const headers = [
      "Invoice No",
      "Order No",
      "Date",
      "Merchant Name",
      "GSTIN",
      "Taxable (INR)",
      "CGST (INR)",
      "SGST (INR)",
      "IGST (INR)",
      "Grand Total (INR)",
    ];
    const rows = (report.rows as Array<Record<string, unknown>>).map((r) => [
      `"${String(r.invoiceNo || "")}"`,
      `"${String(r.orderNo || "")}"`,
      `"${new Date(String(r.date)).toISOString().split("T")[0]}"`,
      `"${String(r.merchantName || "").replace(/"/g, '""')}"`,
      `"${String(r.gstin || "")}"`,
      (Number(r.taxablePaise || 0) / 100).toFixed(2),
      (Number(r.cgstPaise || 0) / 100).toFixed(2),
      (Number(r.sgstPaise || 0) / 100).toFixed(2),
      (Number(r.igstPaise || 0) / 100).toFixed(2),
      (Number(r.grandTotalPaise || 0) / 100).toFixed(2),
    ]);
    csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  } else if (type === "gst_summary") {
    const headers = [
      "HSN Code",
      "GST Rate (%)",
      "Taxable Value (INR)",
      "CGST (INR)",
      "SGST (INR)",
      "Total Tax (INR)",
    ];
    const rows = (report.rows as Array<Record<string, unknown>>).map((r) => [
      `"${String(r.hsn || "")}"`,
      r.ratePercent,
      (Number(r.taxablePaise || 0) / 100).toFixed(2),
      (Number(r.cgstPaise || 0) / 100).toFixed(2),
      (Number(r.sgstPaise || 0) / 100).toFixed(2),
      (Number(r.totalTaxPaise || 0) / 100).toFixed(2),
    ]);
    csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  } else if (type === "payments_refunds") {
    const headers = [
      "ID",
      "Type",
      "Status",
      "Method",
      "UTR / Ref",
      "Merchant Name",
      "Order No",
      "Date",
      "Amount (INR)",
    ];
    const rows = (report.rows as Array<Record<string, unknown>>).map((r) => [
      `"${String(r.id || "")}"`,
      `"${String(r.type || "")}"`,
      `"${String(r.status || "")}"`,
      `"${String(r.method || "")}"`,
      `"${String(r.utr || "N/A")}"`,
      `"${String(r.merchantName || "").replace(/"/g, '""')}"`,
      `"${String(r.orderNo || "")}"`,
      `"${new Date(String(r.date)).toISOString().split("T")[0]}"`,
      (Number(r.amountPaise || 0) / 100).toFixed(2),
    ]);
    csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  } else if (type === "outstanding") {
    const headers = [
      "Merchant Code",
      "Business Name",
      "Total Invoiced (INR)",
      "Total Paid (INR)",
      "Outstanding Balance (INR)",
    ];
    const rows = (report.rows as Array<Record<string, unknown>>).map((r) => [
      `"${String(r.merchantCode || "N/A")}"`,
      `"${String(r.businessName || "").replace(/"/g, '""')}"`,
      (Number(r.totalInvoicedPaise || 0) / 100).toFixed(2),
      (Number(r.totalPaidPaise || 0) / 100).toFixed(2),
      (Number(r.balancePaise || 0) / 100).toFixed(2),
    ]);
    csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  } else if (type === "stock_valuation") {
    const headers = [
      "Variant SKU",
      "Product Name",
      "Available Units",
      "Reserved Units",
      "Damaged Units",
      "Unit Price (INR)",
      "Total Valuation (INR)",
    ];
    const rows = (report.rows as Array<Record<string, unknown>>).map((r) => [
      `"${String(r.variantSku || "")}"`,
      `"${String(r.productName || "").replace(/"/g, '""')}"`,
      r.available,
      r.reserved,
      r.damaged,
      (Number(r.unitPricePaise || 0) / 100).toFixed(2),
      (Number(r.valuationPaise || 0) / 100).toFixed(2),
    ]);
    csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  }

  const filename = `${type}_${new Date().toISOString().split("T")[0]}.csv`;

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
