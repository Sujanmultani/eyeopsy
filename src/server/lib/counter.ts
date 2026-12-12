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

export async function generateOrderNumber(
  session?: mongoose.ClientSession
): Promise<string> {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const key = `ORD-${dateStr}`;
  const seq = await getNextSequence(key, session);
  const padded = String(seq).padStart(4, "0");
  return `EOP-ORD-${dateStr}-${padded}`;
}

export async function generateRetailOrderNumber(
  session?: mongoose.ClientSession
): Promise<string> {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const key = `RET-ORD-${dateStr}`;
  const seq = await getNextSequence(key, session);
  const padded = String(seq).padStart(4, "0");
  return `EOP-RET-${dateStr}-${padded}`;
}

export function getFinancialYear(date: Date = new Date()): string {
  const month = date.getMonth(); // 0 is January, 3 is April
  const year = date.getFullYear();
  const startYear = month >= 3 ? year : year - 1;
  const endYear = startYear + 1;
  return `${startYear}-${String(endYear).slice(-2)}`;
}

export async function generateInvoiceNumber(
  prefix: string = "EOP",
  session?: mongoose.ClientSession,
  date: Date = new Date()
): Promise<string> {
  const fy = getFinancialYear(date);
  const key = `INV_${prefix}_${fy}`;
  const seq = await getNextSequence(key, session);
  const padded = String(seq).padStart(5, "0");
  return `${prefix}/${fy}/${padded}`;
}

export async function generateQuotationNumber(
  session?: mongoose.ClientSession,
  date: Date = new Date()
): Promise<string> {
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const key = `QTN-${dateStr}`;
  const seq = await getNextSequence(key, session);
  const padded = String(seq).padStart(4, "0");
  return `EOP-QTN-${dateStr}-${padded}`;
}

export async function generateTicketNumber(
  session?: mongoose.ClientSession,
  date: Date = new Date()
): Promise<string> {
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const key = `TKT-${dateStr}`;
  const seq = await getNextSequence(key, session);
  const padded = String(seq).padStart(4, "0");
  return `TKT-${dateStr}-${padded}`;
}

