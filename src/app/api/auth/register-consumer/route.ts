import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/server/lib/db";
import { User } from "@/server/models/User";
import { hashPassword } from "@/server/lib/auth";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors, AppError } from "@/server/lib/errors";

const registerConsumerSchema = z.object({
  name: z.string().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address").toLowerCase(),
  mobile: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  address: z
    .object({
      line1: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      pin: z.string().optional(),
    })
    .optional(),
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const body = await req.json();
  const validated = registerConsumerSchema.parse(body);

  await connectToDatabase();

  const existing = await User.findOne({ email: validated.email });
  if (existing) {
    throw new AppError("An account with this email address already exists. Please log in.", 400);
  }

  const passwordHash = await hashPassword(validated.password);

  const newUser = await User.create({
    email: validated.email,
    mobile: validated.mobile,
    passwordHash,
    role: "consumer",
    status: "active",
  });

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  await logAudit({
    actorId: newUser._id.toString(),
    actorRole: "consumer",
    action: "consumer.register",
    entityType: "User",
    entityId: newUser._id.toString(),
    ip,
    after: { email: newUser.email, role: newUser.role },
  }).catch(() => {});

  return NextResponse.json({
    success: true,
    message: "Account registered successfully. You can now sign in.",
    user: {
      id: newUser._id.toString(),
      email: newUser.email,
      role: newUser.role,
    },
  });
});
