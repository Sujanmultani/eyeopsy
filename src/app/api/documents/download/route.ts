import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { MerchantDocument } from "@/server/models/MerchantDocument";
import { Merchant } from "@/server/models/Merchant";
import { isCloudinaryConfigured, getSignedDocumentUrl } from "@/server/lib/storage";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";

export async function GET(req: NextRequest) {
  try {
    // 1. Authentication check
    const cookieToken = req.cookies.get("eyeopsy_session")?.value;
    const session = await getServerSession(cookieToken);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const docId = searchParams.get("id");

    // 2. Path traversal & ID validation: reject path traversal and non-ObjectId input
    if (
      !docId ||
      docId.includes("..") ||
      docId.includes("/") ||
      docId.includes("\\") ||
      !mongoose.Types.ObjectId.isValid(docId)
    ) {
      return NextResponse.json({ error: "Invalid document ID" }, { status: 400 });
    }

    // 3. Look up MerchantDocument by MongoDB ObjectId
    await connectToDatabase();
    const doc = await MerchantDocument.findById(docId);
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // 4. Authorization check: Admin OR the owning merchant
    if (session.role !== "admin") {
      const merchant = await Merchant.findOne({ userId: session.userId }).select("_id").lean();
      if (!merchant || !doc.merchantId || !doc.merchantId.equals(merchant._id)) {
        return NextResponse.json({ error: "Document not found" }, { status: 404 });
      }
    }

    // 5. Production check: Cloudinary must be configured, no local storage fallback in production
    const isProduction = process.env.NODE_ENV === "production";
    if (isProduction && !isCloudinaryConfigured) {
      throw new Error(
        "[Security/Storage Error]: Cloudinary is not configured in production. Local storage fallback is prohibited."
      );
    }

    // 6. With Cloudinary, generate a short-lived signed URL (60s)
    if (isCloudinaryConfigured && !doc.cloudinaryPublicId.startsWith("local_")) {
      const signedUrl = await getSignedDocumentUrl(doc.cloudinaryPublicId, 60);
      const acceptHeader = req.headers.get("accept") || "";
      if (acceptHeader.includes("application/json")) {
        return NextResponse.json({ url: signedUrl, expiresInSeconds: 60 });
      }
      return NextResponse.redirect(signedUrl, 307);
    }

    // 7. Non-production local development fallback (read from .secure-storage safely)
    if (isProduction) {
      throw new Error(
        "[Security/Storage Error]: Local storage fallback is prohibited in production."
      );
    }

    // Never build file paths from user input: use stored DB document property with basename
    const safeBaseName = path.basename(doc.cloudinaryPublicId);
    const filePath = path.join(process.cwd(), ".secure-storage", safeBaseName);

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(safeBaseName) || (doc.mimeType?.includes("pdf") ? ".pdf" : ".jpg");

    // Sanitize filename for Content-Disposition (letters, digits, underscore, dot, hyphen only)
    const sanitizedFilename = `kyc_${doc.type}_${doc._id.toString()}${ext}`.replace(/[^a-zA-Z0-9._-]/g, "_");

    let contentType = doc.mimeType || "application/octet-stream";
    if (ext === ".pdf") contentType = "application/pdf";
    if (ext === ".jpg" || ext === ".jpeg") contentType = "image/jpeg";
    if (ext === ".png") contentType = "image/png";

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${sanitizedFilename}"`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { error: err.message || "Failed to download document" },
      { status: 500 }
    );
  }
}
