import fs from "fs";
import path from "path";

// Simple env file loader
function loadEnv(filePath: string) {
  if (fs.existsSync(filePath)) {
    const lines = fs.readFileSync(filePath, "utf-8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        let val = trimmed.slice(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnv(path.resolve(process.cwd(), ".env.local"));
loadEnv(path.resolve(process.cwd(), ".env"));

async function seedAdmin() {
  const { connectToDatabase } = await import("../lib/db");
  const { User } = await import("../models/User");
  const { hashPassword } = await import("../lib/auth");
  const { logAudit } = await import("../lib/audit");
  const mongoose = (await import("mongoose")).default;

  const email = process.env.ADMIN_EMAIL || "admin@eyeopsy.com";
  const password = process.env.ADMIN_PASSWORD;
  const isProduction = process.env.NODE_ENV === "production";
  const hasResetFlag = process.argv.includes("--reset");

  if (!password) {
    console.error("❌ Error: ADMIN_PASSWORD is required in environment variables.");
    process.exit(1);
  }

  // Refuse passwords shorter than 12 chars or failing the policy
  const hasMinLength = password.length >= 12;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (!hasMinLength || !hasUpper || !hasLower || !hasNumber || !hasSpecial) {
    console.error(
      "❌ Error: Password rejected. Admin passwords must be at least 12 characters long and contain uppercase, lowercase, numbers, and special characters."
    );
    process.exit(1);
  }

  console.log(`Connecting to MongoDB to seed administrator: ${email}...`);
  await connectToDatabase();

  const cleanEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: cleanEmail });

  if (existing) {
    if (isProduction && !hasResetFlag) {
      console.error(
        "❌ Error: Admin account already exists in production. Overwrite refused unless '--reset' flag is passed."
      );
      await mongoose.disconnect();
      process.exit(1);
    }

    const passwordHash = await hashPassword(password);
    existing.passwordHash = passwordHash;
    existing.role = "admin";
    existing.status = "active";
    existing.failedLoginCount = 0;
    existing.hourlyFailedCount = 0;
    existing.lockUntil = null;
    existing.tokenVersion = (existing.tokenVersion || 0) + 1;
    await existing.save();

    await logAudit({
      actorId: existing._id.toString(),
      actorRole: "admin",
      action: "ADMIN_SEEDED_RESET",
      entityType: "User",
      entityId: existing._id.toString(),
      reason: "Admin password reset via seed-admin CLI script",
    });

    console.log(`✅ Administrator account successfully updated and unlocked: ${cleanEmail}`);
  } else {
    const passwordHash = await hashPassword(password);
    const newAdmin = await User.create({
      email: cleanEmail,
      passwordHash,
      role: "admin",
      status: "active",
      failedLoginCount: 0,
      hourlyFailedCount: 0,
      tokenVersion: 0,
    });

    await logAudit({
      actorId: newAdmin._id.toString(),
      actorRole: "admin",
      action: "ADMIN_SEEDED_CREATED",
      entityType: "User",
      entityId: newAdmin._id.toString(),
      reason: "Initial admin bootstrap via seed-admin CLI script",
    });

    console.log(`✅ Administrator account created successfully: ${cleanEmail}`);
  }

  await mongoose.disconnect();
  console.log("Disconnected from database.");
  console.log("🔒 REMINDER: Remove ADMIN_PASSWORD from your environment variables after seeding.");
}

seedAdmin().catch((err) => {
  console.error("❌ Failed to seed administrator:", err);
  process.exit(1);
});
