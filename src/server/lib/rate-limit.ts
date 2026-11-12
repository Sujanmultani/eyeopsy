import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

// In-memory fallback for local dev & testing
const memoryStore = new Map<string, { count: number; expiresAt: number }>();

function inMemoryRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { success: boolean; reset: number } {
  const now = Date.now();
  const record = memoryStore.get(key);

  if (!record || record.expiresAt < now) {
    memoryStore.set(key, { count: 1, expiresAt: now + windowMs });
    return { success: true, reset: now + windowMs };
  }

  if (record.count >= limit) {
    return { success: false, reset: record.expiresAt };
  }

  record.count += 1;
  return { success: true, reset: record.expiresAt };
}

let hasLoggedUpstashWarning = false;

export const isRedisConfigured = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

if (process.env.NODE_ENV === "production" && !isRedisConfigured && !hasLoggedUpstashWarning) {
  console.error("===============================================================================");
  console.error("[CRITICAL CONFIGURATION ERROR]: Upstash Redis is NOT configured in production!");
  console.error("UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required in production.");
  console.error("Auth and OTP routes will respond with 503 Service Temporarily Unavailable.");
  console.error("===============================================================================");
  hasLoggedUpstashWarning = true;
}

const redis = isRedisConfigured
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

export function getRedisClient(): Redis | null {
  return redis;
}

export interface CheckRateLimitOptions {
  isAuthRoute?: boolean;
}

export interface RateLimitResult {
  success: boolean;
  remaining?: number;
  reset: number;
  serviceUnavailable?: boolean;
}

export async function checkRateLimit(
  identifier: string,
  limit: number = 5,
  windowSeconds: number = 60,
  options?: CheckRateLimitOptions
): Promise<RateLimitResult> {
  // Temporary bypass for rate limit:
  // When DISABLE_RATE_LIMIT=true or in non-production development mode, completely bypass attempt limits.
  if (process.env.DISABLE_RATE_LIMIT === "true" || process.env.NODE_ENV !== "production") {
    return {
      success: true,
      remaining: 9999,
      reset: Date.now() + 60000,
    };
  }

  const isProduction = process.env.NODE_ENV === "production";

  // In production without Upstash configured, fail closed for auth/OTP routes with 503 flag
  if (isProduction && !isRedisConfigured && options?.isAuthRoute) {
    if (!hasLoggedUpstashWarning) {
      console.error(
        "[CRITICAL CONFIG ERROR]: Upstash Redis is not configured in production. Failing closed with 503."
      );
      hasLoggedUpstashWarning = true;
    }
    return {
      success: false,
      remaining: 0,
      reset: Date.now() + windowSeconds * 1000,
      serviceUnavailable: true,
    };
  }

  if (redis) {
    try {
      const ratelimit = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
        analytics: false,
      });
      const result = await ratelimit.limit(identifier);
      return { success: result.success, remaining: result.remaining, reset: result.reset };
    } catch (err) {
      if (isProduction && options?.isAuthRoute) {
        return {
          success: false,
          remaining: 0,
          reset: Date.now() + windowSeconds * 1000,
          serviceUnavailable: true,
        };
      }
      console.warn("[RateLimit Error]: Falling back to in-memory rate limiter", err);
    }
  }

  const result = inMemoryRateLimit(identifier, limit, windowSeconds * 1000);
  return { success: result.success, reset: result.reset };
}

export function createServiceUnavailableResponse(): NextResponse {
  return NextResponse.json(
    { error: "Service temporarily unavailable" },
    { status: 503 }
  );
}

export function createRateLimitResponse(resetTimestamp?: number): NextResponse {
  const retryAfterSecs = resetTimestamp
    ? Math.max(1, Math.ceil((resetTimestamp - Date.now()) / 1000))
    : 60;
  const minutes = Math.max(1, Math.ceil(retryAfterSecs / 60));
  const friendlyMessage = `Too many attempts. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`;

  return NextResponse.json(
    { error: friendlyMessage },
    {
      status: 429,
      headers: {
        "Retry-After": retryAfterSecs.toString(),
      },
    }
  );
}
