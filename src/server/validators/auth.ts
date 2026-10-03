import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Identifier must be at least 3 characters (email or merchant code)"),
  password: z.string().min(1, "Password is required"),
});

export const verifyOtpSchema = z.object({
  identifier: z.string().trim().min(3, "Identifier is required"),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
  purpose: z.enum(["login", "signup_email"]).default("login"),
});

export const sendOtpSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address"),
  purpose: z.enum(["login", "signup_email"]),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type SendOtpInput = z.infer<typeof sendOtpSchema>;
