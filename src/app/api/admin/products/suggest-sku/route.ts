import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { generateSuggestedSku } from "@/server/services/product.service";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.read");

  const { searchParams } = req.nextUrl;
  const brand = searchParams.get("brand") || undefined;
  const categorySlug = searchParams.get("categorySlug") || undefined;

  await connectToDatabase();
  const suggestedSku = await generateSuggestedSku(brand, categorySlug);

  return NextResponse.json({ sku: suggestedSku });
});
