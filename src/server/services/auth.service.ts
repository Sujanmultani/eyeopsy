import crypto from "crypto";
import { connectToDatabase } from "@/server/lib/db";
import { User, IUser } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";
import { Otp } from "@/server/models/Otp";
import {
  comparePassword,
  hashPassword,
  generate6DigitOtp,
  hashOtp,
  compareOtp,
  signSessionToken,
  signChallengeToken,
  verifyChallengeToken,
  SessionPayload,
} from "@/server/lib/auth";
import {
  sendOtpEmail,
  sendAdminSecurityAlertEmail,
  sendPasswordChangedNoticeEmail,
  isSmtpConfigured,
} from "@/server/lib/email";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { logAudit } from "@/server/lib/audit";
import { AppError } from "@/server/lib/errors";
import { getSafeRedirectUrl } from "@/lib/safeRedirect";

// Precomputed bcrypt cost 10 dummy hash to equalize timing on nonexistent users (~70ms)
const DUMMY_HASH = "$2a$10$7EqJtq98hPqEX7fNZaFWoO9hBms20Wl1h5iJd3jV.8ZqTeqe2nLqm";

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  if (local.length <= 1) return `${local}***@${domain}`;
  return `${local[0]}***@${domain}`;
}

export async function initiateLoginService({
  identifier,
  password,
  ip,
  userAgent,
}: {
  identifier: string;
  password: string;
  ip?: string;
  userAgent?: string;
}): Promise<{
  success: boolean;
  email: string;
  maskedEmail: string;
  challengeId: string;
  challengeToken: string;
  devOtp?: string;
  message: string;
}> {
  await connectToDatabase();

  const clientIp = ip || "127.0.0.1";
  const rateLimitKey = `login_init:${clientIp}:${identifier.toLowerCase()}`;
  const rateLimit = await checkRateLimit(rateLimitKey, 10, 300);

  if (!rateLimit.success) {
    throw new AppError("Too many attempts. Please try again in a few minutes.", 429, {
      retryAfter: rateLimit.reset ? Math.ceil((rateLimit.reset - Date.now()) / 1000) : 300,
    });
  }

  const cleanIdentifier = identifier.trim().toLowerCase();

  // Find user by email or by merchantCode
  let user: IUser | null = await User.findOne({ email: cleanIdentifier });

  if (!user) {
    const merchant = await Merchant.findOne({
      merchantCode: identifier.trim().toUpperCase(),
    });
    if (merchant) {
      user = await User.findById(merchant.userId);
    }
  }

  const genericAuthError = "Invalid email/merchant code or password.";

  // Anti-enumeration & timing protection:
  // If user does not exist, run dummy comparison to equalize timing, then return generic 401
  if (!user) {
    await comparePassword(password, DUMMY_HASH);
    throw new AppError(genericAuthError, 401);
  }

  // Verify password first before revealing lock or suspended status
  const isMatch = await comparePassword(password, user.passwordHash);

  if (!isMatch) {
    // Increment failed login count
    user.failedLoginCount = (user.failedLoginCount || 0) + 1;

    // Track hourly failed count independent of IP
    const now = new Date();
    if (!user.hourlyFailedResetAt || user.hourlyFailedResetAt <= now) {
      user.hourlyFailedResetAt = new Date(Date.now() + 60 * 60 * 1000);
      user.hourlyFailedCount = 1;
    } else {
      user.hourlyFailedCount = (user.hourlyFailedCount || 0) + 1;
    }

    if (user.failedLoginCount >= 5 || (user.hourlyFailedCount || 0) >= 15) {
      user.status = "locked";
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
      await user.save();

      await logAudit({
        actorId: user._id.toString(),
        actorRole: user.role,
        action: "ACCOUNT_LOCKED",
        entityType: "User",
        entityId: user._id.toString(),
        reason: "5 consecutive failed password attempts",
        ip: clientIp,
        userAgent,
      });

      throw new AppError(genericAuthError, 401);
    }

    await user.save();

    await logAudit({
      actorId: user._id.toString(),
      actorRole: user.role || "merchant",
      action: "LOGIN_FAILED",
      entityType: "User",
      entityId: user._id.toString(),
      ip: clientIp,
      userAgent,
    });

    throw new AppError(genericAuthError, 401);
  }

  // Password is correct. Now check account status.
  if (user.status === "locked") {
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingMinutes = Math.max(
        1,
        Math.ceil((user.lockUntil.getTime() - Date.now()) / (1000 * 60))
      );
      throw new AppError(
        `Account is temporarily locked due to multiple failed login attempts. Please try again in ${remainingMinutes} minute(s).`,
        401
      );
    } else {
      // Lock expired, restore to active
      user.status = "active";
      user.failedLoginCount = 0;
      user.lockUntil = null;
      await user.save();
    }
  }

  if (user.status === "suspended") {
    throw new AppError("Your account has been suspended. Please contact support.", 403);
  }

  // Create Login Challenge
  const challengeId = crypto.randomUUID();
  const ipHash = crypto.createHash("sha256").update(clientIp).digest("hex");
  const challengeToken = await signChallengeToken({
    challengeId,
    userId: user._id.toString(),
    ipHash,
  });

  // Generate 6-digit OTP
  const otp = generate6DigitOtp();
  const codeHash = await hashOtp(otp);

  // Invalidate any previous login OTPs for this user
  await Otp.deleteMany({ identifier: user.email, purpose: "login" });

  // Store new OTP with challengeId and ipHash (10 minute expiry)
  await Otp.create({
    userId: user._id,
    identifier: user.email,
    purpose: "login",
    challengeId,
    ipHash,
    codeHash,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    attempts: 0,
    resendCount: 0,
    lastResentAt: new Date(),
  });

  // Send OTP email
  await sendOtpEmail(user.email, otp, "login");

  // In development without configured SMTP, surface devOtp for easy testing
  const isDev = process.env.NODE_ENV === "development";
  const devOtp = isDev && !isSmtpConfigured() ? otp : undefined;

  return {
    success: true,
    email: user.email,
    maskedEmail: maskEmail(user.email),
    challengeId,
    challengeToken,
    devOtp,
    message: "A 6-digit verification code has been sent to your registered email.",
  };
}

export async function verifyLoginOtpService({
  otp,
  challengeToken,
  expectedUserId,
  callbackUrl,
  ip,
  userAgent,
}: {
  otp: string;
  challengeToken?: string;
  expectedUserId?: string;
  callbackUrl?: string;
  ip?: string;
  userAgent?: string;
}): Promise<{
  token: string;
  redirectUrl: string;
  user: { id: string; email: string; role: string; merchantStatus?: string };
}> {
  await connectToDatabase();

  const clientIp = ip || "127.0.0.1";

  if (!challengeToken) {
    throw new AppError("Login session expired or invalid. Please sign in again.", 401);
  }

  const decodedChallenge = await verifyChallengeToken(challengeToken);
  if (!decodedChallenge || !decodedChallenge.challengeId || !decodedChallenge.userId) {
    throw new AppError("Login session expired or invalid. Please sign in again.", 401);
  }

  if (expectedUserId && expectedUserId !== decodedChallenge.userId) {
    throw new AppError("Login session expired or invalid. Please sign in again.", 401);
  }

  // Rate limit OTP verification attempts per IP
  const rateLimit = await checkRateLimit(`otp_verify:${clientIp}`, 15, 300);
  if (!rateLimit.success) {
    throw new AppError("Too many OTP verification attempts. Please request a new code.", 429);
  }

  // Atomic attempts increment with attempts < 5 constraint
  const activeOtp = await Otp.findOneAndUpdate(
    {
      challengeId: decodedChallenge.challengeId,
      purpose: "login",
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 },
    },
    { $inc: { attempts: 1 } },
    { new: true }
  );

  if (!activeOtp) {
    const existing = await Otp.findOne({
      challengeId: decodedChallenge.challengeId,
      purpose: "login",
    });

    if (existing && existing.attempts >= 5) {
      await Otp.deleteOne({ _id: existing._id });
      throw new AppError(
        "Too many incorrect attempts. This challenge is now invalid. Please restart sign-in.",
        401
      );
    }

    throw new AppError("Verification code has already been used. Please sign in again.", 401);
  }

  const isOtpValid = await compareOtp(otp, activeOtp.codeHash);
  if (!isOtpValid) {
    if (activeOtp.attempts >= 5) {
      await Otp.deleteOne({ _id: activeOtp._id });
      throw new AppError(
        "Too many incorrect attempts. This challenge is now invalid. Please restart sign-in.",
        401
      );
    }
    const remaining = 5 - activeOtp.attempts;
    throw new AppError(`Invalid verification code. ${remaining} attempt(s) remaining.`, 401);
  }

  // Atomic consumption of OTP
  const consumed = await Otp.findOneAndDelete({ _id: activeOtp._id });
  if (!consumed) {
    throw new AppError("Verification code has already been used. Please sign in again.", 401);
  }

  const user = await User.findById(decodedChallenge.userId);
  if (!user || user.status !== "active") {
    throw new AppError("User not found or account is not active.", 401);
  }

  // Reset failed counters ONLY after full successful login (password + OTP)
  user.failedLoginCount = 0;
  user.hourlyFailedCount = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();

  // Admin extra safety: email admin when IP or UA hash changes
  const currentIpUaHash = crypto
    .createHash("sha256")
    .update(`${clientIp}:${userAgent || ""}`)
    .digest("hex");

  if (user.role === "admin") {
    if (user.lastLoginIpUaHash && user.lastLoginIpUaHash !== currentIpUaHash) {
      try {
        await sendAdminSecurityAlertEmail({
          to: user.email,
          subject: "Security Alert: New sign-in detected on your Eyeopsy Admin account",
          ip: clientIp,
          userAgent: userAgent || "Unknown client",
          time: new Date().toUTCString(),
        });
      } catch (err) {
        console.error("Failed to dispatch admin sign-in alert email:", err);
      }
    }
    user.lastLoginIpUaHash = currentIpUaHash;
  }

  await user.save();

  // Find Merchant details if merchant
  let merchantStatus: string | undefined;
  let merchantCode: string | undefined;
  let applicationId: string | undefined;

  if (user.role === "merchant") {
    const merchant = await Merchant.findOne({ userId: user._id });
    if (merchant) {
      merchantStatus = merchant.status;
      merchantCode = merchant.merchantCode;
      applicationId = merchant.applicationId;
    }
  }

  // Build Session Payload with rotated timestamp
  const now = Date.now();
  const payload: SessionPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    status: user.status,
    merchantStatus,
    merchantCode,
    applicationId,
    tokenVersion: user.tokenVersion || 0,
    createdAt: now,
    lastActiveAt: now,
  };

  const token = await signSessionToken(payload);

  // Determine redirection URL with safeRedirect validator
  const redirectUrl = getSafeRedirectUrl(callbackUrl, user.role, merchantStatus);

  // Log successful login audit with IP and user agent
  await logAudit({
    actorId: user._id.toString(),
    actorRole: user.role,
    action: "LOGIN_SUCCESS",
    entityType: "User",
    entityId: user._id.toString(),
    ip: clientIp,
    userAgent,
  });

  return {
    token,
    redirectUrl,
    user: {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      merchantStatus,
    },
  };
}

export async function resendLoginOtpService({
  challengeToken,
  ip,
}: {
  challengeToken?: string;
  ip?: string;
}): Promise<{ success: boolean; message: string; devOtp?: string }> {
  await connectToDatabase();

  const clientIp = ip || "127.0.0.1";

  if (!challengeToken) {
    throw new AppError("Challenge expired or invalid. Please sign in again.", 401);
  }

  const decodedChallenge = await verifyChallengeToken(challengeToken);
  if (!decodedChallenge || !decodedChallenge.challengeId) {
    throw new AppError("Challenge expired or invalid. Please sign in again.", 401);
  }

  const rateLimit = await checkRateLimit(`resend_otp:${clientIp}`, 5, 300);
  if (!rateLimit.success) {
    throw new AppError("Too many resend attempts. Please wait a few minutes.", 429);
  }

  const otpDoc = await Otp.findOne({
    challengeId: decodedChallenge.challengeId,
    purpose: "login",
  });

  if (!otpDoc) {
    throw new AppError("Challenge expired or invalid. Please sign in again.", 401);
  }

  // Check 60s cooldown
  if (otpDoc.lastResentAt && Date.now() - otpDoc.lastResentAt.getTime() < 60 * 1000) {
    const remainingSeconds = Math.ceil(
      (60000 - (Date.now() - otpDoc.lastResentAt.getTime())) / 1000
    );
    throw new AppError("Please wait before requesting another code.", 429, {
      retryAfter: remainingSeconds,
    });
  }

  // Max 3 resends per challenge
  if ((otpDoc.resendCount || 0) >= 3) {
    throw new AppError("Maximum resend attempts reached. Please restart sign-in.", 429);
  }

  const newOtp = generate6DigitOtp();
  otpDoc.codeHash = await hashOtp(newOtp);
  otpDoc.resendCount = (otpDoc.resendCount || 0) + 1;
  otpDoc.lastResentAt = new Date();
  otpDoc.expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await otpDoc.save();

  await sendOtpEmail(otpDoc.identifier, newOtp, "login");

  const isDev = process.env.NODE_ENV === "development";
  const devOtp = isDev && !isSmtpConfigured() ? newOtp : undefined;

  return {
    success: true,
    message: "A new verification code has been sent.",
    devOtp,
  };
}

export async function forgotPasswordService({
  identifier,
  ip,
}: {
  identifier: string;
  ip?: string;
}): Promise<{ success: boolean; message: string; devOtp?: string }> {
  await connectToDatabase();

  const clientIp = ip || "127.0.0.1";
  const cleanIdentifier = identifier.trim().toLowerCase();

  await checkRateLimit(`forgot_pw_ip:${clientIp}`, 5, 300);
  await checkRateLimit(`forgot_pw_target:${cleanIdentifier}`, 3, 300);

  let user: IUser | null = await User.findOne({ email: cleanIdentifier });
  if (!user) {
    const merchant = await Merchant.findOne({
      merchantCode: identifier.trim().toUpperCase(),
    });
    if (merchant) {
      user = await User.findById(merchant.userId);
    }
  }

  const genericResponse = {
    success: true,
    message:
      "If an account matches that email or merchant code, we've sent password reset instructions.",
  };

  if (!user || user.status === "suspended") {
    return genericResponse;
  }

  const otp = generate6DigitOtp();
  const codeHash = await hashOtp(otp);

  await Otp.deleteMany({ identifier: user.email, purpose: "password_reset" });

  await Otp.create({
    userId: user._id,
    identifier: user.email,
    purpose: "password_reset",
    codeHash,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 min expiry
    attempts: 0,
    resendCount: 0,
    lastResentAt: new Date(),
  });

  await sendOtpEmail(user.email, otp, "password_reset");

  const isDev = process.env.NODE_ENV === "development";
  const devOtp = isDev && !isSmtpConfigured() ? otp : undefined;

  return {
    ...genericResponse,
    devOtp,
  };
}

export async function resetPasswordService({
  identifier,
  otp,
  newPassword,
  ip,
  userAgent,
}: {
  identifier: string;
  otp: string;
  newPassword: string;
  ip?: string;
  userAgent?: string;
}): Promise<{ success: boolean; message: string }> {
  await connectToDatabase();

  const clientIp = ip || "127.0.0.1";
  const cleanIdentifier = identifier.trim().toLowerCase();

  // Validate password strength policy
  const hasMinLength = newPassword && newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassword || "");
  const hasLower = /[a-z]/.test(newPassword || "");
  const hasNumber = /[0-9]/.test(newPassword || "");
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword || "");

  if (!hasMinLength || !hasUpper || !hasLower || !hasNumber || !hasSpecial) {
    throw new AppError(
      "Password must be at least 8 characters long and contain uppercase, lowercase, numbers, and special characters.",
      400
    );
  }

  let user: IUser | null = await User.findOne({ email: cleanIdentifier });
  if (!user) {
    const merchant = await Merchant.findOne({
      merchantCode: identifier.trim().toUpperCase(),
    });
    if (merchant) {
      user = await User.findById(merchant.userId);
    }
  }

  if (!user) {
    throw new AppError("Invalid or expired reset code. Please request a new one.", 401);
  }

  const activeOtp = await Otp.findOneAndUpdate(
    {
      identifier: user.email,
      purpose: "password_reset",
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 },
    },
    { $inc: { attempts: 1 } },
    { new: true }
  );

  if (!activeOtp) {
    throw new AppError("Invalid or expired reset code. Please request a new one.", 401);
  }

  const isOtpValid = await compareOtp(otp, activeOtp.codeHash);
  if (!isOtpValid) {
    if (activeOtp.attempts >= 5) {
      await Otp.deleteOne({ _id: activeOtp._id });
      throw new AppError("Too many incorrect attempts. Reset code is now invalid.", 401);
    }
    const remaining = 5 - activeOtp.attempts;
    throw new AppError(`Invalid verification code. ${remaining} attempt(s) remaining.`, 401);
  }

  // Atomic consumption of reset OTP
  await Otp.findOneAndDelete({ _id: activeOtp._id });

  // Update password & invalidate all existing sessions via tokenVersion increment
  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.failedLoginCount = 0;
  user.hourlyFailedCount = 0;
  user.lockUntil = null;
  if (user.status === "locked") {
    user.status = "active";
  }
  await user.save();

  await logAudit({
    actorId: user._id.toString(),
    actorRole: user.role,
    action: "PASSWORD_RESET",
    entityType: "User",
    entityId: user._id.toString(),
    ip: clientIp,
    userAgent,
  });

  try {
    await sendPasswordChangedNoticeEmail(user.email);
  } catch (err) {
    console.error("Failed to dispatch password changed notice email:", err);
  }

  return {
    success: true,
    message: "Your password has been reset successfully. Please log in with your new password.",
  };
}

export async function logoutService(userId: string, ip?: string): Promise<void> {
  await connectToDatabase();
  const user = await User.findById(userId);
  if (user) {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await logAudit({
      actorId: user._id.toString(),
      actorRole: user.role,
      action: "LOGOUT",
      entityType: "User",
      entityId: user._id.toString(),
      ip,
    });
  }
}

export async function suspendUserService(userId: string): Promise<void> {
  await connectToDatabase();
  const user = await User.findById(userId);
  if (user) {
    user.status = "suspended";
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
  }
}
