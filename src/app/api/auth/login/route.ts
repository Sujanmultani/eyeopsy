import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/server/validators/auth";
import { initiateLoginService } from "@/server/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = loginSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "127.0.0.1";

    const result = await initiateLoginService({
      identifier: validated.data.identifier,
      password: validated.data.password,
      ip,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to process login" },
      { status: 400 }
    );
  }
}
