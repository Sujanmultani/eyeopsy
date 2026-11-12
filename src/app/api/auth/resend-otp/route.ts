import { NextRequest, NextResponse } from "next/server";
import { resendLoginOtpService } from "@/server/services/auth.service";
import { withApiErrors, AppError } from "@/server/lib/errors";

export const POST = withApiErrors(async (req: NextRequest) => {
  let body: { challengeToken?: string } = {};
  try {
    body = (await req.json()) as { challengeToken?: string };
  } catch {
    // Body optional if challengeToken is in cookie
  }

  const challengeCookie = req.cookies.get("login_challenge")?.value;
  const challengeToken = challengeCookie || body?.challengeToken;

  if (!challengeToken) {
    throw new AppError("Challenge expired or invalid. Please sign in again.", 401);
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  const result = await resendLoginOtpService({
    challengeToken,
    ip,
  });

  return NextResponse.json(result);
});
