import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { validateOrderQuantity, MinQuantityError } from "@/server/services/orderRules";
import { z } from "zod";

const razorpayOrderSchema = z.object({
  lines: z.array(
    z.object({
      productId: z.string().optional(),
      quantity: z.number().int().min(1),
      unitPricePaise: z.number().int().min(1).optional(),
    })
  ).min(1, "Order items cannot be empty"),
  amountPaise: z.number().int().min(1, "Amount must be in positive paise"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validated = razorpayOrderSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid Razorpay order request" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
    }

    // MANDATORY RE-CHECK: Validate MOQ right before creating Razorpay order
    await validateOrderQuantity(merchant._id, validated.data.lines);

    // Mock Razorpay order response for checkout
    const rzpOrderId = `order_${Date.now().toString(36)}`;

    return NextResponse.json({
      success: true,
      razorpayOrderId: rzpOrderId,
      amountPaise: validated.data.amountPaise,
      currency: "INR",
      merchantCode: merchant.merchantCode,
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
      { error: err.message || "Failed to create Razorpay order" },
      { status: 500 }
    );
  }
}
