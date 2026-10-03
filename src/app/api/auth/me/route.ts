import { NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { User } from "@/server/models/User";
import { Merchant } from "@/server/models/Merchant";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    await connectToDatabase();
    const user = await User.findById(session.userId).select("-passwordHash");
    if (!user || user.status !== "active") {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    // Verify token version for revoked sessions
    if ((user.tokenVersion || 0) !== session.tokenVersion) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    let merchant = null;
    if (user.role === "merchant") {
      merchant = await Merchant.findOne({ userId: user._id });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
        merchant: merchant
          ? {
              id: merchant._id.toString(),
              applicationId: merchant.applicationId,
              merchantCode: merchant.merchantCode,
              businessName: merchant.businessName,
              status: merchant.status,
              trialUsed: merchant.trialUsed,
            }
          : null,
      },
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to fetch user session" },
      { status: 500 }
    );
  }
}
