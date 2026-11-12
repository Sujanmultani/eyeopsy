import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Brand } from "@/server/models/Brand";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { z } from "zod";

const createBrandSchema = z.object({
  name: z.string().min(1, "Brand name is required").trim(),
  prefix: z.string().min(2).max(6).trim().toUpperCase().optional(),
  description: z.string().optional(),
  logoUrl: z.string().url().optional(),
});

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.read");

  await connectToDatabase();
  const brands = await Brand.find({ status: "active" }).sort({ name: 1 }).lean();
  return NextResponse.json({ brands });
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.write");

  const body = await req.json();
  const validated = createBrandSchema.parse(body);

  await connectToDatabase();

  const slug = validated.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const existing = await Brand.findOne({ $or: [{ name: validated.name }, { slug }] });
  if (existing) {
    throw new AppError("A brand with this name already exists", 409);
  }

  const prefix =
    validated.prefix ||
    validated.name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() ||
    "BRD";

  const brand = await Brand.create({
    name: validated.name,
    slug,
    prefix,
    description: validated.description,
    logoUrl: validated.logoUrl,
    status: "active",
  });

  return NextResponse.json({ success: true, brand }, { status: 201 });
});
