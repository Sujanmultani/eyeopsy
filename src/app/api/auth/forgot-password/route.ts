import { NextRequest, NextResponse } from "next/server";
import { forgotPasswordSchema } from "@/server/validators/auth";
import { forgotPasswordService } from "@/server/services/auth.service";
import { withApiErrors } from "@/server/lib/errors";

export const POST = withApiErrors(async (req: NextRequest) => {
  const body = await req.json();
  const validated = forgotPasswordSchema.parse(body);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  const result = await forgotPasswordService({
    identifier: validated.identifier,
    ip,
  });

  return NextResponse.json(result);
});
