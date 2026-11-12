import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { getInvoiceById } from "@/server/services/invoices";
import { generateInvoicePdf } from "@/server/services/pdf";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const invoice = await getInvoiceById(id, merchant._id.toString());
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found or unauthorized" }, { status: 404 });
    }

    if (!invoice.immutableSnapshot) {
      return NextResponse.json(
        { error: "This invoice is an external bill and does not have a generated PDF" },
        { status: 400 }
      );
    }

    const pdfBuffer = await generateInvoicePdf(invoice);

    const safeFilename = invoice.invoiceNo.replace(/[/\\?%*:|"<>]/g, "_");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeFilename}.pdf"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to generate invoice PDF" },
      { status: 500 }
    );
  }
}
