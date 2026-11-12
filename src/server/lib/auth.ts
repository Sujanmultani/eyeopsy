import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { env } from "@/server/lib/env";
import { connectToDatabase } from "@/server/lib/db";
import { User } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";
import { SESSION_COOKIE_NAME, SessionPayload, getSessionCookieName } from "./session-types";

export { SESSION_COOKIE_NAME, getSessionCookieName, type SessionPayload };

export interface ChallengePayload {
  challengeId: string;
  userId: string;
  ipHash: string;
  [key: string]: unknown;
}

function getJwtSecret(): Uint8Array {
  return new TextEncoder().encode(env.JWT_SECRET);
}

export async function signChallengeToken(payload: ChallengePayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getJwtSecret());
}

export async function verifyChallengeToken(token: string): Promise<ChallengePayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as ChallengePayload;
  } catch {
    return null;
  }
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const now = Date.now();
  const lifetime = payload.role === "admin" ? "8h" : "7d";
  return new SignJWT({
    ...payload,
    createdAt: payload.createdAt || now,
    lastActiveAt: payload.lastActiveAt || now,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(lifetime)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generate6DigitOtp(): string {
  const buf = crypto.randomBytes(3);
  const num = (buf.readUIntBE(0, 3) % 900000) + 100000;
  return num.toString();
}

export async function hashOtp(otp: string): Promise<string> {
  return bcrypt.hash(otp, 10);
}

export async function compareOtp(otp: string, hash: string): Promise<boolean> {
  return bcrypt.compare(otp, hash);
}

/**
 * Validates the session token and performs live database checks:
 * 1. Checks user exists, user.status === "active", and user.tokenVersion === payload.tokenVersion.
 * 2. For merchants, queries live Merchant.status from DB and overrides session.merchantStatus.
 * Returns null if any validation check fails.
 */
export async function getServerSession(explicitToken?: string): Promise<SessionPayload | null> {
  try {
    let token = explicitToken;
    let cookieStoreRef: Awaited<ReturnType<typeof cookies>> | null = null;
    if (!token) {
      try {
        cookieStoreRef = await cookies();
        const cookieName = getSessionCookieName();
        const sessionCookie = cookieStoreRef.get(cookieName) || cookieStoreRef.get(SESSION_COOKIE_NAME);
        token = sessionCookie?.value;
      } catch {
        // cookies() may fail outside request context
      }
    }

    if (!token) {
      return null;
    }

    const payload = await verifySessionToken(token);
    if (!payload || !payload.userId || !mongoose.Types.ObjectId.isValid(payload.userId)) {
      return null;
    }

    const now = Date.now();
    const createdAt = typeof payload.createdAt === "number" ? payload.createdAt : now;
    const lastActiveAt = typeof payload.lastActiveAt === "number" ? payload.lastActiveAt : now;

    const isAdmin = payload.role === "admin";
    const absoluteLifetime = isAdmin ? 8 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    const idleTimeout = isAdmin ? 30 * 60 * 1000 : 24 * 60 * 60 * 1000;

    if (now - createdAt > absoluteLifetime) {
      return null;
    }

    if (now - lastActiveAt > idleTimeout) {
      return null;
    }

    await connectToDatabase();
    const user = await User.findById(payload.userId)
      .select("status role adminRole tokenVersion email")
      .lean();

    if (!user || user.status !== "active" || (user.tokenVersion || 0) !== (payload.tokenVersion || 0)) {
      return null;
    }

    const adminRole = user.role === "admin" ? (user.adminRole || "super_admin") : undefined;

    let merchantStatus: string | undefined = payload.merchantStatus;
    let merchantCode: string | undefined = payload.merchantCode;
    let applicationId: string | undefined = payload.applicationId;

    if (user.role === "merchant") {
      const merchant = await Merchant.findOne({ userId: user._id })
        .select("status merchantCode applicationId")
        .lean();

      if (!merchant) {
        return null;
      }

      // Re-read live Merchant.status from DB so approval or suspension takes effect immediately
      merchantStatus = merchant.status;
      if (merchant.merchantCode) merchantCode = merchant.merchantCode;
      if (merchant.applicationId) applicationId = merchant.applicationId;
    }

    // Refresh lastActiveAt token at most once per minute
    if (!explicitToken && cookieStoreRef && (now - lastActiveAt >= 60 * 1000)) {
      try {
        const refreshedPayload: SessionPayload = {
          ...payload,
          adminRole,
          lastActiveAt: now,
          merchantStatus,
          merchantCode,
          applicationId,
        };
        const newToken = await signSessionToken(refreshedPayload);
        const cookieName = getSessionCookieName();
        const isProd = process.env.NODE_ENV === "production";
        cookieStoreRef.set(cookieName, newToken, {
          httpOnly: true,
          secure: isProd,
          sameSite: "lax",
          path: "/",
          maxAge: isAdmin ? 8 * 60 * 60 : 7 * 24 * 60 * 60,
        });
      } catch {
        // Read-only cookie context in some Next.js render phases
      }
    }

    return {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      adminRole,
      status: user.status,
      tokenVersion: user.tokenVersion || 0,
      createdAt,
      lastActiveAt: now,
      merchantStatus,
      merchantCode,
      applicationId,
    };
  } catch {
    return null;
  }
}
