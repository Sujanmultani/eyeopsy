import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { validateOrderQuantity, MinQuantityError } from "@/server/services/orderRules";
import { z } from "zod";

const quotationSchema = z.object({
  lines: z.array(
    z.object({
      productId: z.string().optional(),
      name: z.string().optional(),
      quantity: z.number().int().min(1),
    })
  ).min(1, "Quotation request must contain items"),
  remarks: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validated = quotationSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid quotation request" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
    }

    // MANDATORY MOQ VALIDATION: Quotations also adhere to minimum order quantity rules
    await validateOrderQuantity(merchant._id, validated.data.lines);

    const quotationId = `EOP-QTN-${Date.now()}`;
    return NextResponse.json({
      success: true,
      message: "Quotation requested successfully",
      quotationId,
      status: "pending_review",
    });
  } catch (error: unknown) {
    if (error instanceof MinQuantityError || (error as { code?: string })?.code === "MIN_QTY_NOT_MET") {
      const err = error as MinQuantityError;
      return NextResponse.json(
        {
          error: err.message,
          code: "MIN_QTY_NOT_MET",
          required: err.required,
          current: err.current,
          scope: err.scope,
          productId: err.productId,
        },
        { status: 422 }
      );
    }

    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to create quotation request" },
      { status: 500 }
    );
  }
}
