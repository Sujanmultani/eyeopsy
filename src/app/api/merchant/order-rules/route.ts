import { NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { getRequiredMinQty } from "@/server/services/orderRules";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "merchant") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.userId });
    if (!merchant) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const rules = await getRequiredMinQty(merchant._id);

    return NextResponse.json({
      requiredMinQty: rules.requiredMinQty,
      isFirstOrder: rules.isFirstOrder,
      minQtyScope: rules.minQtyScope,
      completedOrderCount: rules.completedOrderCount,
      trialEnabled: rules.trialEnabled,
      trialQty: rules.trialQty,
      isTrialEligible: rules.isTrialEligible,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to fetch order rules" },
      { status: 500 }
    );
  }
}
