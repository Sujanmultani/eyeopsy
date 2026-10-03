import fs from "fs";
import path from "path";

// Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf-8").split("\n");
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

import { connectToDatabase } from "../lib/db";
import mongoose from "mongoose";

async function verifyConnection() {
  try {
    console.log("⏳ Connecting to MongoDB Atlas...");
    await connectToDatabase();
    const readyState = mongoose.connection.readyState;
    const statusMap: Record<number, string> = {
      0: "Disconnected",
      1: "Connected (Ready)",
      2: "Connecting",
      3: "Disconnecting",
    };
    console.log(`🔌 Connection Status: ${statusMap[readyState] || readyState}`);
    console.log(`📁 Database Name: ${mongoose.connection.db?.databaseName}`);
    
    // Test a read command on MongoDB
    const collections = await mongoose.connection.db?.listCollections().toArray();
    console.log(`📦 Collections Found (${collections?.length || 0}):`, collections?.map(c => c.name));

    // Count users in DB
    const usersCount = await mongoose.connection.db?.collection("users").countDocuments();
    console.log(`👥 Total Registered Users in 'users' collection: ${usersCount}`);

    await mongoose.disconnect();
    console.log("✅ Database connection verified successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    process.exit(1);
  }
}

verifyConnection();
