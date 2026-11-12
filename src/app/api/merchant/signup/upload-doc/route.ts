import { NextRequest, NextResponse } from "next/server";
import { uploadPrivateDocument } from "@/server/lib/storage";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import {
  validateDocumentMagicBytes,
  sanitizeFilename,
} from "@/server/lib/document-validation";
import { connectToDatabase } from "@/server/lib/db";
import { MerchantDocument } from "@/server/models/MerchantDocument";

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    // Rate limit document uploads: 30 per 10 minutes per IP
    const rateLimit = await checkRateLimit(`doc_upload:ip:${ip}`, 30, 600);
    if (!rateLimit.success) {
      return createRateLimitResponse(rateLimit.reset);
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const type = formData.get("type") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Only PDF, JPG, PNG, and WebP are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds the 5MB maximum limit." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validate by magic bytes and sanitize filename
    const sanitizedName = sanitizeFilename(file.name);
    const magicValidation = validateDocumentMagicBytes(buffer, file.type, sanitizedName);
    if (!magicValidation.valid) {
      return NextResponse.json(
        { error: magicValidation.error || "File content does not match declared type." },
        { status: 400 }
      );
    }

    const uploadResult = await uploadPrivateDocument(
      buffer,
      sanitizedName,
      magicValidation.detectedType || file.type
    );

    const validDocTypes = [
      "gst_certificate",
      "business_pan",
      "shop_license",
      "udyam",
      "identity_pan",
    ] as const;
    const docType = validDocTypes.includes(type as (typeof validDocTypes)[number])
      ? (type as (typeof validDocTypes)[number])
      : "identity_pan";

    // Stage document in DB so daily cleanup can track unattached uploads after 24h
    await connectToDatabase();
    await MerchantDocument.create({
      merchantId: undefined,
      type: docType,
      cloudinaryPublicId: uploadResult.publicId,
      mimeType: uploadResult.mimeType,
      size: uploadResult.size,
      status: "submitted",
    });

    return NextResponse.json({
      success: true,
      type,
      fileName: sanitizedName,
      cloudinaryPublicId: uploadResult.publicId,
      mimeType: uploadResult.mimeType,
      size: uploadResult.size,
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error("[upload-doc error]:", err);
    return NextResponse.json(
      { error: "Failed to upload document. Please check the file and try again." },
      { status: 500 }
    );
  }
}
