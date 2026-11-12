import crypto from "crypto";
import { NextRequest } from "next/server";
import { env } from "@/server/lib/env";

export function verifyCronAuthorization(req: NextRequest): boolean {
  const authHeader = req.headers.get("authorization");
  const cronSecret = env.CRON_SECRET;

  if (!cronSecret || !authHeader) {
    return false;
  }

  const expected = `Bearer ${cronSecret}`;
  const authHash = crypto.createHash("sha256").update(authHeader).digest();
  const expectedHash = crypto.createHash("sha256").update(expected).digest();

  return crypto.timingSafeEqual(authHash, expectedHash);
}
