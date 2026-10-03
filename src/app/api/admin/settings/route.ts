import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { getPlatformSettings, updatePlatformSettings } from "@/server/services/orderRules";
import { z } from "zod";

const updateSettingsSchema = z.object({
  firstOrderMinQty: z.number().int().min(1, "First order min quantity must be at least 1"),
  repeatOrderMinQty: z.number().int().min(1, "Repeat order min quantity must be at least 1"),
  minQtyScope: z.enum(["cart_total", "per_product"]),
  reason: z.string().trim().min(3, "Reason is required to update settings (minimum 3 characters)"),
});

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const settings = await getPlatformSettings();
    return NextResponse.json({
      firstOrderMinQty: settings.firstOrderMinQty,
      repeatOrderMinQty: settings.repeatOrderMinQty,
      minQtyScope: settings.minQtyScope,
      updatedAt: settings.updatedAt,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to fetch platform settings" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const validated = updateSettingsSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid settings input" },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1";

    const updated = await updatePlatformSettings({
      adminId: session.userId,
      firstOrderMinQty: validated.data.firstOrderMinQty,
      repeatOrderMinQty: validated.data.repeatOrderMinQty,
      minQtyScope: validated.data.minQtyScope,
      reason: validated.data.reason,
      ip,
    });

    return NextResponse.json({
      success: true,
      message: "Platform settings updated successfully",
      settings: {
        firstOrderMinQty: updated.firstOrderMinQty,
        repeatOrderMinQty: updated.repeatOrderMinQty,
        minQtyScope: updated.minQtyScope,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to update platform settings" },
      { status: 400 }
    );
  }
}
