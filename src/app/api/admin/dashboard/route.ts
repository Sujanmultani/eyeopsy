import { NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { getAdminDashboardCountsService } from "@/server/services/admin.service";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const counts = await getAdminDashboardCountsService();
    return NextResponse.json(counts);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to load dashboard metrics" },
      { status: 500 }
    );
  }
}
