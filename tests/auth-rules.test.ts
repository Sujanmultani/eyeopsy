import { describe, it, expect } from "vitest";
import {
  generate6DigitOtp,
  hashOtp,
  compareOtp,
  hashPassword,
  comparePassword,
  signSessionToken,
  verifySessionToken,
  SessionPayload,
} from "@/server/lib/auth";

describe("Auth and Security Logic", () => {
  it("should generate valid 6-digit numeric OTPs", () => {
    for (let i = 0; i < 20; i++) {
      const otp = generate6DigitOtp();
      expect(otp).toHaveLength(6);
      expect(/^\d{6}$/.test(otp)).toBe(true);
      const num = parseInt(otp, 10);
      expect(num).toBeGreaterThanOrEqual(100000);
      expect(num).toBeLessThanOrEqual(999999);
    }
  });

  it("should hash and verify OTPs accurately", async () => {
    const rawOtp = "654321";
    const hash = await hashOtp(rawOtp);
    expect(hash).not.toBe(rawOtp);

    const matches = await compareOtp(rawOtp, hash);
    expect(matches).toBe(true);

    const wrongMatches = await compareOtp("123456", hash);
    expect(wrongMatches).toBe(false);
  });

  it("should hash and securely compare passwords", async () => {
    const rawPassword = "SecurePassword@2026";
    const hash = await hashPassword(rawPassword);
    expect(hash).not.toBe(rawPassword);

    const isMatch = await comparePassword(rawPassword, hash);
    expect(isMatch).toBe(true);

    const isWrongMatch = await comparePassword("WrongPassword!123", hash);
    expect(isWrongMatch).toBe(false);
  });

  it("should sign and verify JWT session tokens", async () => {
    const payload: SessionPayload = {
      userId: "user_123456",
      email: "merchant@teststore.com",
      role: "merchant",
      status: "active",
      merchantStatus: "approved",
      merchantCode: "EOP-MER-00001",
      tokenVersion: 1,
    };

    const token = await signSessionToken(payload);
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3); // Standard JWT 3 parts

    const decoded = await verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe("user_123456");
    expect(decoded?.email).toBe("merchant@teststore.com");
    expect(decoded?.role).toBe("merchant");
    expect(decoded?.merchantCode).toBe("EOP-MER-00001");
    expect(decoded?.tokenVersion).toBe(1);
  });

  it("should reject tampered JWT session tokens", async () => {
    const payload: SessionPayload = {
      userId: "user_tamper",
      email: "tamper@test.com",
      role: "merchant",
      status: "active",
      tokenVersion: 0,
    };

    const token = await signSessionToken(payload);
    const tampered = token.slice(0, -6) + "abcdef";
    const result = await verifySessionToken(tampered);
    expect(result).toBeNull();
  });
});
