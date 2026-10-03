import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { validateOrderQuantity, MinQuantityError } from "@/server/services/orderRules";
import { z } from "zod";

const createOrderSchema = z.object({
  lines: z.array(
    z.object({
      productId: z.string().optional(),
      name: z.string().optional(),
      quantity: z.number().int().min(1),
      unitPricePaise: z.number().int().min(0).optional(),
    })
  ).min(1, "Order must contain at least one item"),
  shippingAddress: z.object({
    line1: z.string().min(1),
    city: z.string().min(1),
    state: z.string().min(1),
    pin: z.string().min(6),
  }).optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validated = createOrderSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid order input" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
    }

    // MANDATORY MOQ VALIDATION: Never trust the frontend
    await validateOrderQuantity(merchant._id, validated.data.lines);

    // Mock order placement response for Phase 1 flow
    const orderId = `EOP-ORD-${Date.now()}`;
    return NextResponse.json({
      success: true,
      message: "Order placed successfully",
      orderId,
      merchantId: merchant._id.toString(),
      itemCount: validated.data.lines.length,
      status: "pending_payment",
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
      { error: err.message || "Failed to create order" },
      { status: 500 }
    );
  }
}
