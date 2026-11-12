import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { createOrder, getMerchantOrders } from "@/server/services/orders";
import { MinQuantityError } from "@/server/services/orderRules";
import { z } from "zod";

const createOrderSchema = z.object({
  lines: z
    .array(
      z.object({
        productId: z.string().min(1, "productId is required"),
        variantSku: z.string().min(1, "variantSku is required"),
        qty: z.number().int().min(1, "Quantity must be at least 1"),
      })
    )
    .min(1, "Order must contain at least one item"),
  shippingAddress: z
    .object({
      line1: z.string().min(1),
      city: z.string().min(1),
      state: z.string().min(1),
      pin: z.string().min(6),
    })
    .optional(),
  isTrial: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "all";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const result = await getMerchantOrders(merchant._id, { status, page, limit });
    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const ipLimit = await checkRateLimit(`order_create:ip:${ip}`, 30, 60);
    if (!ipLimit.success) {
      return createRateLimitResponse(ipLimit.reset);
    }

    const userLimit = await checkRateLimit(`order_create:user:${session.userId}`, 10, 60);
    if (!userLimit.success) {
      return createRateLimitResponse(userLimit.reset);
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
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const order = await createOrder({
      merchantId: merchant._id,
      cartLines: validated.data.lines,
      shippingAddress: validated.data.shippingAddress,
      isTrial: validated.data.isTrial,
      source: "direct",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Order placed successfully",
        order,
      },
      { status: 201 }
    );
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
    if (err.message && err.message.includes("OUT_OF_STOCK")) {
      return NextResponse.json(
        { error: err.message, code: "OUT_OF_STOCK" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: err.message || "Failed to create order" },
      { status: 400 }
    );
  }
}
