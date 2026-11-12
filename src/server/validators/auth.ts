import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Identifier must be at least 3 characters (email or merchant code)"),
  password: z.string().min(1, "Password is required"),
});

export const verifyOtpSchema = z.object({
  identifier: z.string().trim().min(3).optional(),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
  purpose: z.enum(["login", "signup_email", "password_reset"]).default("login"),
  callbackUrl: z.string().optional(),
});

export const resendOtpSchema = z.object({
  challengeToken: z.string().optional(),
});

export const sendOtpSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address"),
  purpose: z.enum(["login", "signup_email", "password_reset"]),
});

export const forgotPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Please enter your registered email or merchant code"),
});

export const resetPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Identifier must be at least 3 characters"),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;
export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
