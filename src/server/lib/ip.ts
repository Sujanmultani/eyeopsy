import { NextRequest } from "next/server";

/**
 * Extracts and sanitizes the client IP address from request headers.
 * Uses the first client IP in x-forwarded-for if present, falling back to x-real-ip,
 * or 127.0.0.1. Validates and strips invalid characters.
 */
export function getClientIp(req: NextRequest | Request): string {
  try {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) {
      const firstIp = forwarded.split(",")[0]?.trim();
      if (firstIp && /^[\da-fA-F.:]+$/.test(firstIp)) {
        return firstIp;
      }
    }

    const realIp = req.headers.get("x-real-ip")?.trim();
    if (realIp && /^[\da-fA-F.:]+$/.test(realIp)) {
      return realIp;
    }
  } catch {
    // ignore
  }

  return "127.0.0.1";
}
