import { Counter } from "@/server/models/Counter";
import mongoose from "mongoose";

export async function getNextSequence(
  key: string,
  session?: mongoose.ClientSession
): Promise<number> {
  const options = {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
    ...(session ? { session } : {}),
  };

  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    options
  );

  return counter?.seq ?? 1;
}

export async function generateApplicationId(
  session?: mongoose.ClientSession
): Promise<string> {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const key = `APP-${dateStr}`;
  const seq = await getNextSequence(key, session);
  const padded = String(seq).padStart(4, "0");
  return `EOP-APP-${dateStr}-${padded}`;
}

export async function generateMerchantCode(
  session?: mongoose.ClientSession
): Promise<string> {
  const key = "MERCHANT_CODE";
  const seq = await getNextSequence(key, session);
  const padded = String(seq).padStart(5, "0");
  return `EOP-MER-${padded}`;
}
