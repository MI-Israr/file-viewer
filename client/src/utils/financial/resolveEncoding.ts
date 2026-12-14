/**
 * Encoding resolution for financial files.
 *
 * Resolution order for OFX-family files:
 *  1. Declared ENCODING header
 *  2. Declared CHARSET header
 *  3. Byte-order mark
 *  4. Valid UTF-8 detection
 *  5. Safe fallback
 *  6. Manual override
 *
 * For QIF:
 *  1. Byte-order mark
 *  2. Valid UTF-8 detection
 *  3. Configurable fallback
 *  4. Manual override
 */

export type SupportedEncoding =
  | "auto"
  | "utf-8"
  | "windows-1252"
  | "iso-8859-1"
  | "cp437"
  | "cp850";

export const ENCODING_OPTIONS: SupportedEncoding[] = [
  "auto",
  "utf-8",
  "windows-1252",
  "iso-8859-1",
  "cp437",
  "cp850",
];

/** Browser TextDecoder-supported encodings. */
const BROWSER_SUPPORTED = new Set([
  "utf-8",
  "windows-1252",
  "iso-8859-1",
  "cp437",
  "cp850",
]);

export function isBrowserSupportedEncoding(enc: string): boolean {
  return BROWSER_SUPPORTED.has(enc.toLowerCase());
}

/** Detect BOM and return encoding name. */
export function detectBom(bytes: Uint8Array): string | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf
  ) {
    return "utf-8";
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return "utf-16le";
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return "utf-16be";
  }
  return null;
}

/** Check if bytes are valid UTF-8. */
export function isValidUtf8(bytes: Uint8Array): boolean {
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    decoder.decode(bytes);
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve encoding for OFX-family files.
 * @param bytes First N bytes of the file (for BOM/UTF-8 detection).
 * @param headers Parsed OFX headers (ENCODING, CHARSET).
 * @param override Manual override from user.
 */
export function resolveOfxEncoding(
  bytes: Uint8Array,
  headers: Record<string, string>,
  override: SupportedEncoding = "auto",
): string {
  if (override !== "auto") return override;

  // 1. Declared ENCODING
  const declaredEncoding = headers["ENCODING"]?.toUpperCase().trim();
  if (declaredEncoding === "USASCII" || declaredEncoding === "ISO-8859-1") {
    // Check charset for more specificity
    const charset = headers["CHARSET"]?.toUpperCase().trim();
    if (
      charset &&
      isBrowserSupportedEncoding(charset.replace(/^8859-/, "iso-8859-"))
    ) {
      return normalizeCharsetName(charset);
    }
    return "iso-8859-1";
  }
  if (declaredEncoding === "UTF-8") return "utf-8";

  // 2. Declared CHARSET
  const charset = headers["CHARSET"]?.toUpperCase().trim();
  if (charset) {
    const norm = normalizeCharsetName(charset);
    if (isBrowserSupportedEncoding(norm)) return norm;
  }

  // 3. BOM
  const bom = detectBom(bytes);
  if (bom === "utf-8") return "utf-8";

  // 4. Valid UTF-8
  if (isValidUtf8(bytes)) return "utf-8";

  // 5. Safe fallback
  return "windows-1252";
}

/**
 * Resolve encoding for QIF files.
 */
export function resolveQifEncoding(
  bytes: Uint8Array,
  override: SupportedEncoding = "auto",
  fallback: SupportedEncoding = "windows-1252",
): string {
  if (override !== "auto") return override;

  // 1. BOM
  const bom = detectBom(bytes);
  if (bom === "utf-8") return "utf-8";

  // 2. Valid UTF-8
  if (isValidUtf8(bytes)) return "utf-8";

  // 3. Configurable fallback
  return fallback;
}

function normalizeCharsetName(charset: string): string {
  const upper = charset.toUpperCase().trim();
  if (upper === "UTF-8" || upper === "UTF8") return "utf-8";
  if (upper.startsWith("8859-")) return `iso-${upper.toLowerCase()}`;
  if (upper === "USASCII" || upper === "ASCII") return "windows-1252";
  if (upper === "1252") return "windows-1252";
  return upper.toLowerCase();
}

/** Decode bytes using the resolved encoding. */
export function decodeBytes(bytes: Uint8Array, encoding: string): string {
  try {
    const decoder = new TextDecoder(encoding.toLowerCase(), { fatal: false });
    return decoder.decode(bytes);
  } catch {
    // Fallback to utf-8 with replacement chars
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }
}

/** Check if decoded text has replacement characters suggesting problems. */
export function hasReplacementChars(text: string): boolean {
  return text.includes("\uFFFD");
}
