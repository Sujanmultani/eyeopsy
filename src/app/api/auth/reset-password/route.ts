import { NextRequest, NextResponse } from "next/server";
import { resetPasswordSchema } from "@/server/validators/auth";
import { resetPasswordService } from "@/server/services/auth.service";
import { withApiErrors } from "@/server/lib/errors";

export const POST = withApiErrors(async (req: NextRequest) => {
  const body = await req.json();
  const validated = resetPasswordSchema.parse(body);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || undefined;

  const result = await resetPasswordService({
    identifier: validated.identifier,
    otp: validated.otp,
    newPassword: validated.newPassword,
    ip,
    userAgent,
  });

  return NextResponse.json(result);
});
