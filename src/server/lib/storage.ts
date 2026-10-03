import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";

// Initialize Cloudinary if credentials exist
const isCloudinaryConfigured = Boolean(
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
  expiresInSeconds: number = 300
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

  // Local fallback signed stream route
  return `/api/documents/download?id=${encodeURIComponent(publicId)}`;
}
