/**
 * Type definitions for the CBR & CBZ comic archive viewer.
 */

/** Actual container format detected from magic bytes. */
export type ArchiveContainer = "zip" | "rar" | "unknown";

/** File extension as declared by the filename. */
export type DeclaredExtension = "cbr" | "cbz" | "unknown";

/** Classification of an archive entry. */
export type EntryClassification =
  | "page"
  | "metadata"
  | "system-noise"
  | "unsupported"
  | "blocked-path"
  | "nested-archive"
  | "directory"
  | "symlink"
  | "unknown";

/** A single archive entry after manifest inspection. */
export interface ComicEntry {
  /** Normalised path inside the archive (forward slashes, no leading slash). */
  path: string;
  /** Original path as stored in the archive. */
  originalPath: string;
  /** Lowercase extension without dot, e.g. "jpg". */
  ext: string;
  /** Compressed/packed size in bytes. */
  packedSize: number;
  /** Uncompressed size in bytes. */
  unpackedSize: number;
  /** Classification determined during scan. */
  classification: EntryClassification;
  /** Whether the entry is encrypted. */
  encrypted: boolean;
  /** Whether the entry is a directory. */
  isDirectory: boolean;
  /** Whether the entry is a symlink or special file. */
  isSpecial: boolean;
  /** Whether the path was flagged as unsafe (traversal, absolute, etc.). */
  unsafePath: boolean;
}

/** Parsed ComicInfo.xml metadata (all fields optional). */
export interface ComicInfo {
  title?: string;
  series?: string;
  number?: string;
  count?: string;
  volume?: string;
  summary?: string;
  year?: string;
  month?: string;
  day?: string;
  writer?: string;
  penciller?: string;
  inker?: string;
  colorist?: string;
  letterer?: string;
  coverArtist?: string;
  editor?: string;
  publisher?: string;
  imprint?: string;
  genre?: string;
  languageISO?: string;
  format?: string;
  ageRating?: string;
  characters?: string;
  teams?: string;
  locations?: string;
  storyArc?: string;
  seriesGroup?: string;
  scanInformation?: string;
  pageCount?: string;
  manga?: string;
}

/** Summary of the archive scan. */
export interface ArchiveInfo {
  /** Actual container detected from magic bytes. */
  container: ArchiveContainer;
  /** Extension from the filename. */
  declaredExtension: DeclaredExtension;
  /** Whether the declared extension matches the actual container. */
  extensionMismatch: boolean;
  /** Total number of entries in the archive. */
  totalEntries: number;
  /** Number of entries classified as comic pages. */
  pageCount: number;
  /** Sorted page entries (classification === "page"). */
  pages: ComicEntry[];
  /** All entries (including non-page). */
  entries: ComicEntry[];
  /** Compressed size of the archive in bytes. */
  compressedSize: number;
  /** Total expanded size of all entries in bytes (when available). */
  expandedSize: number;
  /** Whether the archive is encrypted/password-protected. */
  encrypted: boolean;
  /** Whether the archive is a solid RAR. */
  solid: boolean;
  /** Whether the archive is multi-volume. */
  multiVolume: boolean;
  /** Whether ComicInfo.xml was found. */
  hasComicInfo: boolean;
  /** Parsed ComicInfo.xml metadata (null if not present or invalid). */
  comicInfo: ComicInfo | null;
  /** Number of entries classified as unsupported. */
  unsupportedCount: number;
  /** Number of entries classified as unsafe. */
  unsafeCount: number;
  /** Number of system/noise entries. */
  systemNoiseCount: number;
  /** Number of nested archive entries. */
  nestedArchiveCount: number;
  /** Warnings generated during scan. */
  warnings: string[];
}

/** Result of a page extraction request. */
export interface PageData {
  /** Request ID for stale-response filtering. */
  requestId: number;
  /** Zero-based page index. */
  pageIndex: number;
  /** Blob URL for the page image. */
  url: string;
  /** MIME type of the image. */
  mimeType: string;
  /** Width in pixels (if available). */
  width?: number;
  /** Height in pixels (if available). */
  height?: number;
  /** Size in bytes. */
  size: number;
}

/** Result of a thumbnail extraction request. */
export interface ThumbnailData {
  /** Request ID for stale-response filtering. */
  requestId: number;
  /** Zero-based page index. */
  pageIndex: number;
  /** Blob URL for the thumbnail image (may be full-size if thumbnail generation unavailable). */
  url: string;
  /** Width of the thumbnail in pixels. */
  width: number;
  /** Height of the thumbnail in pixels. */
  height: number;
}

/** Sanitization classification summary for the UI. */
export interface SanitizeSummary {
  /** Number of safe page images to keep. */
  keptPages: number;
  /** Number of removed unsupported files. */
  removedUnsupported: number;
  /** Number of removed system/noise files. */
  removedSystemNoise: number;
  /** Number of removed invalid/unsafe entries. */
  removedInvalid: number;
  /** Number of removed nested archives. */
  removedNestedArchives: number;
  /** Whether ComicInfo.xml will be preserved. */
  preserveMetadata: boolean;
  /** Whether ComicInfo.xml was found and valid. */
  metadataFound: boolean;
  /** Output filename. */
  outputFilename: string;
}

/** Sanitization progress stages. */
export type SanitizeStage =
  | "inspecting"
  | "validating"
  | "building"
  | "preparing-download";

/** Progress update during sanitization. */
export interface SanitizeProgress {
  stage: SanitizeStage;
  percent: number;
}

/** Result of sanitization. */
export interface SanitizeResult {
  /** Blob URL for the sanitized CBZ. */
  url: string;
  /** Size of the sanitized archive in bytes. */
  size: number;
  /** Summary of what was kept/removed. */
  summary: SanitizeSummary;
}

/** Reading direction. */
export type ReadingDirection = "ltr" | "rtl";

/** Reader display mode. */
export type ReaderMode = "single" | "two-page";

/** Fit mode for the reader. */
export type FitMode = "width" | "height" | "manual";

/** Saved reading progress for a comic. */
export interface ComicProgress {
  currentPage: number;
  bookmarks: number[];
  direction: ReadingDirection;
  mangaMode: boolean;
  updatedAt: number;
}

/** Worker request message types. */
export type ComicWorkerRequest =
  | { type: "INIT_ARCHIVE"; file: File; password?: string }
  | { type: "GET_PAGE"; requestId: number; pageIndex: number }
  | { type: "GET_THUMBNAIL"; requestId: number; pageIndex: number; targetWidth?: number }
  | { type: "SANITIZE_ARCHIVE"; preserveMetadata: boolean; outputFilename: string }
  | { type: "PROVIDE_PASSWORD"; password: string }
  | { type: "CANCEL"; requestId?: number }
  | { type: "RESET" };

/** Worker response message types. */
export type ComicWorkerResponse =
  | { type: "ARCHIVE_INFO"; archiveInfo: ArchiveInfo }
  | { type: "PAGE_DATA"; pageData: PageData }
  | { type: "THUMBNAIL_DATA"; thumbnailData: ThumbnailData }
  | { type: "PASSWORD_REQUIRED" }
  | { type: "SANITIZE_PROGRESS"; progress: SanitizeProgress }
  | { type: "SANITIZE_COMPLETE"; result: SanitizeResult }
  | { type: "PROGRESS"; phase: string; percent: number }
  | { type: "ERROR"; errorCode: string; message: string };