import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// In-memory fallback for local dev & testing
const memoryStore = new Map<string, { count: number; expiresAt: number }>();

function inMemoryRateLimit(key: string, limit: number, windowMs: number): { success: boolean; reset: number } {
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

const isRedisConfigured = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

const redis = isRedisConfigured
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

export async function checkRateLimit(
  identifier: string,
  limit: number = 5,
  windowSeconds: number = 60
): Promise<{ success: boolean; remaining?: number; reset?: number }> {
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
      console.warn("[RateLimit Error]: Falling back to in-memory rate limiter", err);
    }
  }

  const result = inMemoryRateLimit(identifier, limit, windowSeconds * 1000);
  return { success: result.success, reset: result.reset };
}
