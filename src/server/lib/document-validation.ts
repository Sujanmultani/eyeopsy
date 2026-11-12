import path from "path";

export interface MagicByteValidationResult {
  valid: boolean;
  detectedType?: string;
  error?: string;
}

/**
 * Validates file buffer by its magic bytes.
 * PDF: %PDF- (0x25 0x50 0x44 0x46 0x2D)
 * JPEG: 0xFF 0xD8 0xFF
 * PNG: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
 * WebP: 0x52 0x49 0x46 0x46 (RIFF at 0) and 0x57 0x45 0x42 0x50 (WEBP at 8)
 */
export function validateDocumentMagicBytes(
  buffer: Buffer,
  declaredMimeType: string,
  filename?: string
): MagicByteValidationResult {
  if (!buffer || buffer.length < 4) {
    const fileLabel = filename ? ` for "${filename}"` : "";
    return {
      valid: false,
      error: `File is empty or corrupted${fileLabel}.`,
    };
  }

  // 1. Detect actual type by magic numbers
  let detectedType: string | undefined;

  // PDF check (%PDF-)
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    detectedType = "application/pdf";
  }
  // PNG check (\x89PNG\r\n\x1a\n)
  else if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    detectedType = "image/png";
  }
  // JPEG check (FF D8 FF)
  else if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    detectedType = "image/jpeg";
  }
  // WebP check (RIFF ... WEBP)
  else if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    detectedType = "image/webp";
  }

  if (!detectedType) {
    return {
      valid: false,
      error: `File content does not match declared type (${declaredMimeType}). Only valid PDF, JPG, PNG, and WebP files are permitted.`,
    };
  }

  // Normalize declared mime type
  const normalizedDeclared = declaredMimeType.toLowerCase().trim();
  const normalizedDetected = detectedType.toLowerCase();

  // Handle jpeg vs jpg alias
  const isJpegMatch =
    (normalizedDeclared === "image/jpeg" || normalizedDeclared === "image/jpg") &&
    (normalizedDetected === "image/jpeg" || normalizedDetected === "image/jpg");

  if (normalizedDeclared !== normalizedDetected && !isJpegMatch) {
    return {
      valid: false,
      detectedType,
      error: `File content does not match declared type. Expected ${declaredMimeType}, detected ${detectedType}.`,
    };
  }

  return {
    valid: true,
    detectedType,
  };
}

/**
 * Sanitizes unsafe filenames: strips directory traversal, keeps only safe characters.
 */
export function sanitizeFilename(filename: string): string {
  if (!filename) return `doc_${Date.now()}`;
  // Extract basename to strip path traversal
  const base = path.basename(filename);
  const ext = path.extname(base);
  const nameWithoutExt = path.basename(base, ext);

  // Replace any non-alphanumeric character (except _ and -) with _
  const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9_\-]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  const sanitizedExt = ext.replace(/[^a-zA-Z0-9.]/g, "").toLowerCase();

  return `${sanitizedName || "document"}${sanitizedExt || ""}`;
}
