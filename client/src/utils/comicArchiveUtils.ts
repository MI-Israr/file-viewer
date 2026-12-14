/**
 * Utility functions for comic archive handling.
 * Shared between the worker and main thread.
 */

/** Page image extensions that are safe to render (browser-native). */
export const PAGE_IMAGE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "bmp",
  "avif",
] as const;

/** Extensions that must NEVER be rendered as comic pages. */
export const BLOCKED_PAGE_EXTENSIONS = [
  "html",
  "htm",
  "js",
  "mjs",
  "svg",
  "xhtml",
  "xml",
] as const;

/** Nested archive extensions to flag during scan. */
export const NESTED_ARCHIVE_EXTENSIONS = [
  "zip",
  "rar",
  "7z",
  "tar",
  "gz",
  "tgz",
  "cbr",
  "cbz",
  "cb7",
  "cba",
  "cbt",
] as const;

/** System/noise file names and patterns to ignore. */
export const SYSTEM_NOISE_PATTERNS = [
  "__macosx",
  ".ds_store",
  "thumbs.db",
  "desktop.ini",
  "folder.jpg",
  "folder.png",
  "cover.jpg",
  "cover.png",
] as const;

/** Image magic byte signatures for validation. */
export interface ImageSignature {
  ext: string;
  mimeType: string;
  check: (bytes: Uint8Array) => boolean;
}

export const IMAGE_SIGNATURES: ImageSignature[] = [
  {
    ext: "jpg",
    mimeType: "image/jpeg",
    check: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: "png",
    mimeType: "image/png",
    check: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    ext: "gif",
    mimeType: "image/gif",
    check: (b) =>
      b.length >= 6 &&
      b[0] === 0x47 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      (b[3] === 0x38 && (b[4] === 0x37 || b[4] === 0x39)) &&
      b[5] === 0x61,
  },
  {
    ext: "webp",
    mimeType: "image/webp",
    check: (b) =>
      b.length >= 12 &&
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
  {
    ext: "bmp",
    mimeType: "image/bmp",
    check: (b) => b.length >= 2 && b[0] === 0x42 && b[1] === 0x4d,
  },
  {
    ext: "avif",
    mimeType: "image/avif",
    check: (b) =>
      b.length >= 12 &&
      b[4] === 0x66 &&
      b[5] === 0x74 &&
      b[6] === 0x79 &&
      b[7] === 0x70 &&
      ((b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69 && b[11] === 0x66) ||
        (b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69 && b[11] === 0x73)),
  },
];

/** Detect actual archive container from magic bytes. */
export function detectContainer(bytes: Uint8Array): "zip" | "rar" | "unknown" {
  if (bytes.length < 7) return "unknown";
  // ZIP: PK\x03\x04 or PK\x05\x06 (empty) or PK\x07\x08 (spanned)
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    if (
      bytes[2] === 0x03 ||
      bytes[2] === 0x05 ||
      bytes[2] === 0x07
    ) {
      return "zip";
    }
  }
  // RAR4: Rar!\x1a\x07
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x61 &&
    bytes[2] === 0x72 &&
    bytes[3] === 0x21 &&
    bytes[4] === 0x1a &&
    bytes[5] === 0x07
  ) {
    return "rar";
  }
  // RAR5: Rar!\x1a\x07\x01\x00
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x61 &&
    bytes[2] === 0x72 &&
    bytes[3] === 0x21 &&
    bytes[4] === 0x1a &&
    bytes[5] === 0x07 &&
    bytes[6] === 0x01
  ) {
    return "rar";
  }
  return "unknown";
}

/** Validate image bytes against known signatures. Returns the matching signature or null. */
export function validateImageSignature(bytes: Uint8Array): ImageSignature | null {
  for (const sig of IMAGE_SIGNATURES) {
    if (sig.check(bytes)) return sig;
  }
  return null;
}

/** Get the extension from a filename (without dot, lowercase). */
export function getExt(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot < 0 || dot === filename.length - 1) return "";
  return filename.slice(dot + 1).toLowerCase();
}

/** Normalise an archive path: forward slashes, no leading slash, collapse dots. */
export function normalisePath(path: string): string {
  let p = path.replace(/\\/g, "/");
  // Remove leading slashes
  p = p.replace(/^\/+/, "");
  // Remove drive-letter prefixes like C:
  p = p.replace(/^[a-zA-Z]:/, "");
  // Remove null bytes and control chars
  p = p.replace(/[\x00-\x1f]/g, "");
  // Collapse multiple slashes
  p = p.replace(/\/+/g, "/");
  return p;
}

/** Check if a path is unsafe (traversal, absolute, etc.). */
export function isUnsafePath(path: string): boolean {
  const normalised = normalisePath(path);
  if (normalised !== path.replace(/\\/g, "/")) return true;
  if (path.includes("../") || path.includes("..\\")) return true;
  if (path.startsWith("/") || path.startsWith("\\")) return true;
  // Drive-letter paths
  if (/^[a-zA-Z]:/.test(path)) return true;
  if (path.includes("\0")) return true;
  // Check for traversal after normalisation
  const parts = normalised.split("/");
  for (const part of parts) {
    if (part === "..") return true;
  }
  return false;
}

/** Check if a path is a system/noise file. */
export function isSystemNoise(path: string): boolean {
  const lower = path.toLowerCase();
  // Check __MACOSX/ prefix
  if (lower.startsWith("__macosx/")) return true;
  // Check exact noise filenames
  const basename = lower.split("/").pop() ?? "";
  for (const pattern of SYSTEM_NOISE_PATTERNS) {
    if (basename === pattern) return true;
    if (lower.includes(`/${pattern}/`)) return true;
  }
  // Hidden files starting with . (but not just "." or "..")
  if (basename.startsWith(".") && basename.length > 1 && basename !== "..") {
    // Allow .avif etc. but block .ds_store, ._something
    if (basename === ".ds_store") return true;
    if (basename.startsWith("._")) return true;
  }
  return false;
}

/** Natural sort comparator for comic page paths. */
const naturalCollator = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

/** Sort page entries naturally (case-insensitive, numeric-aware). */
export function naturalSortPaths(a: string, b: string): number {
  return naturalCollator.compare(a, b);
}

/** Classify an archive entry based on its path and metadata. */
export function classifyEntry(
  path: string,
  isDirectory: boolean,
  isSpecial: boolean,
): {
  classification: import("@/types/comicArchive").EntryClassification;
  ext: string;
} {
  const ext = getExt(path);
  const lowerPath = path.toLowerCase();

  if (isDirectory) {
    return { classification: "directory", ext };
  }

  if (isSpecial) {
    return { classification: "symlink", ext };
  }

  if (isUnsafePath(path)) {
    return { classification: "blocked-path", ext };
  }

  if (isSystemNoise(path)) {
    return { classification: "system-noise", ext };
  }

  // Check for ComicInfo.xml (case-insensitive)
  const basename = lowerPath.split("/").pop() ?? "";
  if (basename === "comicinfo.xml") {
    return { classification: "metadata", ext: "xml" };
  }

  // Check for nested archives
  if ((NESTED_ARCHIVE_EXTENSIONS as readonly string[]).includes(ext)) {
    return { classification: "nested-archive", ext };
  }

  // Check for blocked page extensions
  if ((BLOCKED_PAGE_EXTENSIONS as readonly string[]).includes(ext)) {
    return { classification: "unsupported", ext };
  }

  // Check for page image extensions
  if ((PAGE_IMAGE_EXTENSIONS as readonly string[]).includes(ext)) {
    return { classification: "page", ext };
  }

  return { classification: "unknown", ext };
}

/** Archive safety limits. */
export interface ComicLimits {
  fileWarning: number;
  hardArchiveInputLimit: number;
  totalExpandedDataLimit: number;
  maxArchiveEntries: number;
  maxComicPages: number;
  maxSingleExpandedEntry: number;
  decompressionRatioThreshold: number;
}

/** Desktop limits. */
export const DESKTOP_LIMITS: ComicLimits = {
  fileWarning: 100 * 1024 * 1024,
  hardArchiveInputLimit: 200 * 1024 * 1024,
  totalExpandedDataLimit: 600 * 1024 * 1024,
  maxArchiveEntries: 2000,
  maxComicPages: 1000,
  maxSingleExpandedEntry: 50 * 1024 * 1024,
  decompressionRatioThreshold: 40,
};

/** Mobile/constrained limits. */
export const MOBILE_LIMITS: ComicLimits = {
  fileWarning: 40 * 1024 * 1024,
  hardArchiveInputLimit: 100 * 1024 * 1024,
  totalExpandedDataLimit: 250 * 1024 * 1024,
  maxArchiveEntries: 1000,
  maxComicPages: 600,
  maxSingleExpandedEntry: 30 * 1024 * 1024,
  decompressionRatioThreshold: 40,
};

/** Detect mobile/constrained environment. */
export function isMobileEnvironment(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /android|iphone|ipad|ipod|mobile/i.test(ua);
}

/** Get the appropriate limits for the current environment. */
export function getComicLimits(): ComicLimits {
  return isMobileEnvironment() ? MOBILE_LIMITS : DESKTOP_LIMITS;
}

/** Format bytes as human-readable string. */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Generate zero-padded filename for sanitized output. */
export function paddedFilename(index: number, total: number, ext: string): string {
  const padLength = Math.max(3, String(total).length);
  return `${String(index + 1).padStart(padLength, "0")}.${ext}`;
}