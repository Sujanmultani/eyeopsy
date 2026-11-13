import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import { connectToDatabase } from "@/server/lib/db";
import { Order } from "@/server/models/Order";
import { Product } from "@/server/models/Product";
import { User } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";
import { getServerSession } from "@/server/lib/auth";
import { generateRetailOrderNumber } from "@/server/lib/counter";
import { logAudit } from "@/server/lib/audit";
import { sendEmail } from "@/server/lib/email";
import { withApiErrors, AppError } from "@/server/lib/errors";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const createRetailOrderSchema = z
  .object({
    productId: z.string().optional(),
    variantSku: z.string().min(1, "Variant SKU is required"),
    productName: z.string().optional(),
    variantLabel: z.string().optional(),
    orderMode: z.enum(["single", "bulk"]).default("single"),
    qty: z
      .number()
      .int()
      .min(1, "Quantity must be at least 1")
      .max(5000, "Maximum 5000 units per order")
      .default(1),
    customer: z.object({
      name: z.string().min(2, "Full name must be at least 2 characters").max(100),
      email: z.string().email("Valid email address is required").toLowerCase(),
      phone: z.string().regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"),
      businessName: z.string().optional(),
      gstin: z
        .string()
        .optional()
        .refine(
          (val) => !val || val.trim().length === 0 || GSTIN_REGEX.test(val.trim().toUpperCase()),
          "Please enter a valid 15-character GSTIN (e.g. 24AAAAA0000A1Z5) or leave it blank."
        ),
    }),
    shippingAddress: z.object({
      line1: z.string().min(3, "Delivery address must be at least 3 characters").max(200),
      landmark: z.string().max(100).optional(),
      city: z.string().min(2, "City is required").max(60),
      state: z.string().min(2, "State is required").max(60),
      pin: z.string().regex(/^\d{6}$/, "Please enter a valid 6-digit PIN code"),
    }),
    paymentMethod: z.enum(["cod", "online", "upi"]).default("cod"),
  })
  .refine(
    (data) => !(data.orderMode === "bulk" && data.paymentMethod === "cod"),
    {
      message:
        "Advance payment is required for bulk wholesale orders. Cash on Delivery is not available per Section 4.1 of the Merchant Terms.",
      path: ["paymentMethod"],
    }
  );

// Canonical Catalog of LENZGLOW editions with wholesale and retail price matrix
const FALLBACK_VARIANTS: Record<
  string,
  {
    name: string;
    label: string;
    unitPricePaise: number;
    bulk50Paise: number;
    bulk100Paise: number;
    bulk250Paise: number;
    hsn: string;
  }
> = {
  // 1. PEARL (Everyday Edition)
  "LZG-PEARL-50ML": {
    name: "LENZGLOW™ PEARL Spectacle Lens Cleaner",
    label: "PEARL Everyday Edition — 50 ml Pocket Spray",
    unitPricePaise: 9900,
    bulk50Paise: 7500,
    bulk100Paise: 6800,
    bulk250Paise: 6000,
    hsn: "3402 90 99",
  },
  "LZG-PEARL-100ML": {
    name: "LENZGLOW™ PEARL Spectacle Lens Cleaner",
    label: "PEARL Everyday Edition — 100 ml Retail Bottle",
    unitPricePaise: 14900,
    bulk50Paise: 9000,
    bulk100Paise: 8200,
    bulk250Paise: 7500,
    hsn: "3402 90 99",
  },
  // 2. MAGIC BLUE (Everyday Edition)
  "LZG-MBLUE-50ML": {
    name: "LENZGLOW™ MAGIC BLUE Spectacle Lens Cleaner",
    label: "MAGIC BLUE Everyday Edition — 50 ml Pocket Spray",
    unitPricePaise: 9900,
    bulk50Paise: 7500,
    bulk100Paise: 6800,
    bulk250Paise: 6000,
    hsn: "3402 90 99",
  },
  "LZG-MBLUE-100ML": {
    name: "LENZGLOW™ MAGIC BLUE Spectacle Lens Cleaner",
    label: "MAGIC BLUE Everyday Edition — 100 ml Retail Bottle",
    unitPricePaise: 14900,
    bulk50Paise: 9000,
    bulk100Paise: 8200,
    bulk250Paise: 7500,
    hsn: "3402 90 99",
  },
  // 3. LENZ PRO (Premium Offering)
  "LZG-PRO-50ML": {
    name: "LENZGLOW™ LENZ PRO Premium Lens Cleaner",
    label: "LENZ PRO Premium Edition — 50 ml Pocket Spray",
    unitPricePaise: 12900,
    bulk50Paise: 8500,
    bulk100Paise: 7800,
    bulk250Paise: 7000,
    hsn: "3402 90 99",
  },
  "LZG-PRO-100ML": {
    name: "LENZGLOW™ LENZ PRO Premium Lens Cleaner",
    label: "LENZ PRO Premium Edition — 100 ml Dispenser",
    unitPricePaise: 17900,
    bulk50Paise: 10000,
    bulk100Paise: 9200,
    bulk250Paise: 8500,
    hsn: "3402 90 99",
  },
  // Legacy compatibility mappings
  "LZG-STD-50ML": {
    name: "LENZGLOW™ Spectacle Lens Cleaner",
    label: "50 ml Pocket Spray",
    unitPricePaise: 9900,
    bulk50Paise: 7500,
    bulk100Paise: 6800,
    bulk250Paise: 6000,
    hsn: "3402 90 99",
  },
  "LZG-STD-100ML": {
    name: "LENZGLOW™ Spectacle Lens Cleaner",
    label: "100 ml Daily Practice Spray",
    unitPricePaise: 14900,
    bulk50Paise: 9000,
    bulk100Paise: 8200,
    bulk250Paise: 7500,
    hsn: "3402 90 99",
  },
  "LZG-STD-250ML": {
    name: "LENZGLOW™ Spectacle Lens Cleaner",
    label: "250 ml Dispensary Refill",
    unitPricePaise: 29900,
    bulk50Paise: 18000,
    bulk100Paise: 16000,
    bulk250Paise: 14000,
    hsn: "3402 90 99",
  },
};

export const POST = withApiErrors(async (req: NextRequest) => {
  const body = await req.json();
  const validated = createRetailOrderSchema.parse(body);

  await connectToDatabase();

  const isBulk = validated.orderMode === "bulk";

  // Enforce merchant authentication for wholesale bulk orders
  let authenticatedMerchantId: mongoose.Types.ObjectId | undefined = undefined;
  let isMerchantUser = false;
  const session = await getServerSession();
  if (session) {
    const user = await User.findById(session.userId);
    if (user && (user.role === "merchant" || user.role === "admin")) {
      isMerchantUser = true;
      const merchant = await Merchant.findOne({ userId: user._id });
      if (merchant) authenticatedMerchantId = merchant._id as mongoose.Types.ObjectId;
    }
  }

  if (isBulk && !isMerchantUser) {
    throw new AppError(
      "Wholesale bulk purchasing requires a verified optical merchant account. Please sign in as a merchant to unlock wholesale rates.",
      403
    );
  }
  let resolvedProductId: mongoose.Types.ObjectId = new mongoose.Types.ObjectId();
  let resolvedName = validated.productName || "LENZGLOW™ Spectacle Lens Cleaner";
  let resolvedLabel = validated.variantLabel || "Standard Unit";
  let resolvedSku = validated.variantSku;
  let resolvedHsn = "3402 90 99";
  let unitPricePaise = 14900;
  let matchedVariant: any = null;

  // Attempt to fetch matching product from DB
  try {
    let dbProduct = null;
    if (validated.productId && mongoose.Types.ObjectId.isValid(validated.productId)) {
      dbProduct = await Product.findById(validated.productId).lean();
    }

    if (!dbProduct) {
      dbProduct = await Product.findOne({
        "variants.variantSku": validated.variantSku,
      }).lean();
    }

    if (dbProduct) {
      resolvedProductId = dbProduct._id as mongoose.Types.ObjectId;
      resolvedName = dbProduct.name || resolvedName;
      resolvedHsn = dbProduct.hsn || resolvedHsn;

      matchedVariant = dbProduct.variants?.find(
        (v) => v.variantSku === validated.variantSku
      );

      if (matchedVariant) {
        resolvedSku = matchedVariant.variantSku;
        resolvedLabel = matchedVariant.label || resolvedLabel;
        unitPricePaise =
          matchedVariant.retailPricePaise ||
          matchedVariant.mrpPaise ||
          unitPricePaise;
      }
    } else if (FALLBACK_VARIANTS[validated.variantSku]) {
      const fb = FALLBACK_VARIANTS[validated.variantSku];
      resolvedName = fb.name;
      resolvedLabel = fb.label;
      unitPricePaise = fb.unitPricePaise;
      resolvedHsn = fb.hsn;
    }
  } catch (err) {
    console.warn("Could not query DB product, using fallback:", err);
    if (FALLBACK_VARIANTS[validated.variantSku]) {
      const fb = FALLBACK_VARIANTS[validated.variantSku];
      resolvedName = fb.name;
      resolvedLabel = fb.label;
      unitPricePaise = fb.unitPricePaise;
      resolvedHsn = fb.hsn;
    }
  }

  const qty = validated.qty;

  // Bulk Tiered Wholesale Pricing Engine
  if (isBulk) {
    if (matchedVariant && matchedVariant.tiers && matchedVariant.tiers.length > 0) {
      const sortedTiers = [...matchedVariant.tiers].sort((a, b) => b.minQty - a.minQty);
      const appliedTier = sortedTiers.find((t: any) => qty >= t.minQty);
      if (appliedTier) {
        unitPricePaise = appliedTier.pricePaise;
      } else {
        unitPricePaise = Math.round(unitPricePaise * 0.6);
      }
    } else if (FALLBACK_VARIANTS[validated.variantSku]) {
      const fb = FALLBACK_VARIANTS[validated.variantSku];
      if (qty >= 250) unitPricePaise = fb.bulk250Paise;
      else if (qty >= 100) unitPricePaise = fb.bulk100Paise;
      else unitPricePaise = fb.bulk50Paise;
    } else {
      if (qty >= 250) unitPricePaise = Math.round(unitPricePaise * 0.5);
      else if (qty >= 100) unitPricePaise = Math.round(unitPricePaise * 0.55);
      else unitPricePaise = Math.round(unitPricePaise * 0.6);
    }
  }

  const lineSubtotalPaise = unitPricePaise * qty;
  const shippingPaise = 0; // Free nationwide insured shipping
  const gstPaise = Math.round((lineSubtotalPaise * 18) / 118); // 18% GST included
  const grandTotalPaise = lineSubtotalPaise + shippingPaise;

  const orderNo = await generateRetailOrderNumber();

  const isCod = validated.paymentMethod === "cod";
  const orderStatus = isCod ? "confirmed" : "pending_payment";
  const paymentStatus = "unpaid"; // Never mark 'paid' upfront without verification!

  const order = await Order.create({
    orderNo,
    merchantId: authenticatedMerchantId,
    orderType: isBulk ? "wholesale" : "retail",
    customer: {
      name: validated.customer.name,
      email: validated.customer.email,
      phone: validated.customer.phone,
      businessName: validated.customer.businessName,
      gstin: validated.customer.gstin ? validated.customer.gstin.trim().toUpperCase() : undefined,
    },
    source: isBulk ? "website_bulk" : "website_retail",
    lines: [
      {
        productId: resolvedProductId,
        variantSku: resolvedSku,
        name: resolvedName,
        sku: resolvedSku,
        hsn: resolvedHsn,
        qty,
        unitPricePaise,
        gstRatePercent: 18,
        lineSubtotalPaise,
        lineGstPaise: gstPaise,
        lineTotalPaise: lineSubtotalPaise,
      },
    ],
    subtotalPaise: lineSubtotalPaise,
    discountPaise: 0,
    gstPaise,
    shippingPaise,
    grandTotalPaise,
    appliedOffers: [],
    isTrial: false,
    minQtyRequired: isBulk ? 50 : 1,
    status: orderStatus,
    paymentStatus,
    paymentMethod: validated.paymentMethod,
    statusHistory: [
      {
        status: orderStatus,
        at: new Date(),
        by: "consumer",
        note: `Direct website ${
          isBulk ? "Bulk Wholesale Purchase (Dispensary Batch)" : "Single Product Buy"
        } via ${isCod ? "Cash on Delivery" : "Online Payment (Pending)"}.`,
      },
    ],
    shippingAddress: {
      line1: validated.shippingAddress.line1,
      landmark: validated.shippingAddress.landmark,
      city: validated.shippingAddress.city,
      state: validated.shippingAddress.state,
      pin: validated.shippingAddress.pin,
    },
  });

  // Razorpay Order Creation for Online Payments
  let razorpayOrderPayload: {
    id: string;
    amount: number;
    currency: string;
    key: string;
  } | null = null;

  if (!isCod && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    try {
      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });

      const rzpOrder = await razorpay.orders.create({
        amount: grandTotalPaise,
        currency: "INR",
        receipt: orderNo,
        notes: {
          orderId: order._id.toString(),
          orderNo,
          customerEmail: validated.customer.email,
          customerPhone: validated.customer.phone,
          orderType: isBulk ? "wholesale" : "retail",
        },
      });

      order.razorpayOrderId = rzpOrder.id;
      await order.save();

      razorpayOrderPayload = {
        id: rzpOrder.id,
        amount: rzpOrder.amount as number,
        currency: "INR",
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
      };
    } catch (err) {
      console.error("[Razorpay Retail Order Error]:", err);
    }
  }

  // Audit Log
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  await logAudit({
    actorId: validated.customer.email,
    actorRole: isBulk ? "merchant" : "consumer",
    action: isBulk ? "order.create_bulk_website" : "order.create_retail",
    entityType: "Order",
    entityId: order._id.toString(),
    ip,
    after: {
      orderNo,
      orderMode: validated.orderMode,
      grandTotalPaise,
      paymentMethod: validated.paymentMethod,
      customer: validated.customer,
      linesCount: 1,
      qty,
    },
  }).catch(() => {});

  // If COD, dispatch confirmation email immediately.
  // (For online payments, confirmation email is dispatched after successful payment verification)
  if (isCod) {
    sendEmail({
      to: validated.customer.email,
      subject: `Order Confirmed: ${orderNo} — EYEOPSY LENZGLOW™ (${isBulk ? "Bulk Wholesale" : "Single Buy"})`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h1 style="color: #002050; font-size: 24px; margin: 0 0 6px 0;">EYEOPSY OPTICAL</h1>
            <p style="color: #64748b; font-size: 13px; margin: 0;">Care for Your Vision • Order Confirmation</p>
          </div>
          
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin-bottom: 24px; text-align: center;">
            <h2 style="color: #166534; font-size: 18px; margin: 0 0 4px 0;">
              Order Successfully Placed!
            </h2>
            <p style="color: #15803d; font-size: 13px; margin: 0;">Order Number: <strong>${orderNo}</strong></p>
            <p style="color: #64748b; font-size: 12px; margin: 4px 0 0 0;">Payment: <strong>Cash on Delivery (Pay upon arrival)</strong></p>
          </div>

          <p style="font-size: 14px; line-height: 1.6;">Dear <strong>${validated.customer.name}</strong>,</p>
          <p style="font-size: 14px; line-height: 1.6; color: #475569;">
            Thank you for ordering with EYEOPSY. Your order for <strong>${resolvedName} (${resolvedLabel})</strong> has been received and scheduled for dispatch within 24 hours.
          </p>

          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px;">
            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
              <th style="padding: 10px; text-align: left;">Item</th>
              <th style="padding: 10px; text-align: center;">Qty</th>
              <th style="padding: 10px; text-align: right;">Unit Rate</th>
              <th style="padding: 10px; text-align: right;">Total</th>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 12px 10px;">
                <strong>${resolvedName}</strong><br/>
                <span style="color: #64748b; font-size: 12px;">${resolvedLabel} (SKU: ${resolvedSku})</span>
              </td>
              <td style="padding: 12px 10px; text-align: center;">${qty}</td>
              <td style="padding: 12px 10px; text-align: right;">₹${(unitPricePaise / 100).toFixed(2)}</td>
              <td style="padding: 12px 10px; text-align: right; font-weight: bold;">₹${(grandTotalPaise / 100).toFixed(2)}</td>
            </tr>
            <tr>
              <td colspan="3" style="padding: 8px 10px; text-align: right; color: #64748b;">Shipping (Nationwide Express):</td>
              <td style="padding: 8px 10px; text-align: right; color: #16a34a; font-weight: bold;">FREE</td>
            </tr>
            <tr style="font-size: 15px; font-weight: bold; border-top: 2px solid #002050;">
              <td colspan="3" style="padding: 12px 10px; text-align: right; color: #002050;">Total Amount Payable on Delivery:</td>
              <td style="padding: 12px 10px; text-align: right; color: #002050;">₹${(grandTotalPaise / 100).toFixed(2)}</td>
            </tr>
          </table>

          <div style="background: #f8fafc; border-radius: 8px; padding: 14px; margin-bottom: 20px; font-size: 12px; line-height: 1.6;">
            <strong style="color: #002050; display: block; margin-bottom: 4px;">Delivery Destination:</strong>
            ${validated.shippingAddress.line1}<br/>
            ${validated.shippingAddress.landmark ? `Landmark: ${validated.shippingAddress.landmark}<br/>` : ""}
            ${validated.shippingAddress.city}, ${validated.shippingAddress.state} - ${validated.shippingAddress.pin}<br/>
            Phone: ${validated.customer.phone}
          </div>

          <div style="font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px;">
            Payment: <strong>Cash on Delivery (₹${(grandTotalPaise / 100).toFixed(2)})</strong><br/>
            Direct Support: +91 99099 34786 | <a href="mailto:eyeopsysupport@gmail.com" style="color: #2563eb;">eyeopsysupport@gmail.com</a>
          </div>
        </div>
      `,
    }).catch((err) => console.warn("Failed to dispatch confirmation email:", err));
  }

  return NextResponse.json({
    success: true,
    message: isBulk
      ? "Your wholesale bulk purchase order has been placed successfully!"
      : "Your order has been placed successfully!",
    razorpayOrder: razorpayOrderPayload,
    order: {
      id: order._id.toString(),
      orderNo,
      orderMode: validated.orderMode,
      productName: resolvedName,
      variantLabel: resolvedLabel,
      variantSku: resolvedSku,
      qty,
      unitPrice: unitPricePaise / 100,
      grandTotal: grandTotalPaise / 100,
      grandTotalPaise,
      paymentMethod: validated.paymentMethod,
      paymentStatus,
      status: orderStatus,
      customer: validated.customer,
      shippingAddress: validated.shippingAddress,
      estimatedDelivery: isBulk ? "3-5 Business Days (Express Cargo)" : "3-5 Business Days",
      createdAt: order.createdAt,
    },
  });
});
