import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import {
  uploadPublicProductImage,
  validateImageMagicBytes,
  sanitizeFilename,
} from "@/server/lib/storage";

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "catalogue.write");

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    throw new AppError("No image file provided", 400);
  }

  // Max 5 MB
  if (file.size > 5 * 1024 * 1024) {
    throw new AppError("Image file size must be less than 5 MB", 400);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Validate magic bytes
  const detectedMime = validateImageMagicBytes(buffer);
  if (!detectedMime) {
    throw new AppError("Invalid image format. Only JPG, PNG, and WebP images are allowed.", 400);
  }

  const cleanName = sanitizeFilename(file.name);
  const result = await uploadPublicProductImage(buffer, cleanName, detectedMime);

  return NextResponse.json({
    success: true,
    url: result.url,
    publicId: result.publicId,
    name: cleanName,
  });
});
