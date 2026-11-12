import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { StockSummary } from "@/server/models/StockSummary";
import { StockLedger } from "@/server/models/StockLedger";
import { Product } from "@/server/models/Product";

export interface ReservationLine {
  productId: string | mongoose.Types.ObjectId;
  variantSku: string;
  qty: number;
}

/**
 * Atomically reserves inventory for an order inside a MongoDB transaction.
 * Uses conditional $inc with { available: { $gte: qty } } filter so concurrent orders cannot oversell.
 * Throws OUT_OF_STOCK error if insufficient inventory.
 */
export async function reserveStock(
  orderId: string | mongoose.Types.ObjectId,
  lines: ReservationLine[],
  session?: mongoose.ClientSession
): Promise<void> {
  await connectToDatabase();

  const orderIdStr = orderId.toString();

  for (const line of lines) {
    const qty = Math.max(0, Math.floor(Number(line.qty) || 0));
    if (qty <= 0) continue;

    // Check if variant is stock-tracked
    const productQuery = Product.findById(line.productId);
    if (session) productQuery.session(session);
    const product = await productQuery;

    if (!product) {
      throw new Error(`Product not found: ${line.productId}`);
    }

    const variant = product.variants.find((v) => v.variantSku === line.variantSku);
    if (variant && variant.stockTracked === false) {
      // Non-tracked inventory (e.g. customized digital Rx services)
      continue;
    }

    // Atomic conditional update: only decrement available if available >= qty
    const updatedSummary = await StockSummary.findOneAndUpdate(
      {
        variantSku: line.variantSku,
        available: { $gte: qty },
      },
      {
        $inc: {
          available: -qty,
          reserved: qty,
        },
      },
      {
        ...(session ? { session } : {}),
        new: true,
      }
    );

    if (!updatedSummary) {
      // Fetch current available for informative error message
      const current = await StockSummary.findOne({ variantSku: line.variantSku });
      const availableUnits = current?.available ?? 0;
      throw new Error(
        `OUT_OF_STOCK: Insufficient stock for variant ${line.variantSku} (${variant?.label || line.variantSku}). Requested: ${qty}, Available: ${availableUnits}`
      );
    }

    // Append-only ledger entry for reservation
    await StockLedger.create(
      [
        {
          productId: new mongoose.Types.ObjectId(line.productId),
          variantSku: line.variantSku,
          type: "reserve",
          qty: -qty, // negative indicates stock held away from available pool
          refType: "order",
          refId: orderIdStr,
          reason: `Reserved for Order ${orderIdStr}`,
        },
      ],
      session ? { session } : {}
    );
  }
}

/**
 * Releases reserved stock back to available when an order is cancelled, expired, or refunded.
 * Must run inside a MongoDB transaction.
 */
export async function releaseStock(
  orderId: string | mongoose.Types.ObjectId,
  session?: mongoose.ClientSession
): Promise<number> {
  await connectToDatabase();

  const orderIdStr = orderId.toString();

  // Find all reserves made for this order
  const reserveQuery = StockLedger.find({
    refType: "order",
    refId: orderIdStr,
    type: "reserve",
  });
  if (session) reserveQuery.session(session);
  const reserves = await reserveQuery;

  if (!reserves || reserves.length === 0) {
    return 0;
  }

  // Check if this order was already released (idempotency check)
  const releaseQuery = StockLedger.find({
    refType: "order",
    refId: orderIdStr,
    type: "release",
  });
  if (session) releaseQuery.session(session);
  const existingReleases = await releaseQuery;

  if (existingReleases.length >= reserves.length) {
    return 0; // already released, avoid double-releasing
  }

  let releasedItems = 0;

  for (const reserve of reserves) {
    const qtyToRelease = Math.abs(reserve.qty);

    // Atomically move from reserved back to available
    await StockSummary.findOneAndUpdate(
      {
        variantSku: reserve.variantSku,
        reserved: { $gte: qtyToRelease },
      },
      {
        $inc: {
          reserved: -qtyToRelease,
          available: qtyToRelease,
        },
      },
      session ? { session } : {}
    );

    // Append release ledger record
    await StockLedger.create(
      [
        {
          productId: reserve.productId,
          variantSku: reserve.variantSku,
          type: "release",
          qty: qtyToRelease,
          refType: "order",
          refId: orderIdStr,
          reason: `Released from cancelled/expired order ${orderIdStr}`,
        },
      ],
      session ? { session } : {}
    );

    releasedItems++;
  }

  return releasedItems;
}

/**
 * Admin: Add Stock Receipt or Manual Adjustment with mandatory reason.
 */
export async function addStockReceiptOrAdjustment(params: {
  productId: string;
  variantSku: string;
  type: "receipt" | "adjustment";
  qty: number;
  reason: string;
  actorId: string;
  refId?: string;
  session?: mongoose.ClientSession;
}): Promise<void> {
  await connectToDatabase();

  if (!params.reason || params.reason.trim().length === 0) {
    throw new Error("A reason is mandatory for any stock entry or adjustment");
  }

  const { productId, variantSku, type, qty, reason, actorId, refId, session } = params;

  // Upsert or update StockSummary
  await StockSummary.findOneAndUpdate(
    { variantSku },
    {
      $setOnInsert: {
        productId: new mongoose.Types.ObjectId(productId),
        variantSku,
        reserved: 0,
        damaged: 0,
        reorderLevel: 10,
      },
      $inc: { available: qty },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
      ...(session ? { session } : {}),
    }
  );

  // Append ledger entry
  await StockLedger.create(
    [
      {
        productId: new mongoose.Types.ObjectId(productId),
        variantSku,
        type,
        qty,
        refType: type === "receipt" ? "purchase_receipt" : "admin_adjustment",
        refId,
        reason: reason.trim(),
        actorId,
      },
    ],
    session ? { session } : {}
  );
}

/**
 * Records stock sale when an order moves to "shipped".
 * Reduces reserved stock and creates a "sale" ledger record.
 */
export async function recordSaleStock(
  orderId: string | mongoose.Types.ObjectId,
  session?: mongoose.ClientSession
): Promise<number> {
  await connectToDatabase();

  const orderIdStr = orderId.toString();

  // Find all reserves made for this order
  const reserveQuery = StockLedger.find({
    refType: "order",
    refId: orderIdStr,
    type: "reserve",
  });
  if (session) reserveQuery.session(session);
  const reserves = await reserveQuery;

  if (!reserves || reserves.length === 0) {
    return 0;
  }

  // Idempotency check: see if sale already recorded
  const saleQuery = StockLedger.find({
    refType: "order",
    refId: orderIdStr,
    type: "sale",
  });
  if (session) saleQuery.session(session);
  const existingSales = await saleQuery;

  if (existingSales.length >= reserves.length) {
    return 0; // already recorded
  }

  let saleCount = 0;

  for (const reserve of reserves) {
    const qtySold = Math.abs(reserve.qty);

    // Atomically reduce reserved pool
    await StockSummary.findOneAndUpdate(
      {
        variantSku: reserve.variantSku,
        reserved: { $gte: qtySold },
      },
      {
        $inc: { reserved: -qtySold },
      },
      session ? { session } : {}
    );

    // Append sale ledger entry
    await StockLedger.create(
      [
        {
          productId: reserve.productId,
          variantSku: reserve.variantSku,
          type: "sale",
          qty: -qtySold,
          refType: "order",
          refId: orderIdStr,
          reason: `Order ${orderIdStr} shipped - stock sold`,
        },
      ],
      session ? { session } : {}
    );

    saleCount++;
  }

  return saleCount;
}

/**
 * Restores returned stock to available when an order is marked as "returned".
 * Appends a "return" ledger record.
 */
export async function recordReturnStock(
  orderId: string | mongoose.Types.ObjectId,
  session?: mongoose.ClientSession
): Promise<number> {
  await connectToDatabase();

  const orderIdStr = orderId.toString();

  // Find all sales made for this order
  const saleQuery = StockLedger.find({
    refType: "order",
    refId: orderIdStr,
    type: "sale",
  });
  if (session) saleQuery.session(session);
  const sales = await saleQuery;

  if (!sales || sales.length === 0) {
    return 0;
  }

  // Idempotency check
  const returnQuery = StockLedger.find({
    refType: "order",
    refId: orderIdStr,
    type: "return",
  });
  if (session) returnQuery.session(session);
  const existingReturns = await returnQuery;

  if (existingReturns.length >= sales.length) {
    return 0;
  }

  let returnCount = 0;

  for (const sale of sales) {
    const qtyReturned = Math.abs(sale.qty);

    // Atomically increment available pool
    await StockSummary.findOneAndUpdate(
      { variantSku: sale.variantSku },
      {
        $inc: { available: qtyReturned },
      },
      session ? { session } : {}
    );

    // Append return ledger entry
    await StockLedger.create(
      [
        {
          productId: sale.productId,
          variantSku: sale.variantSku,
          type: "return",
          qty: qtyReturned,
          refType: "order",
          refId: orderIdStr,
          reason: `Order ${orderIdStr} returned - stock restored`,
        },
      ],
      session ? { session } : {}
    );

    returnCount++;
  }

  return returnCount;
}

