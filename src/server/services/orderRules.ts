import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { Settings, MinQtyScope, ISettings } from "@/server/models/Settings";
import { logAudit } from "@/server/lib/audit";

export interface OrderItemLine {
  productId?: string;
  quantity: number;
  [key: string]: unknown;
}

export class MinQuantityError extends Error {
  public readonly code = "MIN_QTY_NOT_MET" as const;
  public readonly required: number;
  public readonly current: number;
  public readonly scope: MinQtyScope;
  public readonly productId?: string;

  constructor(
    required: number,
    current: number,
    scope: MinQtyScope = "cart_total",
    productId?: string
  ) {
    const scopeMsg = scope === "per_product" ? "per product" : "across cart";
    super(
      `Minimum order quantity not met (${scopeMsg}). Required: ${required} units, provided: ${current} units.`
    );
    this.name = "MinQuantityError";
    this.required = required;
    this.current = current;
    this.scope = scope;
    this.productId = productId;
  }
}

/**
 * Retrieves the global platform settings document (creates default if non-existent).
 */
export async function getPlatformSettings(session?: mongoose.ClientSession): Promise<ISettings> {
  await connectToDatabase();

  const settings = await Settings.findOne({ key: "global" }).session(session || null);
  if (settings) {
    return settings as unknown as ISettings;
  }

  const created = await Settings.create(
    [
      {
        key: "global",
        firstOrderMinQty: 50,
        repeatOrderMinQty: 100,
        minQtyScope: "cart_total",
      },
    ],
    session ? { session } : {}
  );

  return created[0] as unknown as ISettings;
}

/**
 * Updates platform minimum order settings with mandatory reason and immutable audit trail.
 */
export async function updatePlatformSettings(params: {
  adminId: string;
  firstOrderMinQty?: number;
  repeatOrderMinQty?: number;
  minQtyScope?: MinQtyScope;
  reason: string;
  ip?: string;
}): Promise<ISettings> {
  await connectToDatabase();

  if (!params.reason || params.reason.trim().length === 0) {
    throw new Error("A justification reason is required to update platform settings");
  }

  const existing = await getPlatformSettings();

  const beforeSnapshot = {
    firstOrderMinQty: existing.firstOrderMinQty,
    repeatOrderMinQty: existing.repeatOrderMinQty,
    minQtyScope: existing.minQtyScope,
  };

  if (params.firstOrderMinQty !== undefined) {
    if (params.firstOrderMinQty < 1 || !Number.isInteger(params.firstOrderMinQty)) {
      throw new Error("firstOrderMinQty must be an integer >= 1");
    }
    existing.firstOrderMinQty = params.firstOrderMinQty;
  }

  if (params.repeatOrderMinQty !== undefined) {
    if (params.repeatOrderMinQty < 1 || !Number.isInteger(params.repeatOrderMinQty)) {
      throw new Error("repeatOrderMinQty must be an integer >= 1");
    }
    existing.repeatOrderMinQty = params.repeatOrderMinQty;
  }

  if (params.minQtyScope !== undefined) {
    if (!["cart_total", "per_product"].includes(params.minQtyScope)) {
      throw new Error("minQtyScope must be either 'cart_total' or 'per_product'");
    }
    existing.minQtyScope = params.minQtyScope;
  }

  existing.updatedBy = new mongoose.Types.ObjectId(params.adminId);
  const updated = await existing.save();

  await logAudit({
    actorId: params.adminId,
    actorRole: "admin",
    action: "UPDATE_PLATFORM_SETTINGS",
    entityType: "Settings",
    entityId: updated._id.toString(),
    before: beforeSnapshot,
    after: {
      firstOrderMinQty: updated.firstOrderMinQty,
      repeatOrderMinQty: updated.repeatOrderMinQty,
      minQtyScope: updated.minQtyScope,
    },
    reason: params.reason.trim(),
    ip: params.ip,
  });

  return updated;
}

/**
 * Returns the required minimum order quantity for a merchant:
 * - firstOrderMinQty if completedOrderCount === 0
 * - repeatOrderMinQty if completedOrderCount > 0
 */
export async function getRequiredMinQty(
  merchantId: string | mongoose.Types.ObjectId,
  session?: mongoose.ClientSession
): Promise<{
  requiredMinQty: number;
  isFirstOrder: boolean;
  minQtyScope: MinQtyScope;
  completedOrderCount: number;
}> {
  await connectToDatabase();

  const merchant = await Merchant.findById(merchantId).session(session || null);

  if (!merchant) {
    throw new Error("Merchant not found");
  }

  const settings = await getPlatformSettings(session);
  const completedCount = merchant.completedOrderCount || 0;
  const isFirstOrder = completedCount === 0;
  const requiredMinQty = isFirstOrder ? settings.firstOrderMinQty : settings.repeatOrderMinQty;

  return {
    requiredMinQty,
    isFirstOrder,
    minQtyScope: settings.minQtyScope,
    completedOrderCount: completedCount,
  };
}

/**
 * Validates order item lines against the merchant's required minimum quantity.
 * Throws MinQuantityError ({ code: "MIN_QTY_NOT_MET", required, current, scope, productId }) if violated.
 */
export async function validateOrderQuantity(
  merchantId: string | mongoose.Types.ObjectId,
  lines: OrderItemLine[],
  session?: mongoose.ClientSession
): Promise<{
  valid: true;
  requiredMinQty: number;
  currentQuantity: number;
  isFirstOrder: boolean;
  minQtyScope: MinQtyScope;
}> {
  const { requiredMinQty, isFirstOrder, minQtyScope } = await getRequiredMinQty(
    merchantId,
    session
  );

  if (!lines || !Array.isArray(lines) || lines.length === 0) {
    throw new MinQuantityError(requiredMinQty, 0, minQtyScope);
  }

  if (minQtyScope === "per_product") {
    let total = 0;
    for (const line of lines) {
      const lineQty = Number(line.quantity) || 0;
      if (lineQty < requiredMinQty) {
        throw new MinQuantityError(requiredMinQty, lineQty, "per_product", line.productId);
      }
      total += lineQty;
    }
    return {
      valid: true,
      requiredMinQty,
      currentQuantity: total,
      isFirstOrder,
      minQtyScope,
    };
  }

  // minQtyScope === "cart_total"
  const totalQuantity = lines.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  if (totalQuantity < requiredMinQty) {
    throw new MinQuantityError(requiredMinQty, totalQuantity, "cart_total");
  }

  return {
    valid: true,
    requiredMinQty,
    currentQuantity: totalQuantity,
    isFirstOrder,
    minQtyScope,
  };
}

/**
 * Atomically increments completedOrderCount when a payment is captured.
 * Must be executed strictly inside the payment captured transaction / webhook.
 */
export async function incrementMerchantCompletedOrders(
  merchantId: string | mongoose.Types.ObjectId,
  orderId: string,
  session?: mongoose.ClientSession
): Promise<number> {
  await connectToDatabase();

  const updatedMerchant = await Merchant.findByIdAndUpdate(
    merchantId,
    { $inc: { completedOrderCount: 1 } },
    { new: true, ...(session ? { session } : {}) }
  );

  if (!updatedMerchant) {
    throw new Error(`Merchant ${merchantId} not found while incrementing completedOrderCount`);
  }

  return updatedMerchant.completedOrderCount;
}

/**
 * Reverses/decrements completedOrderCount when an order is cancelled or fully refunded.
 * Records an immutable reversing audit log entry.
 */
export async function decrementMerchantCompletedOrders(params: {
  merchantId: string | mongoose.Types.ObjectId;
  orderId: string;
  reason: string;
  actorId?: string;
  ip?: string;
  session?: mongoose.ClientSession;
}): Promise<number> {
  await connectToDatabase();

  const merchant = await Merchant.findById(params.merchantId).session(params.session || null);
  if (!merchant) {
    throw new Error(`Merchant ${params.merchantId} not found while reversing completedOrderCount`);
  }

  const beforeCount = merchant.completedOrderCount || 0;
  if (beforeCount <= 0) {
    return 0; // cannot decrement below 0
  }

  const updatedMerchant = await Merchant.findByIdAndUpdate(
    params.merchantId,
    { $inc: { completedOrderCount: -1 } },
    { new: true, ...(params.session ? { session: params.session } : {}) }
  );

  const afterCount = updatedMerchant?.completedOrderCount ?? Math.max(0, beforeCount - 1);

  await logAudit({
    actorId: params.actorId || "system",
    actorRole: params.actorId ? "admin" : "system",
    action: "REVERSE_COMPLETED_ORDER_COUNT",
    entityType: "Merchant",
    entityId: merchant._id.toString(),
    before: { completedOrderCount: beforeCount },
    after: { completedOrderCount: afterCount },
    reason: `Reversal for order ${params.orderId}: ${params.reason}`,
    ip: params.ip,
  });

  return afterCount;
}
