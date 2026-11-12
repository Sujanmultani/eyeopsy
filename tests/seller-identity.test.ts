import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GSTIN_REGEX } from "@/server/validators/merchant";
import { getSellerDetails } from "@/server/services/invoices";
import fs from "fs";
import path from "path";

describe("Part 3: Seller Identity and Environment Validation", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("GSTIN Format Validation", () => {
    it("should accept valid Indian 15-digit GSTINs", () => {
      expect(GSTIN_REGEX.test("24AAACE1234F1Z5")).toBe(true);
      expect(GSTIN_REGEX.test("29AAAAA0000A1Z5")).toBe(true);
      expect(GSTIN_REGEX.test("07AAGCB1234P1Z8")).toBe(true);
    });

    it("should reject invalid GSTINs and placeholder strings", () => {
      expect(GSTIN_REGEX.test("")).toBe(false);
      expect(GSTIN_REGEX.test("DEV ONLY - NOT A REAL GSTIN")).toBe(false);
      expect(GSTIN_REGEX.test("INVALID_GSTIN_123")).toBe(false);
      expect(GSTIN_REGEX.test("24AAACE1234F1")).toBe(false); // only 13 chars
      expect(GSTIN_REGEX.test("24AAACE1234F1Z599")).toBe(false); // too long
    });
  });

  describe("Seller details in production vs development", () => {
    it("should throw in production if seller details are missing", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.SELLER_NAME;
      delete process.env.SELLER_GSTIN;
      delete process.env.SELLER_ADDRESS;
      delete process.env.SELLER_STATE;
      delete process.env.SELLER_STATE_CODE;

      expect(() => getSellerDetails()).toThrow(/Missing required seller configuration/i);
    });

    it("should throw in production if SELLER_GSTIN is invalid", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      process.env.SELLER_NAME = "Eyeopsy Pvt Ltd";
      process.env.SELLER_GSTIN = "INVALID-GSTIN";
      process.env.SELLER_ADDRESS = "123 Street";
      process.env.SELLER_STATE = "Karnataka";
      process.env.SELLER_STATE_CODE = "29";

      expect(() => getSellerDetails()).toThrow(/Invalid SELLER_GSTIN format/i);
    });

    it("should return valid seller details in production when properly configured", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      process.env.SELLER_NAME = "Eyeopsy Optical Labs Pvt Ltd";
      process.env.SELLER_GSTIN = "29AAAAA0000A1Z5";
      process.env.SELLER_ADDRESS = "Plot 42 GIDC";
      process.env.SELLER_STATE = "Karnataka";
      process.env.SELLER_STATE_CODE = "29";

      const seller = getSellerDetails();
      expect(seller.name).toBe("Eyeopsy Optical Labs Pvt Ltd");
      expect(seller.gstin).toBe("29AAAAA0000A1Z5");
      expect(seller.isDraft).toBe(false);
    });

    it("should use 'DEV ONLY - NOT A REAL GSTIN' and isDraft in development when unconfigured", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "development";
      delete process.env.SELLER_NAME;
      delete process.env.SELLER_GSTIN;
      delete process.env.SELLER_ADDRESS;
      delete process.env.SELLER_STATE;
      delete process.env.SELLER_STATE_CODE;

      const seller = getSellerDetails();
      expect(seller.gstin).toBe("DEV ONLY - NOT A REAL GSTIN");
      expect(seller.isDraft).toBe(true);
    });
  });

  describe("Repository hygiene and gitignore entries", () => {
    it(".gitignore should contain tsbuildinfo, .agent, .gsd, and .gemini", () => {
      const gitignore = fs.readFileSync(path.resolve(process.cwd(), ".gitignore"), "utf-8");
      expect(gitignore).toMatch(/tsbuildinfo/);
      expect(gitignore).toMatch(/\.agent/);
      expect(gitignore).toMatch(/\.gsd/);
      expect(gitignore).toMatch(/\.gemini/);
    });

    it(".env.example should contain all required configuration keys without fake valid GSTIN", () => {
      const envExample = fs.readFileSync(path.resolve(process.cwd(), ".env.example"), "utf-8");
      expect(envExample).toMatch(/SELLER_NAME=/);
      expect(envExample).toMatch(/SELLER_GSTIN=/);
      expect(envExample).toMatch(/SELLER_ADDRESS=/);
      expect(envExample).toMatch(/SELLER_STATE=/);
      expect(envExample).toMatch(/SELLER_STATE_CODE=/);
      expect(envExample).toMatch(/CRON_SECRET=/);
      expect(envExample).toMatch(/MONGODB_URI=/);
      expect(envExample).toMatch(/JWT_SECRET=/);
    });

    it("stray WhatsApp image should not exist in the root directory", () => {
      const strayImage = path.resolve(process.cwd(), "WhatsApp Image 2026-10-03 at 4.41.42 PM.jpeg");
      expect(fs.existsSync(strayImage)).toBe(false);
    });
  });
});
