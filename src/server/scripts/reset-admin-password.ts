import fs from "fs";
import path from "path";
import readline from "readline";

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

function promptHidden(promptText: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    if (process.stdin.isTTY) {
      process.stdout.write(promptText);
      let password = "";
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.setEncoding("utf-8");

      const onData = (chunk: Buffer | string) => {
        const char = chunk.toString();
        if (char === "\n" || char === "\r" || char === "\u0004") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.removeListener("data", onData);
          process.stdout.write("\n");
          rl.close();
          resolve(password);
        } else if (char === "\u0003") {
          process.stdout.write("\n");
          process.exit(1);
        } else if (char === "\b" || char === "\x7f") {
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write("\b \b");
          }
        } else {
          password += char;
          process.stdout.write("*");
        }
      };

      process.stdin.on("data", onData);
    } else {
      rl.question(promptText, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    }
  });
}

function promptVisible(promptText: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(promptText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function runResetAdminPassword() {
  const { connectToDatabase } = await import("../lib/db");
  const { User } = await import("../models/User");
  const { hashPassword } = await import("../lib/auth");
  const { logAudit } = await import("../lib/audit");
  const mongoose = (await import("mongoose")).default;

  console.log("\n========================================================");
  console.log("       EYEOPSY ADMIN EMERGENCY RECOVERY TOOL            ");
  console.log("========================================================\n");

  const defaultEmail = process.env.ADMIN_EMAIL || "admin@eyeopsy.com";
  const emailInput = await promptVisible(`Admin Email [default: ${defaultEmail}]: `);
  const email = (emailInput || defaultEmail).trim().toLowerCase();

  const newPassword = await promptHidden("Enter new admin password (input hidden): ");
  const confirmPassword = await promptHidden("Confirm new admin password (input hidden): ");

  if (newPassword !== confirmPassword) {
    console.error("\n❌ Error: Passwords do not match.");
    process.exit(1);
  }

  // Enforce strong 12+ character policy
  const hasMinLength = newPassword.length >= 12;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);

  if (!hasMinLength || !hasUpper || !hasLower || !hasNumber || !hasSpecial) {
    console.error(
      "\n❌ Error: Password rejected. Admin passwords must be at least 12 characters long and contain uppercase, lowercase, numbers, and special characters."
    );
    process.exit(1);
  }

  console.log("\nConnecting to database...");
  await connectToDatabase();

  const adminUser = await User.findOne({ email, role: "admin" });
  if (!adminUser) {
    console.error(`\n❌ Error: No admin user found with email: ${email}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const passwordHash = await hashPassword(newPassword);
  adminUser.passwordHash = passwordHash;
  adminUser.tokenVersion = (adminUser.tokenVersion || 0) + 1; // Invalidate all existing sessions
  adminUser.failedLoginCount = 0;
  adminUser.hourlyFailedCount = 0;
  adminUser.lockUntil = null;
  adminUser.status = "active";
  await adminUser.save();

  await logAudit({
    actorId: adminUser._id.toString(),
    actorRole: "admin",
    action: "ADMIN_RECOVERY_PASSWORD_RESET",
    entityType: "User",
    entityId: adminUser._id.toString(),
    reason: "Admin password reset via admin:reset-password recovery CLI",
  });

  await mongoose.disconnect();
  console.log("\n✅ Success: Admin password updated and all existing sessions revoked.");
}

runResetAdminPassword().catch((err) => {
  console.error("❌ Failed to reset admin password:", err);
  process.exit(1);
});
