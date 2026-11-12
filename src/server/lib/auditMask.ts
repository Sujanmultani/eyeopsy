const SENSITIVE_KEY_PATTERNS = [
  /password/i,
  /secret/i,
  /token/i,
  /otp/i,
  /iphash/i,
  /privatekey/i,
];

const BANK_ACCOUNT_PATTERNS = [
  /bank.*account/i,
  /account.*number/i,
  /bankno/i,
];

/**
 * Recursively masks sensitive fields in before/after JSON objects for audit logs.
 * - Password hashes, OTPs, and auth tokens are replaced with [REDACTED].
 * - Bank account numbers are masked showing only the last 4 digits.
 */
export function maskSensitiveAuditData(data: unknown): unknown {
  if (data === null || data === undefined) {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => maskSensitiveAuditData(item));
  }

  if (typeof data === "object") {
    const maskedObj: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      if (BANK_ACCOUNT_PATTERNS.some((pattern) => pattern.test(key))) {
        if (typeof value === "string" && value.length > 4) {
          maskedObj[key] = "*".repeat(value.length - 4) + value.slice(-4);
        } else {
          maskedObj[key] = "[REDACTED]";
        }
      } else if (SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key))) {
        maskedObj[key] = "[REDACTED]";
      } else if (typeof value === "object" && value !== null) {
        maskedObj[key] = maskSensitiveAuditData(value);
      } else {
        maskedObj[key] = value;
      }
    }

    return maskedObj;
  }

  return data;
}
