/**
 * Sanitizes and validates post-authentication redirection destinations.
 * Enforces role-based permissions and eliminates open redirect vulnerabilities.
 */
export function getSafeRedirectUrl(
  callbackUrl: string | null | undefined,
  role: "admin" | "merchant" | "consumer" | string,
  merchantStatus?: string
): string {
  // Determine default target based on role & status
  let defaultUrl = "/";
  if (role === "admin") {
    defaultUrl = "/admin";
  } else if (role === "merchant") {
    defaultUrl = merchantStatus === "approved" ? "/merchant" : "/merchant/application-status";
  }

  if (!callbackUrl || typeof callbackUrl !== "string") {
    return defaultUrl;
  }

  const trimmed = callbackUrl.trim();

  // Reject empty string or anything not starting with a single "/"
  if (!trimmed.startsWith("/")) {
    return defaultUrl;
  }

  // Reject protocol-relative URLs (//evil.com)
  if (trimmed.startsWith("//")) {
    return defaultUrl;
  }

  // Reject backslashes (/\evil.com or /\/evil.com)
  if (trimmed.includes("\\")) {
    return defaultUrl;
  }

  // Reject schemes or control sequences
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || /[\r\n\t]/.test(trimmed)) {
    return defaultUrl;
  }

  // Role-based destination gating:
  if (role === "admin") {
    // Admins only redirect to /admin/*
    if (trimmed === "/admin" || trimmed.startsWith("/admin/")) {
      return trimmed;
    }
    return "/admin";
  }

  if (role === "merchant") {
    if (merchantStatus !== "approved") {
      // Pending/rejected merchants must only visit application-status
      return "/merchant/application-status";
    }

    // Approved merchants can only visit /merchant/* (excluding signup)
    if (
      (trimmed === "/merchant" || trimmed.startsWith("/merchant/")) &&
      !trimmed.startsWith("/merchant/signup")
    ) {
      return trimmed;
    }
    return "/merchant";
  }

  // General/consumer users cannot access /admin or /merchant portals
  if (trimmed.startsWith("/admin") || trimmed.startsWith("/merchant")) {
    return defaultUrl;
  }

  return trimmed;
}
