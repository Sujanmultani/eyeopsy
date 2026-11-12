import mongoose from "mongoose";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { Settings, MinQtyScope, ISettings } from "@/server/models/Settings";
import { Order } from "@/server/models/Order";
import { Product } from "@/server/models/Product";
import { logAudit } from "@/server/lib/audit";

export interface OrderItemLine {
  productId?: string | mongoose.Types.ObjectId;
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
        trialEnabled: false,
        trialQty: 10,
        reservationMinutes: 30,
        defaultGstPercent: 18,
        offerBands: [
          { minPaise: 0, maxPaise: 2000000, offerIds: [] },
          { minPaise: 2000000, maxPaise: 5000000, offerIds: [] },
          { minPaise: 5000000, maxPaise: null, offerIds: [] },
        ],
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
  trialEnabled?: boolean;
  trialQty?: number;
  reservationMinutes?: number;
  defaultGstPercent?: number;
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
    trialEnabled: existing.trialEnabled,
    trialQty: existing.trialQty,
    reservationMinutes: existing.reservationMinutes,
    defaultGstPercent: existing.defaultGstPercent,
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

  if (params.trialEnabled !== undefined) {
    existing.trialEnabled = Boolean(params.trialEnabled);
  }

  if (params.trialQty !== undefined) {
    if (params.trialQty < 1 || !Number.isInteger(params.trialQty)) {
      throw new Error("trialQty must be an integer >= 1");
    }
    existing.trialQty = params.trialQty;
  }

  if (params.reservationMinutes !== undefined) {
    if (params.reservationMinutes < 5 || !Number.isInteger(params.reservationMinutes)) {
      throw new Error("reservationMinutes must be an integer >= 5");
    }
    existing.reservationMinutes = params.reservationMinutes;
  }

  if (params.defaultGstPercent !== undefined) {
    existing.defaultGstPercent = params.defaultGstPercent;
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
      trialEnabled: updated.trialEnabled,
      trialQty: updated.trialQty,
      reservationMinutes: updated.reservationMinutes,
      defaultGstPercent: updated.defaultGstPercent,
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
 * Includes trial configuration and eligibility.
 */
export async function getRequiredMinQty(
  merchantId: string | mongoose.Types.ObjectId,
  session?: mongoose.ClientSession
): Promise<{
  requiredMinQty: number;
  isFirstOrder: boolean;
  minQtyScope: MinQtyScope;
  completedOrderCount: number;
  trialEnabled: boolean;
  trialQty: number;
  isTrialEligible: boolean;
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

  const isTrialEligible = Boolean(settings.trialEnabled && merchant.trialUsed === false);

  return {
    requiredMinQty,
    isFirstOrder,
    minQtyScope: settings.minQtyScope,
    completedOrderCount: completedCount,
    trialEnabled: Boolean(settings.trialEnabled),
    trialQty: settings.trialQty || 10,
    isTrialEligible,
  };
}

/**
 * Validates order item lines against the merchant's required minimum quantity or trial rules.
 * Throws MinQuantityError ({ code: "MIN_QTY_NOT_MET", required, current, scope, productId }) if violated.
 */
export async function validateOrderQuantity(
  merchantId: string | mongoose.Types.ObjectId,
  lines: OrderItemLine[],
  session?: mongoose.ClientSession,
  options?: { isTrialOrder?: boolean }
): Promise<{
  valid: true;
  requiredMinQty: number;
  currentQuantity: number;
  isFirstOrder: boolean;
  minQtyScope: MinQtyScope;
  isTrial: boolean;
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
  const minQtyScope = settings.minQtyScope;

  if (!lines || !Array.isArray(lines) || lines.length === 0) {
    throw new MinQuantityError(requiredMinQty, 0, minQtyScope);
  }

  const totalQuantity = lines.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  // Trial Handling:
  // If Settings.trialEnabled and merchant.trialUsed === false and cart contains only trialEligible products with total qty <= trialQty
  if (options?.isTrialOrder) {
    if (!settings.trialEnabled) {
      throw new Error("Trial orders are currently disabled on the platform");
    }
    if (merchant.trialUsed) {
      throw new Error("Merchant has already utilized their trial order");
    }

    // Block second trial order while another is pending_payment
    const pendingTrial = await Order.findOne({
      merchantId: merchant._id,
      isTrial: true,
      status: "pending_payment",
    }).session(session || null);

    if (pendingTrial) {
      throw new Error(
        "A trial order is already pending payment. Please complete or cancel it before starting a new one."
      );
    }

    if (totalQuantity > settings.trialQty) {
      throw new Error(
        `Trial order cannot exceed ${settings.trialQty} units. Current total: ${totalQuantity}`
      );
    }

    // Verify all products in the trial cart are trialEligible
    const productIds = lines
      .map((l) => l.productId)
      .filter(Boolean)
      .map((id) => new mongoose.Types.ObjectId(id as string));

    if (productIds.length > 0) {
      const prods = await Product.find({ _id: { $in: productIds } }).session(session || null);
      for (const prod of prods) {
        if (!prod.trialEligible) {
          throw new Error(
            `Product "${prod.name}" is not eligible for trial pack orders`
          );
        }
      }
    }

    // Trial order approved and exempt from standard MOQ
    return {
      valid: true,
      requiredMinQty: 1,
      currentQuantity: totalQuantity,
      isFirstOrder,
      minQtyScope,
      isTrial: true,
    };
  }

  // Standard Wholesale MOQ Enforcement
  if (minQtyScope === "per_product") {
    for (const line of lines) {
      const lineQty = Number(line.quantity) || 0;
      if (lineQty < requiredMinQty) {
        throw new MinQuantityError(
          requiredMinQty,
          lineQty,
          "per_product",
          line.productId?.toString()
        );
      }
    }
    return {
      valid: true,
      requiredMinQty,
      currentQuantity: totalQuantity,
      isFirstOrder,
      minQtyScope,
      isTrial: false,
    };
  }

  // minQtyScope === "cart_total"
  if (totalQuantity < requiredMinQty) {
    throw new MinQuantityError(requiredMinQty, totalQuantity, "cart_total");
  }

  return {
    valid: true,
    requiredMinQty,
    currentQuantity: totalQuantity,
    isFirstOrder,
    minQtyScope,
    isTrial: false,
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
