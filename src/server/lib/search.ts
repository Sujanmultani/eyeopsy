/**
 * Safely sanitizes user-supplied search strings before constructing MongoDB $regex filters.
 * Prevents regex injection, unescaped quantifiers, or ReDoS attacks.
 * Caps query length to maxLength (default 100).
 */
export function escapeRegex(input: unknown, maxLength = 100): string {
  if (typeof input !== "string") {
    return "";
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return "";
  }

  // Cap length to prevent ReDoS / performance issues
  const capped = trimmed.slice(0, maxLength);

  // Escapes regex metacharacters: \ ^ $ . * + ? ( ) [ ] { } |
  return capped.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
