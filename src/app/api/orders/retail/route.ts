import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Order } from "@/server/models/Order";
import { Product } from "@/server/models/Product";
import { generateRetailOrderNumber } from "@/server/lib/counter";
import { logAudit } from "@/server/lib/audit";
import { sendEmail } from "@/server/lib/email";
import { withApiErrors } from "@/server/lib/errors";

const createRetailOrderSchema = z.object({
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
    gstin: z.string().optional(),
  }),
  shippingAddress: z.object({
    line1: z.string().min(3, "Delivery address must be at least 3 characters").max(200),
    city: z.string().min(2, "City is required").max(60),
    state: z.string().min(2, "State is required").max(60),
    pin: z.string().regex(/^\d{6}$/, "Please enter a valid 6-digit PIN code"),
  }),
  paymentMethod: z.enum(["cod", "online", "upi"]).default("cod"),
});

// Default fallback variant catalog if product isn't seeded in DB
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
  "LZG-STD-50ML": {
    name: "LENZGLOW™ Spectacle Lens Cleaner",
    label: "50 ML Pocket Atomizer",
    unitPricePaise: 9900,
    bulk50Paise: 5800,
    bulk100Paise: 5200,
    bulk250Paise: 4500,
    hsn: "3402 90 99",
  },
  "LZG-STD-100ML": {
    name: "LENZGLOW™ Spectacle Lens Cleaner",
    label: "100 ML Daily Practice Spray",
    unitPricePaise: 14900,
    bulk50Paise: 8800,
    bulk100Paise: 7900,
    bulk250Paise: 6900,
    hsn: "3402 90 99",
  },
  "LZG-STD-250ML": {
    name: "LENZGLOW™ Spectacle Lens Cleaner",
    label: "250 ML Dispensary Refill",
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
      resolvedProductId = (dbProduct._id as mongoose.Types.ObjectId);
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
      if (qty >= 250) unitPricePaise = Math.round(unitPricePaise * 0.46);
      else if (qty >= 100) unitPricePaise = Math.round(unitPricePaise * 0.53);
      else unitPricePaise = Math.round(unitPricePaise * 0.60);
    }
  }

  const lineSubtotalPaise = unitPricePaise * qty;
  const shippingPaise = 0; // Free nationwide shipping for both retail and bulk orders
  const gstPaise = Math.round((lineSubtotalPaise * 18) / 118); // GST included in price
  const grandTotalPaise = lineSubtotalPaise + shippingPaise;

  const orderNo = await generateRetailOrderNumber();

  const isCod = validated.paymentMethod === "cod";
  const orderStatus = "confirmed";
  const paymentStatus = isCod ? "unpaid" : "paid";

  const order = await Order.create({
    orderNo,
    orderType: isBulk ? "wholesale" : "retail",
    customer: {
      name: validated.customer.name,
      email: validated.customer.email,
      phone: validated.customer.phone,
      businessName: validated.customer.businessName,
      gstin: validated.customer.gstin,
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
        } via ${isCod ? "Cash on Delivery" : "Online Payment"}.`,
      },
    ],
    shippingAddress: validated.shippingAddress,
  });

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

  // Send Order Confirmation Email (non-blocking)
  sendEmail({
    to: validated.customer.email,
    subject: `Order Confirmed: ${orderNo} — EYEOPSY LENZGLOW™ (${isBulk ? "Bulk Wholesale" : "Single Buy"})`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #002050; font-size: 24px; margin: 0 0 6px 0;">EYEOPSY OPTICAL LABS</h1>
          <p style="color: #64748b; font-size: 13px; margin: 0;">Certified Formulations & Dispensary Care</p>
        </div>
        
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin-bottom: 24px; text-align: center;">
          <h2 style="color: #166534; font-size: 18px; margin: 0 0 4px 0;">
            ${isBulk ? "Bulk Wholesale Order Confirmed!" : "Order Successfully Confirmed!"}
          </h2>
          <p style="color: #15803d; font-size: 13px; margin: 0;">Order Number: <strong>${orderNo}</strong></p>
          ${isBulk ? `<p style="color: #047857; font-size: 12px; margin: 4px 0 0 0; font-weight: bold;">Wholesale Batch Order &bull; GST Itemized Invoice Included</p>` : ""}
        </div>

        <p style="font-size: 14px; line-height: 1.6;">Dear <strong>${validated.customer.name}</strong>${validated.customer.businessName ? ` (${validated.customer.businessName})` : ""},</p>
        <p style="font-size: 14px; line-height: 1.6; color: #475569;">
          Thank you for ordering with EYEOPSY. Your ${isBulk ? "wholesale batch consignment" : "order"} for <strong>${resolvedName} (${resolvedLabel})</strong> has been received and scheduled for laboratory dispatch within 24 hours.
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
            <td colspan="3" style="padding: 12px 10px; text-align: right; color: #002050;">Total Amount Payable:</td>
            <td style="padding: 12px 10px; text-align: right; color: #002050;">₹${(grandTotalPaise / 100).toFixed(2)}</td>
          </tr>
        </table>

        <div style="background: #f8fafc; border-radius: 8px; padding: 14px; margin-bottom: 20px; font-size: 12px; line-height: 1.6;">
          <strong style="color: #002050; display: block; margin-bottom: 4px;">Delivery Destination:</strong>
          ${validated.customer.businessName ? `<strong>${validated.customer.businessName}</strong><br/>` : ""}
          ${validated.shippingAddress.line1}<br/>
          ${validated.shippingAddress.city}, ${validated.shippingAddress.state} - ${validated.shippingAddress.pin}<br/>
          Phone: ${validated.customer.phone}
          ${validated.customer.gstin ? `<br/>GSTIN: <strong>${validated.customer.gstin}</strong>` : ""}
        </div>

        <div style="font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px;">
          Payment Method: <strong>${isCod ? "Cash on Delivery (Pay upon arrival)" : "Prepaid Online"}</strong><br/>
          100% Anti-Reflective Coating Safe Guarantee &bull; Dispatched in 24 Hours<br/>
          Direct Lab Desk: +91 99099 34786 | <a href="mailto:eyeopsysupport@gmail.com" style="color: #2563eb;">eyeopsysupport@gmail.com</a>
        </div>
      </div>
    `,
  }).catch((err) => console.warn("Failed to dispatch confirmation email:", err));

  return NextResponse.json({
    success: true,
    message: isBulk
      ? "Your wholesale bulk purchase order has been placed successfully!"
      : "Your order has been placed successfully!",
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
