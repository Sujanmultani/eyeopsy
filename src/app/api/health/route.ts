import { NextResponse } from "next/server";
import { connectToDatabase } from "@/server/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const mongoose = await connectToDatabase();
    // Perform db ping only
    if (!mongoose.connection.db) {
      throw new Error("Database connection not ready");
    }

    await mongoose.connection.db.admin().ping();

    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("[HEALTH_CHECK_ERROR]", error);
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
      },
      { status: 503 }
    );
  }
}
