import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { Cart } from "@/server/models/Cart";
import { calculateCart } from "@/server/services/pricing";
import { z } from "zod";
import mongoose from "mongoose";

const cartUpdateSchema = z.object({
  lines: z.array(
    z.object({
      productId: z.string().min(1, "productId is required"),
      variantSku: z.string().min(1, "variantSku is required"),
      qty: z.number().int().min(0, "Quantity must be non-negative"),
    })
  ),
});

export async function GET() {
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

    let cart = await Cart.findOne({ merchantId: merchant._id });
    if (!cart) {
      cart = await Cart.create({
        merchantId: merchant._id,
        lines: [],
      });
    }

    // Convert cart lines to InputCartLine
    const inputLines = cart.lines.map((l) => ({
      productId: l.productId.toString(),
      variantSku: l.variantSku,
      qty: l.qty,
    }));

    const calculated = await calculateCart(merchant._id, inputLines);

    return NextResponse.json({
      cart: {
        _id: cart._id,
        merchantId: cart.merchantId,
        lines: cart.lines,
        updatedAt: cart.updatedAt,
      },
      calculated,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to load cart" },
      { status: 500 }
    );
  }
}

import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const ipLimit = await checkRateLimit(`cart_put:ip:${ip}`, 120, 60);
    if (!ipLimit.success) {
      return createRateLimitResponse(ipLimit.reset);
    }

    const userLimit = await checkRateLimit(`cart_put:user:${session.userId}`, 60, 60);
    if (!userLimit.success) {
      return createRateLimitResponse(userLimit.reset);
    }

    const body = await req.json();
    const validated = cartUpdateSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid cart data" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    // Filter out 0 qty items
    const validLines = validated.data.lines
      .filter((l) => l.qty > 0 && mongoose.Types.ObjectId.isValid(l.productId))
      .map((l) => ({
        productId: new mongoose.Types.ObjectId(l.productId),
        variantSku: l.variantSku,
        qty: l.qty,
      }));

    // Update cart
    const cart = await Cart.findOneAndUpdate(
      { merchantId: merchant._id },
      {
        $set: {
          lines: validLines,
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    const inputLines = validLines.map((l) => ({
      productId: l.productId.toString(),
      variantSku: l.variantSku,
      qty: l.qty,
    }));

    const calculated = await calculateCart(merchant._id, inputLines);

    return NextResponse.json({
      success: true,
      cart: {
        _id: cart._id,
        merchantId: cart.merchantId,
        lines: cart.lines,
        updatedAt: cart.updatedAt,
      },
      calculated,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to update cart" },
      { status: 500 }
    );
  }
}
