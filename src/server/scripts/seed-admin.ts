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

import { connectToDatabase } from "../lib/db";
import { User } from "../models/User";
import { hashPassword } from "../lib/auth";
import mongoose from "mongoose";

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || "admin@eyeopsy.com";
  const password = process.env.ADMIN_PASSWORD;

  if (!password) {
    console.error("❌ Error: ADMIN_PASSWORD is not set in your .env or .env.local file.");
    process.exit(1);
  }

  console.log(`Connecting to MongoDB to seed administrator: ${email}...`);
  await connectToDatabase();

  const passwordHash = await hashPassword(password);
  const cleanEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ email: cleanEmail });

  if (existing) {
    existing.passwordHash = passwordHash;
    existing.role = "admin";
    existing.status = "active";
    existing.failedLoginCount = 0;
    existing.lockUntil = null;
    await existing.save();
    console.log(`✅ Administrator account updated successfully: ${cleanEmail}`);
  } else {
    await User.create({
      email: cleanEmail,
      passwordHash,
      role: "admin",
      status: "active",
      failedLoginCount: 0,
    });
    console.log(`✅ Administrator account created successfully: ${cleanEmail}`);
  }

  await mongoose.disconnect();
  console.log("Disconnected from database.");
}

seedAdmin().catch((err) => {
  console.error("❌ Failed to seed administrator:", err);
  process.exit(1);
});
