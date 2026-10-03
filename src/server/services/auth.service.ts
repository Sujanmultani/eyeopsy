import { connectToDatabase } from "@/server/lib/db";
import { User, IUser } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";
import { Otp } from "@/server/models/Otp";
import {
  comparePassword,
  generate6DigitOtp,
  hashOtp,
  compareOtp,
  signSessionToken,
  SessionPayload,
} from "@/server/lib/auth";
import { sendOtpEmail } from "@/server/lib/email";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { logAudit } from "@/server/lib/audit";

export async function initiateLoginService({
  identifier,
  password,
  ip,
}: {
  identifier: string;
  password: string;
  ip?: string;
}): Promise<{ success: boolean; email: string; message: string }> {
  await connectToDatabase();

  const clientIp = ip || "127.0.0.1";
  const rateLimitKey = `login_init:${clientIp}:${identifier.toLowerCase()}`;
  const rateLimit = await checkRateLimit(rateLimitKey, 10, 300); // 10 requests per 5 minutes

  if (!rateLimit.success) {
    throw new Error("Too many attempts. Please try again in a few minutes.");
  }

  const cleanIdentifier = identifier.trim().toLowerCase();

  // Find user by email or by merchantCode
  let user: IUser | null = await User.findOne({ email: cleanIdentifier });

  if (!user) {
    // Try finding by merchantCode in Merchant collection
    const merchant = await Merchant.findOne({
      merchantCode: identifier.trim().toUpperCase(),
    });
    if (merchant) {
      user = await User.findById(merchant.userId);
    }
  }

  // Generic error to prevent enumeration
  const invalidCredentialsError = "Invalid email/merchant code or password.";

  if (!user) {
    throw new Error(invalidCredentialsError);
  }

  // Check account lock status
  if (user.status === "locked") {
    if (user.lockUntil && user.lockUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.lockUntil.getTime() - Date.now()) / (1000 * 60)
      );
      throw new Error(
        `Account is temporarily locked due to multiple failed login attempts. Please try again in ${remainingMinutes} minute(s).`
      );
    } else {
      // Lock expired, unlock
      user.status = "active";
      user.failedLoginCount = 0;
      user.lockUntil = null;
      await user.save();
    }
  }

  if (user.status === "suspended") {
    throw new Error("Your account has been suspended. Please contact support.");
  }

  // Verify password
  const isMatch = await comparePassword(password, user.passwordHash);

  if (!isMatch) {
    user.failedLoginCount = (user.failedLoginCount || 0) + 1;
    if (user.failedLoginCount >= 5) {
      user.status = "locked";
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
      });

      throw new Error(
        "Account has been locked for 15 minutes due to 5 consecutive failed attempts."
      );
    }

    await user.save();
    throw new Error(invalidCredentialsError);
  }

  // Reset failed login count upon valid password
  user.failedLoginCount = 0;
  user.lockUntil = null;
  await user.save();

  // Generate 6-digit OTP
  const otp = generate6DigitOtp();
  const codeHash = await hashOtp(otp);

  // Invalidate any previous login OTPs for this user
  await Otp.deleteMany({ identifier: user.email, purpose: "login" });

  // Store new OTP (10 minute expiry)
  await Otp.create({
    userId: user._id,
    identifier: user.email,
    purpose: "login",
    codeHash,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    attempts: 0,
  });

  // Send OTP email
  await sendOtpEmail(user.email, otp, "login");

  return {
    success: true,
    email: user.email,
    message: "A 6-digit verification code has been sent to your registered email.",
  };
}

export async function verifyLoginOtpService({
  identifier,
  otp,
  ip,
}: {
  identifier: string;
  otp: string;
  ip?: string;
}): Promise<{
  token: string;
  redirectUrl: string;
  user: { id: string; email: string; role: string; merchantStatus?: string };
}> {
  await connectToDatabase();

  const clientIp = ip || "127.0.0.1";
  const cleanIdentifier = identifier.trim().toLowerCase();

  // Rate limit OTP verification attempts
  const rateLimit = await checkRateLimit(`otp_verify:${clientIp}:${cleanIdentifier}`, 5, 300);
  if (!rateLimit.success) {
    throw new Error("Too many OTP verification attempts. Please request a new code.");
  }

  // Find user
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
    throw new Error("Invalid verification request.");
  }

  // Find active OTP
  const activeOtp = await Otp.findOne({
    identifier: user.email,
    purpose: "login",
    expiresAt: { $gt: new Date() },
  });

  if (!activeOtp) {
    throw new Error("Verification code has expired or was not requested. Please request a new code.");
  }

  if (activeOtp.attempts >= 5) {
    await Otp.deleteOne({ _id: activeOtp._id });
    throw new Error("Too many incorrect attempts. This code is now invalid. Please request a new one.");
  }

  const isOtpValid = await compareOtp(otp, activeOtp.codeHash);
  if (!isOtpValid) {
    activeOtp.attempts += 1;
    await activeOtp.save();
    throw new Error("Invalid verification code. Please check and try again.");
  }

  // Consume OTP
  await Otp.deleteOne({ _id: activeOtp._id });

  // Update user last login
  user.lastLoginAt = new Date();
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

  // Build Session Payload
  const payload: SessionPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    status: user.status,
    merchantStatus,
    merchantCode,
    applicationId,
    tokenVersion: user.tokenVersion || 0,
  };

  const token = await signSessionToken(payload);

  // Determine redirection URL
  let redirectUrl = "/";
  if (user.role === "admin") {
    redirectUrl = "/admin";
  } else if (user.role === "merchant") {
    if (merchantStatus === "approved") {
      redirectUrl = "/merchant";
    } else {
      redirectUrl = "/merchant/application-status";
    }
  }

  // Log successful login audit
  await logAudit({
    actorId: user._id.toString(),
    actorRole: user.role,
    action: "LOGIN_SUCCESS",
    entityType: "User",
    entityId: user._id.toString(),
    ip: clientIp,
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
