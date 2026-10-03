import { NextRequest, NextResponse } from "next/server";
import { getServerSession, SESSION_COOKIE_NAME } from "@/server/lib/auth";
import { logoutService } from "@/server/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1";

    if (session?.userId) {
      await logoutService(session.userId, ip);
    }

    const response = NextResponse.json({ success: true, message: "Logged out successfully" });

    // Clear session cookie
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: "",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to log out" },
      { status: 500 }
    );
  }
}
