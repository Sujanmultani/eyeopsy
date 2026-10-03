import { describe, it, expect } from "vitest";
import {
  GSTIN_REGEX,
  PAN_REGEX,
  PASSWORD_POLICY,
  MOBILE_REGEX,
  PINCODE_REGEX,
  businessInfoSchema,
  accountSecuritySchema,
} from "@/server/validators/merchant";

describe("Validation RegExes and Schemas", () => {
  describe("GSTIN Validation", () => {
    it("should accept valid Indian GSTIN numbers", () => {
      expect(GSTIN_REGEX.test("24AAAAA0000A1Z5")).toBe(true);
      expect(GSTIN_REGEX.test("27GSPCA1234F1Z9")).toBe(true);
    });

    it("should reject invalid GSTIN numbers", () => {
      expect(GSTIN_REGEX.test("24AAAA0000A1Z5")).toBe(false); // too short
      expect(GSTIN_REGEX.test("24AAAAA0000A1A5")).toBe(false); // missing Z
      expect(GSTIN_REGEX.test("invalid_gstin_123")).toBe(false);
    });
  });

  describe("PAN Validation", () => {
    it("should accept valid 10-character Indian PAN cards", () => {
      expect(PAN_REGEX.test("ABCDE1234F")).toBe(true);
      expect(PAN_REGEX.test("GSPCA9876Z")).toBe(true);
    });

    it("should reject invalid PAN numbers", () => {
      expect(PAN_REGEX.test("abcde1234f")).toBe(false); // lowercase
      expect(PAN_REGEX.test("ABCD1234F")).toBe(false); // 9 chars
      expect(PAN_REGEX.test("ABCDE12345")).toBe(false); // trailing number instead of char
    });
  });

  describe("Mobile & PIN Code Validation", () => {
    it("should validate 10-digit Indian mobile numbers", () => {
      expect(MOBILE_REGEX.test("9876543210")).toBe(true);
      expect(MOBILE_REGEX.test("7000011111")).toBe(true);
      expect(MOBILE_REGEX.test("5123456789")).toBe(false); // starts with 5
      expect(MOBILE_REGEX.test("98765")).toBe(false); // too short
    });

    it("should validate 6-digit Indian PIN codes", () => {
      expect(PINCODE_REGEX.test("370465")).toBe(true);
      expect(PINCODE_REGEX.test("380001")).toBe(true);
      expect(PINCODE_REGEX.test("070465")).toBe(false); // cannot start with 0
      expect(PINCODE_REGEX.test("37046")).toBe(false); // 5 digits
    });
  });

  describe("Password Policy Security", () => {
    it("should pass passwords meeting all complexity requirements", () => {
      expect(PASSWORD_POLICY.test("Eyeopsy@2026")).toBe(true);
      expect(PASSWORD_POLICY.test("Strong#Pass1")).toBe(true);
    });

    it("should reject passwords that miss any required character class", () => {
      expect(PASSWORD_POLICY.test("short1!")).toBe(false); // < 8 chars
      expect(PASSWORD_POLICY.test("alllowercase123!")).toBe(false); // no uppercase
      expect(PASSWORD_POLICY.test("ALLUPPERCASE123!")).toBe(false); // no lowercase
      expect(PASSWORD_POLICY.test("NoNumbersHere!@#")).toBe(false); // no number
      expect(PASSWORD_POLICY.test("NoSpecialChar1234")).toBe(false); // no special char
    });

    it("should validate password matching in accountSecuritySchema", () => {
      const valid = accountSecuritySchema.safeParse({
        password: "Valid@Password123",
        confirmPassword: "Valid@Password123",
      });
      expect(valid.success).toBe(true);

      const mismatch = accountSecuritySchema.safeParse({
        password: "Valid@Password123",
        confirmPassword: "DifferentPassword123!",
      });
      expect(mismatch.success).toBe(false);
    });
  });
});
