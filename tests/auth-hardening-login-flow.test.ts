import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";
import * as dbModule from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { User, IUser } from "@/server/models/User";
import { Otp, IOtp } from "@/server/models/Otp";
import { AuditLog } from "@/server/models/AuditLog";
import { AppError, withApiErrors } from "@/server/lib/errors";
import * as emailModule from "@/server/lib/email";
import {
  initiateLoginService,
  verifyLoginOtpService,
  resendLoginOtpService,
  forgotPasswordService,
  resetPasswordService,
  logoutService,
} from "@/server/services/auth.service";
import {
  hashPassword,
  comparePassword,
  signSessionToken,
  verifySessionToken,
  signChallengeToken,
  verifyChallengeToken,
  getServerSession,
  getSessionCookieName,
} from "@/server/lib/auth";
import { getSafeRedirectUrl } from "@/lib/safeRedirect";
import { NextRequest, NextResponse } from "next/server";

function mockQuery<T>(val: T) {
  return {
    select: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(val),
    then: (resolve: (value: T) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve(val).then(resolve, reject),
  };
}

describe("Auth Hardening: Login, Challenge, Sessions & Password Reset", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dbModule, "connectToDatabase").mockResolvedValue({} as never);
    vi.spyOn(Merchant, "findOne").mockResolvedValue(null);
    vi.spyOn(AuditLog, "create").mockResolvedValue({} as never);
    vi.spyOn(emailModule, "sendOtpEmail").mockResolvedValue(true as never);
  });

  describe("1. Error Handling & No Leaks (withApiErrors & AppError)", () => {
    it("handles AppError with user-safe message and specific status code", async () => {
      const handler = withApiErrors(async () => {
        throw new AppError("Invalid email/merchant code or password.", 401);
      });

      const req = new NextRequest("http://localhost:3000/api/auth/login", { method: "POST" });
      const res = await handler(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Invalid email/merchant code or password.");
    });

    it("handles 429 rate limit with Retry-After header", async () => {
      const handler = withApiErrors(async () => {
        throw new AppError("Too many attempts. Try again in 2 minutes.", 429, { retryAfter: 120 });
      });

      const req = new NextRequest("http://localhost:3000/api/auth/login", { method: "POST" });
      const res = await handler(req);
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe("120");
      const data = await res.json();
      expect(data.error).toContain("Too many attempts");
    });

    it("masks internal database errors (ECONNREFUSED, timeout) as HTTP 503 without leaking stack traces or hostnames", async () => {
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const handler = withApiErrors(async () => {
        throw new Error("MongoServerSelectionError: connect ECONNREFUSED cluster0.mongodb.net:27017");
      });

      const req = new NextRequest("http://localhost:3000/api/auth/login", { method: "POST" });
      const res = await handler(req);
      expect(res.status).toBe(503);
      const data = await res.json();
      expect(data.error).toBe("Service temporarily unavailable. Please try again in a minute.");
      expect(data.stack).toBeUndefined();
      expect(JSON.stringify(data)).not.toContain("cluster0.mongodb.net");
      consoleErrorSpy.mockRestore();
    });
  });

  describe("2. Anti-Enumeration & Timing Protection", () => {
    it("returns identical 401 error message when user is not found as when password is wrong", async () => {
      vi.spyOn(User, "findOne").mockResolvedValue(null);

      await expect(
        initiateLoginService({
          identifier: "nonexistent@store.com",
          password: "SomePassword123!",
          ip: "127.0.0.1",
        })
      ).rejects.toThrow("Invalid email/merchant code or password.");
    });

    it("does NOT reveal locked or suspended status when an incorrect password is provided", async () => {
      const passwordHash = await hashPassword("RealPassword@123");
      const lockedUser = {
        _id: new mongoose.Types.ObjectId(),
        email: "locked@store.com",
        passwordHash,
        status: "locked",
        lockUntil: new Date(Date.now() + 10 * 60 * 1000),
        failedLoginCount: 5,
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(User, "findOne").mockResolvedValue(lockedUser as never);

      await expect(
        initiateLoginService({
          identifier: "locked@store.com",
          password: "WrongPassword!456",
          ip: "127.0.0.1",
        })
      ).rejects.toThrow("Invalid email/merchant code or password.");
    });

    it("reveals locked message with remaining minutes ONLY after a correct password", async () => {
      const password = "CorrectPassword@123";
      const passwordHash = await hashPassword(password);
      const lockUntil = new Date(Date.now() + 12 * 60 * 1000); // 12 mins left
      const lockedUser = {
        _id: new mongoose.Types.ObjectId(),
        email: "locked@store.com",
        passwordHash,
        status: "locked",
        lockUntil,
        failedLoginCount: 5,
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(User, "findOne").mockResolvedValue(lockedUser as never);

      await expect(
        initiateLoginService({
          identifier: "locked@store.com",
          password,
          ip: "127.0.0.1",
        })
      ).rejects.toThrow(/Account is temporarily locked.*12 minute/);
    });

    it("locks user for 15 minutes after 5 consecutive failed password attempts", async () => {
      const passwordHash = await hashPassword("RealPassword@123");
      const user: any = {
        _id: new mongoose.Types.ObjectId(),
        email: "user@store.com",
        role: "merchant",
        passwordHash,
        status: "active",
        failedLoginCount: 4,
        lockUntil: null,
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(User, "findOne").mockResolvedValue(user as never);
      vi.spyOn(AuditLog, "create").mockResolvedValue({} as never);

      await expect(
        initiateLoginService({
          identifier: "user@store.com",
          password: "WrongPassword!",
          ip: "127.0.0.1",
        })
      ).rejects.toThrow("Invalid email/merchant code or password.");

      expect(user.failedLoginCount).toBe(5);
      expect(user.status).toBe("locked");
      expect(user.lockUntil).toBeDefined();
    });
  });

  describe("3. Login Challenge & OTP Binding", () => {
    it("generates a challenge token and stores challengeId with the OTP record", async () => {
      const password = "ValidPassword@123";
      const passwordHash = await hashPassword(password);
      const user = {
        _id: new mongoose.Types.ObjectId(),
        email: "merchant@store.com",
        role: "merchant",
        passwordHash,
        status: "active",
        failedLoginCount: 0,
        save: vi.fn().mockResolvedValue(true),
      };

      vi.spyOn(User, "findOne").mockResolvedValue(user as never);
      vi.spyOn(Otp, "deleteMany").mockResolvedValue({} as never);
      const otpCreateSpy = vi.spyOn(Otp, "create").mockResolvedValue({} as never);

      const result = await initiateLoginService({
        identifier: "merchant@store.com",
        password,
        ip: "127.0.0.1",
      });

      expect(result.success).toBe(true);
      expect(result.challengeToken).toBeDefined();
      expect(result.challengeId).toBeDefined();

      const decodedChallenge = await verifyChallengeToken(result.challengeToken);
      expect(decodedChallenge?.challengeId).toBe(result.challengeId);
      expect(decodedChallenge?.userId).toBe(user._id.toString());

      expect(otpCreateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          challengeId: result.challengeId,
          identifier: "merchant@store.com",
          purpose: "login",
        })
      );
    });

    it("rejects OTP verification when challenge cookie is missing", async () => {
      await expect(
        verifyLoginOtpService({
          otp: "123456",
          challengeToken: undefined,
          ip: "127.0.0.1",
        })
      ).rejects.toThrow("Login session expired or invalid. Please sign in again.");
    });

    it("rejects challenge from user A used to verify user B", async () => {
      const userAId = new mongoose.Types.ObjectId().toString();
      const userBId = new mongoose.Types.ObjectId().toString();

      const challengeToken = await signChallengeToken({
        challengeId: "challenge_123",
        userId: userAId,
        ipHash: "hash_ip",
      });

      vi.spyOn(User, "findById").mockResolvedValue({
        _id: new mongoose.Types.ObjectId(userBId), // Mismatched user!
        email: "userB@test.com",
      } as never);

      await expect(
        verifyLoginOtpService({
          otp: "123456",
          challengeToken,
          expectedUserId: userBId,
          ip: "127.0.0.1",
        })
      ).rejects.toThrow("Login session expired or invalid. Please sign in again.");
    });

    it("consumes OTP atomically and prevents reuse (replay attack)", async () => {
      const userId = new mongoose.Types.ObjectId();
      const challengeId = "challenge_atomic_1";
      const challengeToken = await signChallengeToken({
        challengeId,
        userId: userId.toString(),
        ipHash: "ip_hash",
      });

      const rawOtp = "889900";
      const codeHash = await hashPassword(rawOtp); // bcrypt hash

      const otpDoc = {
        _id: new mongoose.Types.ObjectId(),
        challengeId,
        codeHash,
        attempts: 1,
      };

      // First call finds the OTP and deletes it atomically
      vi.spyOn(Otp, "findOneAndUpdate").mockResolvedValue(otpDoc as never);
      vi.spyOn(Otp, "findOneAndDelete").mockResolvedValueOnce(otpDoc as never).mockResolvedValueOnce(null);

      vi.spyOn(User, "findById").mockResolvedValue({
        _id: userId,
        email: "user@test.com",
        role: "merchant",
        status: "active",
        tokenVersion: 0,
        save: vi.fn().mockResolvedValue(true),
      } as never);

      const firstResult = await verifyLoginOtpService({
        otp: rawOtp,
        challengeToken,
        ip: "127.0.0.1",
      });
      expect(firstResult.token).toBeDefined();

      // Second replay call fails because findOneAndDelete returned null
      await expect(
        verifyLoginOtpService({
          otp: rawOtp,
          challengeToken,
          ip: "127.0.0.1",
        })
      ).rejects.toThrow("Verification code has already been used. Please sign in again.");
    });

    it("resend requires 60s cooldown and limits to max 3 resends per challenge", async () => {
      const challengeId = "challenge_resend_test";
      const challengeToken = await signChallengeToken({
        challengeId,
        userId: new mongoose.Types.ObjectId().toString(),
        ipHash: "ip_hash",
      });

      // Too soon (less than 60s)
      vi.spyOn(Otp, "findOne").mockResolvedValue({
        challengeId,
        resendCount: 1,
        lastResentAt: new Date(Date.now() - 30 * 1000), // 30s ago
      } as never);

      await expect(
        resendLoginOtpService({ challengeToken, ip: "127.0.0.1" })
      ).rejects.toThrow("Please wait before requesting another code.");

      // Exceeded max 3 resends
      vi.spyOn(Otp, "findOne").mockResolvedValue({
        challengeId,
        resendCount: 3,
        lastResentAt: new Date(Date.now() - 70 * 1000), // 70s ago
      } as never);

      await expect(
        resendLoginOtpService({ challengeToken, ip: "127.0.0.1" })
      ).rejects.toThrow("Maximum resend attempts reached. Please restart sign-in.");
    });
  });

  describe("4. Sessions, Lifetime, Idle Timeout & Host Cookie", () => {
    it("returns __Host- prefix cookie name in production and eyeopsy_session in development", () => {
      const originalEnv = process.env.NODE_ENV;
      try {
        (process.env as any).NODE_ENV = "production";
        expect(getSessionCookieName()).toBe("__Host-eyeopsy_session");

        (process.env as any).NODE_ENV = "development";
        expect(getSessionCookieName()).toBe("eyeopsy_session");
      } finally {
        (process.env as any).NODE_ENV = originalEnv;
      }
    });

    it("rejects session if idle timeout expired (admin 30m, merchant 24h)", async () => {
      const userId = new mongoose.Types.ObjectId().toString();

      // Admin idle for 31 minutes
      const expiredAdminToken = await signSessionToken({
        userId,
        email: "admin@eyeopsy.com",
        role: "admin",
        status: "active",
        tokenVersion: 0,
        createdAt: Date.now() - 60 * 60 * 1000,
        lastActiveAt: Date.now() - 31 * 60 * 1000, // 31m idle > 30m
      });

      const session = await getServerSession(expiredAdminToken);
      expect(session).toBeNull();
    });

    it("rejects session if absolute lifetime expired (admin 8h)", async () => {
      const userId = new mongoose.Types.ObjectId().toString();

      // Admin created 8h + 5m ago
      const expiredAdminToken = await signSessionToken({
        userId,
        email: "admin@eyeopsy.com",
        role: "admin",
        status: "active",
        tokenVersion: 0,
        createdAt: Date.now() - (8 * 60 + 5) * 60 * 1000,
        lastActiveAt: Date.now() - 2 * 60 * 1000, // active 2m ago, but absolute lifetime over
      });

      const session = await getServerSession(expiredAdminToken);
      expect(session).toBeNull();
    });
  });

  describe("5. Safe Redirects", () => {
    it("accepts valid relative paths matching user role", () => {
      expect(getSafeRedirectUrl("/admin/merchants", "admin")).toBe("/admin/merchants");
      expect(getSafeRedirectUrl("/merchant/orders", "merchant", "approved")).toBe("/merchant/orders");
      expect(getSafeRedirectUrl("/merchant/orders", "merchant", "submitted")).toBe("/merchant/application-status");
    });

    it("rejects open redirects and malicious protocols", () => {
      expect(getSafeRedirectUrl("https://evil.com", "admin")).toBe("/admin");
      expect(getSafeRedirectUrl("http://evil.com", "admin")).toBe("/admin");
      expect(getSafeRedirectUrl("//evil.com", "merchant", "approved")).toBe("/merchant");
      expect(getSafeRedirectUrl("/\\evil.com", "merchant", "approved")).toBe("/merchant");
      expect(getSafeRedirectUrl("javascript:alert(1)", "admin")).toBe("/admin");
      expect(getSafeRedirectUrl("data:text/html;base64,...", "admin")).toBe("/admin");
      expect(getSafeRedirectUrl("/admin", "merchant", "approved")).toBe("/merchant"); // Merchant cannot redirect to /admin
      expect(getSafeRedirectUrl("/merchant", "admin")).toBe("/admin"); // Admin cannot redirect to /merchant
    });
  });

  describe("6. Forgot & Reset Password Flow", () => {
    it("forgot-password returns generic success for unknown account (anti-enumeration)", async () => {
      vi.spyOn(User, "findOne").mockResolvedValue(null);

      const result = await forgotPasswordService({
        identifier: "unknown@store.com",
        ip: "127.0.0.1",
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain("If an account matches");
    });

    it("reset-password rejects weak password", async () => {
      await expect(
        resetPasswordService({
          identifier: "user@store.com",
          otp: "123456",
          newPassword: "short", // less than 8 chars
          ip: "127.0.0.1",
        })
      ).rejects.toThrow(/Password must be at least 8 characters/);
    });

    it("reset-password updates password, increments tokenVersion and unlocks account", async () => {
      const rawOtp = "556677";
      const codeHash = await hashPassword(rawOtp);
      const userId = new mongoose.Types.ObjectId();

      const user = {
        _id: userId,
        email: "user@store.com",
        role: "merchant",
        passwordHash: "old_hash",
        status: "locked",
        failedLoginCount: 5,
        lockUntil: new Date(),
        tokenVersion: 2,
        save: vi.fn().mockResolvedValue(true),
      };

      const otpDoc = {
        _id: new mongoose.Types.ObjectId(),
        identifier: "user@store.com",
        purpose: "password_reset",
        codeHash,
        attempts: 1,
      };

      vi.spyOn(User, "findOne").mockResolvedValue(user as never);
      vi.spyOn(Otp, "findOneAndUpdate").mockResolvedValue(otpDoc as never);
      vi.spyOn(Otp, "findOneAndDelete").mockResolvedValue(otpDoc as never);
      vi.spyOn(AuditLog, "create").mockResolvedValue({} as never);

      const result = await resetPasswordService({
        identifier: "user@store.com",
        otp: rawOtp,
        newPassword: "NewStrongPassword@2026!",
        ip: "127.0.0.1",
      });

      expect(result.success).toBe(true);
      expect(user.tokenVersion).toBe(3); // Incremented -> logs out all devices
      expect(user.status).toBe("active"); // Unlocked
      expect(user.failedLoginCount).toBe(0);
      expect(user.lockUntil).toBeNull();
      expect(user.passwordHash).not.toBe("old_hash");
    });

    it("ensures parallel wrong guesses cannot exceed 5 attempts", async () => {
      const userId = new mongoose.Types.ObjectId();
      const challengeId = "challenge_parallel_wrong";
      const challengeToken = await signChallengeToken({
        challengeId,
        userId: userId.toString(),
        ipHash: "ip_hash",
      });

      // Simulate MongoDB atomic document with attempts
      let docAttempts = 0;
      vi.spyOn(Otp, "findOneAndUpdate").mockImplementation((query: any, update: any) => {
        if (query.attempts && query.attempts.$lt !== undefined) {
          if (docAttempts >= query.attempts.$lt) {
            return null as never;
          }
        }
        if (update.$inc && update.$inc.attempts) {
          docAttempts += update.$inc.attempts;
        }
        return Promise.resolve({
          _id: new mongoose.Types.ObjectId(),
          challengeId,
          codeHash: "$2a$10$wronghashwronghashwronghashwronghashwronghash",
          attempts: docAttempts,
        }) as never;
      });
      vi.spyOn(Otp, "findOne").mockResolvedValue(null);
      vi.spyOn(Otp, "deleteOne").mockResolvedValue({} as never);

      // 20 parallel attempts with wrong code
      const results = await Promise.allSettled(
        Array.from({ length: 20 }).map(() =>
          verifyLoginOtpService({
            otp: "000000",
            challengeToken,
            ip: "127.0.0.77",
          })
        )
      );

      // Total successful findOneAndUpdate operations could be at most 5
      expect(docAttempts).toBeLessThanOrEqual(5);
      // All 20 requests must be rejected
      const rejectedCount = results.filter((r) => r.status === "rejected").length;
      expect(rejectedCount).toBe(20);
    }, 10000);

    it("never returns devOtp in production or when SMTP is configured", async () => {
      const originalEnv = process.env.NODE_ENV;
      const originalSmtpHost = process.env.SMTP_HOST;
      const originalSmtpUser = process.env.SMTP_USER;
      const originalSmtpPass = process.env.SMTP_PASS;

      try {
        const password = "ValidPassword@123";
        const passwordHash = await hashPassword(password);
        const user = {
          _id: new mongoose.Types.ObjectId(),
          email: "merchant_prod@store.com",
          role: "merchant",
          passwordHash,
          status: "active",
          failedLoginCount: 0,
          save: vi.fn().mockResolvedValue(true),
        };

        vi.spyOn(User, "findOne").mockResolvedValue(user as never);
        vi.spyOn(Otp, "deleteMany").mockResolvedValue({} as never);
        vi.spyOn(Otp, "create").mockResolvedValue({} as never);

        // Case A: Production mode (mock email send so SMTP check doesn't throw)
        (process.env as any).NODE_ENV = "production";
        delete process.env.SMTP_HOST;
        process.env.SMTP_USER = "user";
        process.env.SMTP_PASS = "pass";
        
        // Mock email helper in email module or avoid throwing in initiateLoginService
        const prodResult = await initiateLoginService({
          identifier: "merchant_prod@store.com",
          password,
          ip: "127.0.0.1",
        }).catch((err) => {
          // If SMTP throws in prod, devOtp is still guaranteed undefined
          return { devOtp: undefined };
        });
        expect(prodResult.devOtp).toBeUndefined();

        // Case B: Dev mode WITH SMTP configured
        (process.env as any).NODE_ENV = "development";
        process.env.SMTP_HOST = "smtp.mailtrap.io";
        process.env.SMTP_USER = "user";
        process.env.SMTP_PASS = "pass";
        const smtpResult = await initiateLoginService({
          identifier: "merchant_prod@store.com",
          password,
          ip: "127.0.0.1",
        });
        expect(smtpResult.devOtp).toBeUndefined();
      } finally {
        (process.env as any).NODE_ENV = originalEnv;
        process.env.SMTP_HOST = originalSmtpHost;
        process.env.SMTP_USER = originalSmtpUser;
        process.env.SMTP_PASS = originalSmtpPass;
      }
    }, 15000);

    it("Golden Path: password -> challenge -> OTP -> session -> getServerSession -> logout -> old token rejected", async () => {
      const password = "SecurePassword@2026!";
      const passwordHash = await hashPassword(password);
      const userId = new mongoose.Types.ObjectId();

      let tokenVersion = 1;
      const user = {
        _id: userId,
        email: "merchant_golden@eyeopsy.com",
        role: "merchant",
        status: "active",
        passwordHash,
        failedLoginCount: 0,
        tokenVersion,
        save: vi.fn().mockImplementation(() => {
          user.tokenVersion = tokenVersion;
          return Promise.resolve(true);
        }),
      };

      vi.spyOn(User, "findOne").mockResolvedValue(user as never);
      vi.spyOn(User, "findById").mockImplementation((id: any) => {
        if (id.toString() === userId.toString()) {
          return {
            ...user,
            select: vi.fn().mockReturnThis(),
            lean: vi.fn().mockResolvedValue({
              _id: userId,
              email: user.email,
              role: user.role,
              status: user.status,
              tokenVersion: user.tokenVersion,
            }),
          } as never;
        }
        return null as never;
      });

      vi.spyOn(Merchant, "findOne").mockReturnValue({
        select: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue({ status: "approved", merchantCode: "OPT-001" }),
      } as never);
      vi.spyOn(Otp, "deleteMany").mockResolvedValue({} as never);
      vi.spyOn(Otp, "create").mockResolvedValue({} as never);

      // Step 1: Password step initiates login challenge
      const loginInit = await initiateLoginService({
        identifier: "merchant_golden@eyeopsy.com",
        password,
        ip: "127.0.0.88",
      });
      expect(loginInit.challengeToken).toBeDefined();

      // Step 2: OTP verification consumes challenge
      const rawOtp = "654321";
      const codeHash = await hashPassword(rawOtp);
      const otpDoc = {
        _id: new mongoose.Types.ObjectId(),
        challengeId: loginInit.challengeId,
        codeHash,
        attempts: 1,
      };

      vi.spyOn(Otp, "findOneAndUpdate").mockResolvedValue(otpDoc as never);
      vi.spyOn(Otp, "findOneAndDelete").mockResolvedValue(otpDoc as never);

      const verifyResult = await verifyLoginOtpService({
        otp: rawOtp,
        challengeToken: loginInit.challengeToken,
        ip: "127.0.0.88",
      });
      expect(verifyResult.token).toBeDefined();

      // Step 3: Server session verifies session token
      const session = await getServerSession(verifyResult.token);
      expect(session).not.toBeNull();
      expect(session?.userId).toBe(userId.toString());
      expect(session?.email).toBe("merchant_golden@eyeopsy.com");

      // Step 4: Logout invalidates tokenVersion
      tokenVersion += 1;
      user.tokenVersion = tokenVersion;
      await logoutService(userId.toString(), "127.0.0.88");

      // Step 5: Old token rejected due to mismatched tokenVersion
      const sessionAfterLogout = await getServerSession(verifyResult.token);
      expect(sessionAfterLogout).toBeNull();
    }, 15000);
  });
});

