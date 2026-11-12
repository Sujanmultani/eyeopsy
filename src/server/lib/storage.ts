import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";

// Initialize Cloudinary if credentials exist
export const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface UploadResult {
  publicId: string;
  mimeType: string;
  size: number;
}

export async function uploadPrivateDocument(
  buffer: Buffer,
  originalFilename: string,
  mimeType: string
): Promise<UploadResult> {
  const size = buffer.length;

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "eyeopsy_kyc_docs",
          type: "authenticated", // Private, requires signature
          resource_type: "auto",
        },
        (error, result) => {
          if (error || !result) {
            return reject(error || new Error("Cloudinary upload failed"));
          }
          resolve({
            publicId: result.public_id,
            mimeType: mimeType || result.format,
            size: result.bytes || size,
          });
        }
      );
      uploadStream.end(buffer);
    });
  }

  // In production, no local storage fallback is allowed
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[Storage Error]: Cloudinary storage is required in production. Local storage fallback is disabled."
    );
  }

  // Fallback local storage for dev/testing when Cloudinary keys are not yet provided
  const uploadDir = path.join(process.cwd(), ".secure-storage");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const cleanExt = path.extname(originalFilename) || (mimeType.includes("pdf") ? ".pdf" : ".jpg");
  const randomId = `local_${Date.now()}_${Math.random().toString(36).substring(2, 9)}${cleanExt}`;
  const localFilePath = path.join(uploadDir, randomId);

  fs.writeFileSync(localFilePath, buffer);

  return {
    publicId: randomId,
    mimeType,
    size,
  };
}

export async function getSignedDocumentUrl(
  publicId: string,
  expiresInSeconds: number = 60
): Promise<string> {
  if (isCloudinaryConfigured && !publicId.startsWith("local_")) {
    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const format = publicId.split(".").pop();

    const signedUrl = cloudinary.utils.private_download_url(publicId, format || "pdf", {
      type: "authenticated",
      expires_at: expiresAt,
    });

    return signedUrl;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[Storage Error]: Cloudinary storage is required in production. Local storage fallback is disabled."
    );
  }

  // Local fallback signed stream route
  return `/api/documents/download?id=${encodeURIComponent(publicId)}`;
}

export async function deletePrivateDocument(publicId: string): Promise<boolean> {
  if (isCloudinaryConfigured && !publicId.startsWith("local_")) {
    try {
      await cloudinary.uploader.destroy(publicId, { type: "authenticated" });
      return true;
    } catch (err) {
      console.error("[Storage] Failed to delete file from Cloudinary:", err);
      return false;
    }
  }

  const uploadDir = path.join(process.cwd(), ".secure-storage");
  const localFilePath = path.join(uploadDir, publicId);
  if (fs.existsSync(localFilePath)) {
    try {
      fs.unlinkSync(localFilePath);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function validateImageMagicBytes(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: RIFF ... WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function sanitizeFilename(filename: string): string {
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);
  const cleanBase = base
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 50);
  return `${cleanBase || "product"}-${Date.now()}${ext.toLowerCase()}`;
}

export async function uploadPublicProductImage(
  buffer: Buffer,
  originalFilename: string,
  _declaredMimeType?: string
): Promise<{ url: string; publicId: string }> {
  void _declaredMimeType;
  const maxSize = 5 * 1024 * 1024; // 5 MB
  if (buffer.length > maxSize) {
    throw new Error("Product image file size cannot exceed 5 MB.");
  }

  const detectedMime = validateImageMagicBytes(buffer);
  if (!detectedMime) {
    throw new Error("Invalid image format. Only authentic JPG, PNG, and WebP images are permitted.");
  }

  const safeFilename = sanitizeFilename(originalFilename);

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "eyeopsy_products",
          public_id: path.parse(safeFilename).name,
          resource_type: "image",
          type: "upload", // Public CDN
        },
        (error, result) => {
          if (error || !result) {
            return reject(error || new Error("Failed to upload image to CDN"));
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      );
      uploadStream.end(buffer);
    });
  }

  // Fallback local static storage for dev/testing
  const publicUploadDir = path.join(process.cwd(), "public", "uploads", "products");
  if (!fs.existsSync(publicUploadDir)) {
    fs.mkdirSync(publicUploadDir, { recursive: true });
  }

  const localFilePath = path.join(publicUploadDir, safeFilename);
  fs.writeFileSync(localFilePath, buffer);

  return {
    url: `/uploads/products/${safeFilename}`,
    publicId: `local_${safeFilename}`,
  };
}
