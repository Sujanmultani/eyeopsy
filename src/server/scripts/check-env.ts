import { connectToDatabase } from "../lib/db";
import { isSmtpConfigured, getTransporter } from "../lib/email";
import { isCloudinaryConfigured } from "../lib/storage";
import { isRedisConfigured, getRedisClient } from "../lib/rate-limit";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";

const BASE_REQUIRED_VARS = [
  "MONGODB_URI",
  "JWT_SECRET",
  "NEXT_PUBLIC_APP_URL",
];

const PROD_REQUIRED_VARS = [
  ...BASE_REQUIRED_VARS,
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "CRON_SECRET",
];

async function runCheck() {
  const env = process.env.NODE_ENV || "development";
  console.log(`\n================== EYEOPSY ENVIRONMENT CHECK (${env.toUpperCase()}) ==================\n`);

  const requiredList = env === "production" ? PROD_REQUIRED_VARS : BASE_REQUIRED_VARS;
  const missingVars = requiredList.filter((varName) => !process.env[varName]);

  console.log("1. Environment Variables Check:");
  if (missingVars.length === 0) {
    console.log(`   ✓ All required environment variables for ${env} are present.`);
  } else {
    console.log(`   ✗ Missing required variables for ${env} (names only):`);
    missingVars.forEach((v) => console.log(`     - ${v}`));
  }

  console.log("\n2. Service Connectivity Diagnostics:");

  // MongoDB Check
  try {
    if (process.env.MONGODB_URI) {
      await connectToDatabase();
      const admin = mongoose.connection.db?.admin();
      const pingRes = await admin?.ping();
      if (pingRes?.ok) {
        console.log("   ✓ MongoDB: Connected & Ping succeeded.");
      } else {
        console.log("   ✓ MongoDB: Connected.");
      }
    } else {
      console.log("   ✗ MongoDB: MONGODB_URI not set.");
    }
  } catch (err: unknown) {
    const error = err as Error;
    console.log(`   ✗ MongoDB Connection Failed: ${error.message}`);
  }

  // SMTP Check
  if (isSmtpConfigured()) {
    try {
      const transporter = getTransporter();
      if (transporter) {
        await transporter.verify();
        console.log("   ✓ SMTP: Credentials verified with mail server.");
      }
    } catch (err: unknown) {
      const error = err as Error;
      console.log(`   ✗ SMTP verify() Failed: ${error.message}`);
    }
  } else {
    if (env === "production") {
      console.log("   ✗ SMTP: Not configured (Required in production).");
    } else {
      console.log("   ℹ SMTP: Not configured (Dev mode simulator active; devOtp enabled).");
    }
  }

  // Cloudinary Check
  if (isCloudinaryConfigured) {
    try {
      const ping = await cloudinary.api.ping();
      if (ping?.status === "ok") {
        console.log("   ✓ Cloudinary: API ping OK.");
      } else {
        console.log("   ✓ Cloudinary: Connected.");
      }
    } catch (err: unknown) {
      const error = err as Error;
      console.log(`   ✗ Cloudinary Ping Failed: ${error.message}`);
    }
  } else {
    if (env === "production") {
      console.log("   ✗ Cloudinary: Not configured (Required in production).");
    } else {
      console.log("   ℹ Cloudinary: Not configured (Local storage fallback active).");
    }
  }

  // Upstash Redis Check
  if (isRedisConfigured) {
    try {
      const redis = getRedisClient();
      if (redis) {
        const ping = await redis.ping();
        console.log(`   ✓ Upstash Redis: Ping OK (${ping}).`);
      }
    } catch (err: unknown) {
      const error = err as Error;
      console.log(`   ✗ Upstash Redis Ping Failed: ${error.message}`);
    }
  } else {
    if (env === "production") {
      console.log("   ✗ Upstash Redis: Not configured (503 fail-closed active in production).");
    } else {
      console.log("   ℹ Upstash Redis: Not configured (In-memory rate limiting active for dev).");
    }
  }

  console.log("\n========================================================================\n");

  if (missingVars.length > 0 && env === "production") {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runCheck().catch((err) => {
  console.error("Diagnostic error:", err);
  process.exit(1);
});
