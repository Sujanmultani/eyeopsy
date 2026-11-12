import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Product, IProduct } from "@/server/models/Product";
import { Merchant } from "@/server/models/Merchant";
import { Offer, IOffer } from "@/server/models/Offer";
import { getPlatformSettings } from "@/server/services/orderRules";

export interface InputCartLine {
  productId: string | mongoose.Types.ObjectId;
  variantSku: string;
  qty: number;
  [key: string]: unknown;
}

export interface CalculatedOrderLine {
  productId: mongoose.Types.ObjectId;
  variantSku: string;
  name: string;
  sku: string;
  hsn: string;
  qty: number;
  unitPricePaise: number;
  gstRatePercent: number;
  lineSubtotalPaise: number;
  lineDiscountPaise: number;
  lineGstPaise: number;
  lineTotalPaise: number;
  cgstPaise?: number;
  sgstPaise?: number;
  igstPaise?: number;
  trialEligible: boolean;
}

export interface CalculatedCartResult {
  lines: CalculatedOrderLine[];
  totalQty: number;
  subtotalPaise: number;
  discountPaise: number;
  gstPaise: number;
  shippingPaise: number;
  grandTotalPaise: number;
  isInterState: boolean;
  merchantState: string;
  sellerState: string;
  isVerifiedMerchant: boolean;
  gstBreakup: {
    isInterState: boolean;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
  };
  appliedOffers: Array<{
    offerId: mongoose.Types.ObjectId;
    title: string;
    discountPaise: number;
    code?: string;
  }>;
  eligibleOffers: Array<{
    offerId: string;
    title: string;
    type: string;
    value: number;
    minOrderPaise: number;
  }>;
}

/**
 * Server-side Cart & Pricing Engine.
 * Never trusts prices, taxes, or discounts from the frontend.
 * Always reads from MongoDB database models.
 */
export async function calculateCart(
  merchantId: string | mongoose.Types.ObjectId,
  inputLines: InputCartLine[],
  session?: mongoose.ClientSession
): Promise<CalculatedCartResult> {
  await connectToDatabase();

  if (!inputLines || !Array.isArray(inputLines) || inputLines.length === 0) {
    throw new Error("Cart must contain at least one item line");
  }

  // 1. Fetch Merchant Details (for verification status & state tax jurisdiction)
  const merchantQuery = Merchant.findById(merchantId);
  if (session) merchantQuery.session(session);
  const merchant = await merchantQuery;
  if (!merchant) {
    throw new Error("Merchant not found");
  }

  const isVerifiedMerchant = merchant.status === "approved";
  const merchantState = merchant.address?.state?.trim() || "Gujarat";
  const sellerState = (process.env.SELLER_STATE || "Gujarat").trim();
  const isInterState = merchantState.toLowerCase() !== sellerState.toLowerCase();

  // 2. Fetch all products referenced in the cart
  const productIds = inputLines.map((l) => new mongoose.Types.ObjectId(l.productId));
  const productQuery = Product.find({ _id: { $in: productIds } });
  if (session) productQuery.session(session);
  const products = await productQuery;

  const productMap = new Map<string, IProduct>();
  for (const p of products) {
    productMap.set(p._id.toString(), p);
  }

  // 3. Process line items and compute subtotal
  let rawSubtotalPaise = 0;
  let totalQty = 0;
  const processedLines: Array<{
    product: IProduct;
    variantSku: string;
    qty: number;
    unitPricePaise: number;
    gstRatePercent: number;
    lineSubtotalPaise: number;
  }> = [];

  for (const line of inputLines) {
    const qty = Math.max(0, Math.floor(Number(line.qty) || 0));
    if (qty <= 0) continue;

    const prodIdStr = line.productId.toString();
    const product = productMap.get(prodIdStr);
    if (!product || product.status !== "active") {
      throw new Error(`Product not found or inactive: ${prodIdStr}`);
    }

    const variant = product.variants.find((v) => v.variantSku === line.variantSku);
    if (!variant) {
      throw new Error(
        `Variant ${line.variantSku} not found for product ${product.name} (${product.sku})`
      );
    }

    // MANDATORY PRICING RULE:
    // If merchant is approved/verified, pick merchantPricePaise (or eligible volume tier).
    // If unverified, pick retailPricePaise.
    let unitPricePaise = isVerifiedMerchant
      ? variant.merchantPricePaise
      : variant.retailPricePaise;

    if (isVerifiedMerchant && variant.tiers && variant.tiers.length > 0) {
      const sortedTiers = [...variant.tiers].sort((a, b) => a.minQty - b.minQty);
      const eligibleTier = sortedTiers
        .filter((t) => qty >= t.minQty)
        .pop();
      if (eligibleTier) {
        unitPricePaise = eligibleTier.pricePaise;
      }
    }

    const lineSubtotalPaise = unitPricePaise * qty;
    rawSubtotalPaise += lineSubtotalPaise;
    totalQty += qty;

    processedLines.push({
      product,
      variantSku: variant.variantSku,
      qty,
      unitPricePaise,
      gstRatePercent: product.gstRatePercent ?? 18,
      lineSubtotalPaise,
    });
  }

  if (processedLines.length === 0) {
    throw new Error("Cart has zero quantity across all lines");
  }

  // 4. Offer Engine: Evaluate Eligible Offers based on Subtotal & Amount Bands
  const settings = await getPlatformSettings(session);
  const offerQuery = Offer.find({
    status: "active",
    validFrom: { $lte: new Date() },
    $or: [{ validTo: null }, { validTo: { $gte: new Date() } }],
  });
  if (session) offerQuery.session(session);
  const activeOffers = await offerQuery;

  // Filter offers by current subtotal and bands
  const eligibleOffersList: IOffer[] = [];
  const appliedOffersList: Array<{
    offerId: mongoose.Types.ObjectId;
    title: string;
    discountPaise: number;
    code?: string;
  }> = [];

  let totalDiscountPaise = 0;

  for (const offer of activeOffers) {
    if (rawSubtotalPaise >= offer.minOrderPaise) {
      // Check if offer belongs to current band in settings
      const matchingBand = settings.offerBands?.find(
        (band) =>
          rawSubtotalPaise >= band.minPaise &&
          (band.maxPaise === null || rawSubtotalPaise < band.maxPaise)
      );

      // If bands are configured and offer is listed or general
      if (!matchingBand || matchingBand.offerIds.length === 0 || matchingBand.offerIds.some(id => id.equals(offer._id as mongoose.Types.ObjectId))) {
        eligibleOffersList.push(offer);
      }
    }
  }

  // Apply best eligible discount if available
  if (eligibleOffersList.length > 0) {
    let bestDiscount = 0;
    let bestOffer: IOffer | null = null;

    for (const off of eligibleOffersList) {
      let calc = 0;
      if (off.type === "percent") {
        calc = Math.round((rawSubtotalPaise * off.value) / 100);
      } else if (off.type === "flat") {
        calc = Math.min(rawSubtotalPaise, off.value);
      }
      if (calc > bestDiscount) {
        bestDiscount = calc;
        bestOffer = off;
      }
    }

    if (bestOffer && bestDiscount > 0) {
      totalDiscountPaise = bestDiscount;
      appliedOffersList.push({
        offerId: bestOffer._id as mongoose.Types.ObjectId,
        title: bestOffer.title,
        discountPaise: bestDiscount,
      });
    }
  }

  // 5. GST Engine per line item (with documented rounding rule)
  // Rounding Rule: Math.round() on each line's GST in paise.
  // Intra-state (Gujarat to Gujarat) -> CGST 50% + SGST 50%
  // Inter-state (Gujarat to Other State) -> IGST 100%
  let totalGstPaise = 0;
  let totalCgstPaise = 0;
  let totalSgstPaise = 0;
  let totalIgstPaise = 0;

  const finalLines: CalculatedOrderLine[] = processedLines.map((line) => {
    // Apportion discount proportionately across lines if any
    const lineDiscount =
      rawSubtotalPaise > 0
        ? Math.round((line.lineSubtotalPaise / rawSubtotalPaise) * totalDiscountPaise)
        : 0;

    const taxableAmount = Math.max(0, line.lineSubtotalPaise - lineDiscount);
    const lineGstPaise = Math.round((taxableAmount * line.gstRatePercent) / 100);

    let cgstPaise = 0;
    let sgstPaise = 0;
    let igstPaise = 0;

    if (isInterState) {
      igstPaise = lineGstPaise;
      totalIgstPaise += igstPaise;
    } else {
      cgstPaise = Math.round(lineGstPaise / 2);
      sgstPaise = lineGstPaise - cgstPaise; // Guarantees cgst + sgst = lineGstPaise
      totalCgstPaise += cgstPaise;
      totalSgstPaise += sgstPaise;
    }

    totalGstPaise += lineGstPaise;
    const lineTotalPaise = line.lineSubtotalPaise - lineDiscount + lineGstPaise;

    return {
      productId: line.product._id as mongoose.Types.ObjectId,
      variantSku: line.variantSku,
      name: line.product.name,
      sku: line.product.sku,
      hsn: line.product.hsn,
      qty: line.qty,
      unitPricePaise: line.unitPricePaise,
      gstRatePercent: line.gstRatePercent,
      lineSubtotalPaise: line.lineSubtotalPaise,
      lineDiscountPaise: lineDiscount,
      lineGstPaise,
      lineTotalPaise,
      cgstPaise,
      sgstPaise,
      igstPaise,
      trialEligible: Boolean(line.product.trialEligible),
    };
  });

  const shippingPaise = 0; // 0 for now as per spec
  // Rule: grandTotalPaise = sum of parts
  const grandTotalPaise = rawSubtotalPaise - totalDiscountPaise + totalGstPaise + shippingPaise;

  return {
    lines: finalLines,
    totalQty,
    subtotalPaise: rawSubtotalPaise,
    discountPaise: totalDiscountPaise,
    gstPaise: totalGstPaise,
    shippingPaise,
    grandTotalPaise,
    isInterState,
    merchantState,
    sellerState,
    isVerifiedMerchant,
    appliedOffers: appliedOffersList,
    eligibleOffers: eligibleOffersList.map((o) => ({
      offerId: (o._id as mongoose.Types.ObjectId).toString(),
      title: o.title,
      type: o.type,
      value: o.value,
      minOrderPaise: o.minOrderPaise,
    })),
    gstBreakup: {
      isInterState,
      cgstPaise: totalCgstPaise,
      sgstPaise: totalSgstPaise,
      igstPaise: totalIgstPaise,
    },
  };
}
