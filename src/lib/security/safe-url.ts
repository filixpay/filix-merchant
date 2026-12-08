const SAFE_HTTP_PROTOCOLS = new Set(["http:", "https:"]);

const SAFE_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

/** ~10 MB binary image (~13.4 MB base64). */
const MAX_IMAGE_BASE64_LENGTH = 14_000_000;
const BASE64_FORMAT_RE =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/**
 * Return the trimmed URL string only when it parses as an absolute http(s) URL
 * without embedded credentials; otherwise return null to block javascript:, data:, etc.
 */
export function sanitizeHttpUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return null;
    }
    return SAFE_HTTP_PROTOCOLS.has(parsed.protocol) ? trimmed : null;
  } catch {
    return null;
  }
}

/**
 * Build a base64 data URI only for allowlisted standard raster image MIME types
 * and valid Base64 syntax/format within size limits.
 * Note: This validates Base64 syntax/format (not padding-bit canonicality or
 * actual file bytes); server-side magic-byte detection is still required.
 */
export function buildSafeImageDataUri(
  mimeType: string | null | undefined,
  base64: string | null | undefined,
): string | null {
  if (typeof mimeType !== "string" || typeof base64 !== "string") {
    return null;
  }
  if (base64.length > MAX_IMAGE_BASE64_LENGTH) {
    return null;
  }
  const normalizedMime = mimeType.trim().toLowerCase();
  const compactBase64 = base64.replace(/\s+/g, "");
  if (
    !compactBase64 ||
    compactBase64.length % 4 !== 0 ||
    !BASE64_FORMAT_RE.test(compactBase64) ||
    !SAFE_IMAGE_MIME_TYPES.has(normalizedMime)
  ) {
    return null;
  }
  return `data:${normalizedMime};base64,${compactBase64}`;
}
