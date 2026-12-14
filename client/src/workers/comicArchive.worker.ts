/**
 * Comic Archive Web Worker
 *
 * Handles archive inspection, page extraction, thumbnail generation,
 * and sanitization for CBR (RAR) and CBZ (ZIP) comic archives.
 * All processing happens in the browser — no server uploads.
 *
 * Dependencies:
 * - jszip for ZIP/CBZ parsing and sanitized CBZ creation
 * - node-unrar-js (MIT) for RAR/CBR parsing via WebAssembly
 *
 * The RAR WASM (unrar.wasm) is loaded lazily only when a CBR file is opened.
 * Opening a CBZ file does NOT download the RAR WASM.
 */

import JSZip from "jszip";
import {
  detectContainer,
  classifyEntry,
  naturalSortPaths,
  validateImageSignature,
  normalisePath,
  isUnsafePath,
  getExt,
  paddedFilename,
  getComicLimits,
  type ComicLimits,
} from "@/utils/comicArchiveUtils";
import {
  reconstructComicInfo,
  parseComicInfo,
  hasDangerousXmlConstructs,
} from "@/utils/comicInfoUtils";
import type {
  ArchiveInfo,
  ComicEntry,
  ComicInfo,
  ComicWorkerRequest,
  ComicWorkerResponse,
  SanitizeResult,
  SanitizeSummary,
  SanitizeProgress,
  PageData,
  ThumbnailData,
} from "@/types/comicArchive";

// ─── State ──────────────────────────────────────────────────────────────────

let archiveBuffer: ArrayBuffer | null = null;
let container: "zip" | "rar" | "unknown" = "unknown";
let declaredExt: "cbr" | "cbz" | "unknown" = "unknown";
let entries: ComicEntry[] = [];
let pages: ComicEntry[] = [];
let comicInfo: ComicInfo | null = null;
let hasComicInfo = false;
let password: string | null = null;
let isEncrypted = false;
let isSolid = false;
let isMultiVolume = false;
let compressedSize = 0;
let limits: ComicLimits = getComicLimits();
const cancelledRequestIds = new Set<number>();
let currentFile: File | null = null;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function postMessage_(msg: ComicWorkerResponse) {
  (self as unknown as Worker).postMessage(msg);
}

function postProgress(phase: string, percent: number) {
  postMessage_({ type: "PROGRESS", phase, percent });
}

function postError(errorCode: string, message: string) {
  postMessage_({ type: "ERROR", errorCode, message });
}

function getDeclaredExt(filename: string): "cbr" | "cbz" | "unknown" {
  const ext = getExt(filename);
  if (ext === "cbr") return "cbr";
  if (ext === "cbz") return "cbz";
  return "unknown";
}

/** Read the first N bytes of a file/buffer for magic byte detection. */
async function readMagicBytes(buffer: ArrayBuffer, n = 16): Promise<Uint8Array> {
  return new Uint8Array(buffer.slice(0, n));
}

// ─── ZIP / CBZ Parsing ───────────────────────────────────────────────────────

async function inspectZip(buffer: ArrayBuffer): Promise<{
  entries: ComicEntry[];
  encrypted: boolean;
  expandedSize: number;
  comicInfoXml: string | null;
}> {
  const zip = await JSZip.loadAsync(buffer);
  const result: ComicEntry[] = [];
  let totalExpanded = 0;
  let foundComicInfoXml: string | null = null;
  const entryPromises: Promise<void>[] = [];

  zip.forEach((relativePath, raw) => {
    const path = relativePath || "";
    const isDir = raw.dir || false;
    const packed = (raw as any)._data?.compressedSize ?? 0;
    const unpacked = (raw as any)._data?.uncompressedSize ?? 0;

    if (!isDir) {
      totalExpanded += unpacked;
    }

    const { classification, ext } = classifyEntry(path, isDir, false);

    // Extract ComicInfo.xml content if present
    if (classification === "metadata" && !foundComicInfoXml) {
      entryPromises.push(
        raw.async("string").then((xmlText) => {
          if (!hasDangerousXmlConstructs(xmlText)) {
            foundComicInfoXml = xmlText;
          }
        }).catch(() => {})
      );
    }

    result.push({
      path: normalisePath(path),
      originalPath: path,
      ext,
      packedSize: packed,
      unpackedSize: unpacked,
      classification,
      encrypted: false,
      isDirectory: isDir,
      isSpecial: false,
      unsafePath: isUnsafePath(path),
    });
  });

  await Promise.all(entryPromises);

  return {
    entries: result,
    encrypted: false,
    expandedSize: totalExpanded,
    comicInfoXml: foundComicInfoXml,
  };
}

async function extractZipPage(
  buffer: ArrayBuffer,
  entryPath: string,
): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  const zip = await JSZip.loadAsync(buffer);
  let targetEntry: JSZip.JSZipObject | null = null;

  zip.forEach((relativePath, zipEntry) => {
    if (normalisePath(relativePath) === entryPath && !zipEntry.dir) {
      targetEntry = zipEntry;
    }
  });

  if (!targetEntry) return null;

  const bytes = await (targetEntry as JSZip.JSZipObject).async("uint8array");
  const sig = validateImageSignature(bytes);
  if (!sig) return null;

  return { bytes, mimeType: sig.mimeType };
}

// ─── RAR / CBR Parsing ──────────────────────────────────────────────────────

/**
 * Dynamically import node-unrar-js and load the WASM binary.
 * The WASM is fetched from /wasm/unrar.wasm (same-origin, not CDN).
 * This only runs when a CBR file is opened.
 */
async function getRarLib(): Promise<any> {
  const mod = await import("node-unrar-js");
  return mod;
}

async function loadUnrarWasm(): Promise<ArrayBuffer> {
  const wasmUrl = self.location.origin + "/wasm/unrar.wasm";
  const response = await fetch(wasmUrl);
  if (!response.ok) {
    throw new Error("Failed to load RAR WebAssembly module.");
  }
  return response.arrayBuffer();
}

async function inspectRar(buffer: ArrayBuffer): Promise<{
  entries: ComicEntry[];
  encrypted: boolean;
  solid: boolean;
  multiVolume: boolean;
  expandedSize: number;
  comicInfoXml: string | null;
}> {
  const rar = await getRarLib();
  const wasmBinary = await loadUnrarWasm();

  const extractor = rar.createExtractorFromData({
    wasmBinary,
    data: buffer,
    password: password || undefined,
  });

  const arcList = extractor.getFileList();
  const result: ComicEntry[] = [];
  let totalExpanded = 0;
  let foundComicInfoXml: string | null = null;
  let anyEncrypted = false;
  let solid = false;
  let multiVolume = false;

  // Archive header flags
  const arcHeader = arcList.arcHeader;
  if (arcHeader?.flags) {
    solid = !!arcHeader.flags.solid;
    multiVolume = !!arcHeader.flags.volume;
  }

  for (const fileHeader of arcList.fileHeaders) {
    const path = fileHeader.name || "";
    const isDir = fileHeader.flags?.directory ?? false;
    const packed = fileHeader.packSize ?? 0;
    const unpacked = fileHeader.unpSize ?? 0;
    const entryEncrypted = fileHeader.flags?.encrypted ?? false;

    if (entryEncrypted) anyEncrypted = true;

    if (!isDir) {
      totalExpanded += unpacked;
    }

    const { classification, ext } = classifyEntry(path, isDir, false);

    // Extract ComicInfo.xml
    if (classification === "metadata" && !foundComicInfoXml) {
      try {
        const extracted = extractor.extract({
          files: [path],
          password: password || undefined,
        });
        for (const file of extracted.files) {
          if (file.extraction) {
            const bytes = file.extraction as Uint8Array;
            const xmlText = new TextDecoder().decode(bytes);
            if (!hasDangerousXmlConstructs(xmlText)) {
              foundComicInfoXml = xmlText;
            }
          }
        }
      } catch {
        // ignore extraction errors for metadata
      }
    }

    result.push({
      path: normalisePath(path),
      originalPath: path,
      ext,
      packedSize: packed,
      unpackedSize: unpacked,
      classification,
      encrypted: entryEncrypted,
      isDirectory: isDir,
      isSpecial: false,
      unsafePath: isUnsafePath(path),
    });
  }

  return {
    entries: result,
    encrypted: anyEncrypted,
    solid,
    multiVolume,
    expandedSize: totalExpanded,
    comicInfoXml: foundComicInfoXml,
  };
}

async function extractRarPage(
  buffer: ArrayBuffer,
  entryPath: string,
): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  const rar = await getRarLib();
  const wasmBinary = await loadUnrarWasm();

  const extractor = rar.createExtractorFromData({
    wasmBinary,
    data: buffer,
    password: password || undefined,
  });

  try {
    // Find the original path (case-sensitive match needed for RAR)
    const arcList = extractor.getFileList();
    let originalName = entryPath;
    for (const fh of arcList.fileHeaders) {
      if (normalisePath(fh.name || "") === entryPath) {
        originalName = fh.name;
        break;
      }
    }

    const extracted = extractor.extract({
      files: [originalName],
      password: password || undefined,
    });

    for (const file of extracted.files) {
      if (file.extraction) {
        const bytes = file.extraction as Uint8Array;
        const sig = validateImageSignature(bytes);
        if (!sig) return null;
        return { bytes, mimeType: sig.mimeType };
      }
    }
    return null;
  } catch {
    return null;
  }
}

// ─── Archive Bomb Protection ─────────────────────────────────────────────────

function checkArchiveBomb(
  totalEntries: number,
  expanded: number,
  compressed: number,
  lim: ComicLimits,
): string | null {
  if (totalEntries > lim.maxArchiveEntries) {
    return "Too many entries in archive.";
  }
  if (expanded > lim.totalExpandedDataLimit) {
    return "Expanded archive size exceeds the safe limit.";
  }
  if (compressed > 0) {
    const ratio = expanded / compressed;
    if (ratio > lim.decompressionRatioThreshold) {
      return "Suspicious compression ratio detected.";
    }
  }
  return null;
}

// ─── INIT_ARCHIVE ────────────────────────────────────────────────────────────

async function initArchive(file: File, pwd?: string): Promise<void> {
  currentFile = file;
  password = pwd ?? null;
  declaredExt = getDeclaredExt(file.name);
  compressedSize = file.size;
  limits = getComicLimits();

  postProgress("reading", 5);

  // Check file size limits
  if (file.size > limits.hardArchiveInputLimit) {
    postError("COMIC_TOO_LARGE", "This comic archive exceeds the maximum supported file size.");
    return;
  }

  const buffer = await file.arrayBuffer();
  archiveBuffer = buffer;

  postProgress("detecting", 10);

  // Detect actual container from magic bytes
  const magicBytes = await readMagicBytes(buffer);
  container = detectContainer(magicBytes);

  if (container === "unknown") {
    postError("COMIC_UNSUPPORTED_ARCHIVE", "This file is not a recognised ZIP or RAR archive.");
    return;
  }

  // Check extension mismatch
  const extensionMismatch =
    (declaredExt === "cbr" && container === "zip") ||
    (declaredExt === "cbz" && container === "rar");

  postProgress("inspecting", 20);

  let zipResult: Awaited<ReturnType<typeof inspectZip>> | null = null;
  let rarResult: Awaited<ReturnType<typeof inspectRar>> | null = null;
  const warnings: string[] = [];

  if (extensionMismatch) {
    warnings.push(
      container === "zip"
        ? "This file has a .cbr extension but is actually a ZIP archive. It will be processed as CBZ."
        : "This file has a .cbz extension but is actually a RAR archive. It will be processed as CBR.",
    );
  }

  try {
    if (container === "zip") {
      zipResult = await inspectZip(buffer);
    } else {
      rarResult = await inspectRar(buffer);
    }
  } catch (err: any) {
    // Check for password-related errors
    const errMsg = String(err?.message || err || "");
    if (errMsg.includes("password") || errMsg.includes("PASSWORD") || errMsg.includes("encrypted")) {
      isEncrypted = true;
      postMessage_({ type: "PASSWORD_REQUIRED" });
      return;
    }
    if (errMsg.includes("multi") || errMsg.includes("volume")) {
      postError(
        "COMIC_MULTI_VOLUME_UNSUPPORTED",
        "This CBR appears to be part of a multi-volume RAR archive. Multi-part CBR archives are not currently supported.",
      );
      return;
    }
    postError("COMIC_CORRUPT_ARCHIVE", "The archive appears to be corrupt or damaged.");
    return;
  }

  // Merge results
  let rawEntries: ComicEntry[];
  let expanded = 0;
  let comicInfoXml: string | null = null;

  if (zipResult) {
    rawEntries = zipResult.entries;
    isEncrypted = zipResult.encrypted;
    expanded = zipResult.expandedSize;
    comicInfoXml = zipResult.comicInfoXml;
    isSolid = false;
    isMultiVolume = false;
  } else if (rarResult) {
    rawEntries = rarResult.entries;
    isEncrypted = rarResult.encrypted;
    expanded = rarResult.expandedSize;
    comicInfoXml = rarResult.comicInfoXml;
    isSolid = rarResult.solid;
    isMultiVolume = rarResult.multiVolume;

    if (isMultiVolume) {
      postError(
        "COMIC_MULTI_VOLUME_UNSUPPORTED",
        "This CBR appears to be part of a multi-volume RAR archive. Multi-part CBR archives are not currently supported.",
      );
      return;
    }
  } else {
    postError("COMIC_CORRUPT_ARCHIVE", "Failed to inspect the archive.");
    return;
  }

  // Check for encrypted archive
  if (isEncrypted && !password) {
    postMessage_({ type: "PASSWORD_REQUIRED" });
    return;
  }

  // Archive bomb protection
  const bombWarning = checkArchiveBomb(rawEntries.length, expanded, compressedSize, limits);
  if (bombWarning) {
    postError("COMIC_EXPANDED_SIZE_LIMIT", bombWarning);
    return;
  }

  // Check max entries
  if (rawEntries.length > limits.maxArchiveEntries) {
    postError("COMIC_TOO_MANY_ENTRIES", "This archive contains too many entries.");
    return;
  }

  // Parse ComicInfo.xml
  if (comicInfoXml) {
    comicInfo = parseComicInfo(comicInfoXml);
    hasComicInfo = comicInfo !== null;
    if (!comicInfo) {
      warnings.push("ComicInfo.xml was found but could not be parsed safely.");
    }
  } else {
    hasComicInfo = false;
    comicInfo = null;
  }

  // Sort pages naturally
  entries = rawEntries;
  pages = rawEntries
    .filter((e) => e.classification === "page")
    .sort((a, b) => naturalSortPaths(a.path, b.path));

  // Check page count limits
  if (pages.length > limits.maxComicPages) {
    postError("COMIC_TOO_MANY_PAGES", "This archive contains too many comic pages.");
    return;
  }

  if (pages.length === 0) {
    postError("COMIC_NO_PAGES", "No supported comic page images were found in this archive.");
    return;
  }

  // Check expanded size
  if (expanded > limits.totalExpandedDataLimit) {
    postError("COMIC_EXPANDED_SIZE_LIMIT", "The expanded size of this archive exceeds the safe limit.");
    return;
  }

  // Count classifications
  const unsupportedCount = rawEntries.filter((e) => e.classification === "unsupported").length;
  const unsafeCount = rawEntries.filter((e) => e.classification === "blocked-path").length;
  const systemNoiseCount = rawEntries.filter((e) => e.classification === "system-noise").length;
  const nestedArchiveCount = rawEntries.filter((e) => e.classification === "nested-archive").length;

  if (unsupportedCount > 0) {
    warnings.push(`${unsupportedCount} unsupported file${unsupportedCount > 1 ? "s" : ""} were found and will not be displayed.`);
  }
  if (unsafeCount > 0) {
    warnings.push(`${unsafeCount} unsafe path${unsafeCount > 1 ? "s" : ""} were detected and will be excluded.`);
  }

  postProgress("finalizing", 90);

  const archiveInfo: ArchiveInfo = {
    container,
    declaredExtension: declaredExt,
    extensionMismatch,
    totalEntries: rawEntries.length,
    pageCount: pages.length,
    pages,
    entries: rawEntries,
    compressedSize,
    expandedSize: expanded,
    encrypted: isEncrypted,
    solid: isSolid,
    multiVolume: isMultiVolume,
    hasComicInfo,
    comicInfo,
    unsupportedCount,
    unsafeCount,
    systemNoiseCount,
    nestedArchiveCount,
    warnings,
  };

  postProgress("ready", 100);
  postMessage_({ type: "ARCHIVE_INFO", archiveInfo });
}

// ─── GET_PAGE ────────────────────────────────────────────────────────────────

async function getPage(reqId: number, pageIndex: number): Promise<void> {
  if (cancelledRequestIds.has(reqId)) return;
  if (!archiveBuffer || pageIndex < 0 || pageIndex >= pages.length) {
    postError("COMIC_WORKER_FAILED", "Invalid page request.");
    return;
  }

  const entry = pages[pageIndex];
  if (!entry) {
    postError("COMIC_WORKER_FAILED", "Page entry not found.");
    return;
  }

  // Check single entry size limit
  if (entry.unpackedSize > limits.maxSingleExpandedEntry) {
    postError("COMIC_TOO_LARGE", "This page image exceeds the maximum supported size.");
    return;
  }

  try {
    let result: { bytes: Uint8Array; mimeType: string } | null = null;

    if (container === "zip") {
      result = await extractZipPage(archiveBuffer, entry.path);
    } else {
      result = await extractRarPage(archiveBuffer, entry.path);
    }

    if (cancelledRequestIds.has(reqId)) return;

    if (!result) {
      postError("COMIC_UNSUPPORTED_PAGE", "This page could not be extracted or has an invalid image signature.");
      return;
    }

    const blob = new Blob([result.bytes as BlobPart], { type: result.mimeType });
    const url = URL.createObjectURL(blob);

    const pageData: PageData = {
      requestId: reqId,
      pageIndex,
      url,
      mimeType: result.mimeType,
      size: result.bytes.length,
    };

    postMessage_({ type: "PAGE_DATA", pageData });
  } catch {
    if (cancelledRequestIds.has(reqId)) return;
    postError("COMIC_WORKER_FAILED", "Failed to extract page from archive.");
  }
}

// ─── GET_THUMBNAIL ────────────────────────────────────────────────────────────

async function getThumbnail(
  reqId: number,
  pageIndex: number,
  targetWidth = 160,
): Promise<void> {
  if (cancelledRequestIds.has(reqId)) return;
  if (!archiveBuffer || pageIndex < 0 || pageIndex >= pages.length) {
    return;
  }

  const entry = pages[pageIndex];
  if (!entry) return;

  try {
    let result: { bytes: Uint8Array; mimeType: string } | null = null;

    if (container === "zip") {
      result = await extractZipPage(archiveBuffer, entry.path);
    } else {
      result = await extractRarPage(archiveBuffer, entry.path);
    }

    if (cancelledRequestIds.has(reqId)) return;
    if (!result) return;

    // Try to generate a reduced thumbnail using createImageBitmap + OffscreenCanvas
    let thumbUrl: string;
    let thumbWidth = 0;
    let thumbHeight = 0;

    try {
      const blob = new Blob([result.bytes as BlobPart], { type: result.mimeType });
      const bitmap = await createImageBitmap(blob);
      const ratio = bitmap.height / bitmap.width;
      thumbWidth = Math.min(targetWidth, bitmap.width);
      thumbHeight = Math.round(thumbWidth * ratio);

      if (typeof OffscreenCanvas !== "undefined") {
        const canvas = new OffscreenCanvas(thumbWidth, thumbHeight);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(bitmap, 0, 0, thumbWidth, thumbHeight);
          const thumbBlob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.7 });
          thumbUrl = URL.createObjectURL(thumbBlob);
        } else {
          thumbUrl = URL.createObjectURL(blob);
          thumbWidth = bitmap.width;
          thumbHeight = bitmap.height;
        }
      } else {
        // Fallback: use full image as thumbnail
        thumbUrl = URL.createObjectURL(blob);
        thumbWidth = bitmap.width;
        thumbHeight = bitmap.height;
      }
      bitmap.close?.();
    } catch {
      // Fallback: use full image
      const blob = new Blob([result.bytes as BlobPart], { type: result.mimeType });
      thumbUrl = URL.createObjectURL(blob);
    }

    if (cancelledRequestIds.has(reqId)) {
      URL.revokeObjectURL(thumbUrl);
      return;
    }

    const thumbnailData: ThumbnailData = {
      requestId: reqId,
      pageIndex,
      url: thumbUrl,
      width: thumbWidth,
      height: thumbHeight,
    };

    postMessage_({ type: "THUMBNAIL_DATA", thumbnailData });
  } catch {
    // Silently fail — thumbnails are non-critical
  }
}

// ─── SANITIZE_ARCHIVE ─────────────────────────────────────────────────────────

async function sanitizeArchive(
  preserveMetadata: boolean,
  outputFilename: string,
): Promise<void> {
  if (!archiveBuffer) {
    postError("COMIC_WORKER_FAILED", "No archive loaded.");
    return;
  }

  try {
    postSanitizeProgress("inspecting", 10);

    // Collect safe page entries (already sorted)
    const safePages = pages.filter((e) => e.classification === "page");

    postSanitizeProgress("validating", 30);

    // Extract and validate each page image
    const validatedPages: { bytes: Uint8Array; ext: string; mimeType: string }[] = [];
    let removedUnsupported = 0;
    let removedSystemNoise = 0;
    let removedInvalid = 0;
    let removedNestedArchives = 0;

    // Count removed entries from the full entry list
    for (const entry of entries) {
      switch (entry.classification) {
        case "unsupported":
          removedUnsupported++;
          break;
        case "system-noise":
          removedSystemNoise++;
          break;
        case "blocked-path":
        case "symlink":
        case "directory":
        case "unknown":
          removedInvalid++;
          break;
        case "nested-archive":
          removedNestedArchives++;
          break;
      }
    }

    for (let i = 0; i < safePages.length; i++) {
      if (i % 10 === 0) {
        postSanitizeProgress("validating", 30 + Math.round((i / safePages.length) * 30));
      }

      const entry = safePages[i];
      let result: { bytes: Uint8Array; mimeType: string } | null = null;

      if (container === "zip") {
        result = await extractZipPage(archiveBuffer, entry.path);
      } else {
        result = await extractRarPage(archiveBuffer, entry.path);
      }

      if (!result) {
        removedUnsupported++;
        continue;
      }

      // Validate image signature
      const sig = validateImageSignature(result.bytes);
      if (!sig) {
        removedUnsupported++;
        continue;
      }

      // Use the validated extension from the signature, not the filename
      validatedPages.push({
        bytes: result.bytes,
        ext: sig.ext,
        mimeType: sig.mimeType,
      });
    }

    postSanitizeProgress("building", 60);

    // Build sanitized CBZ using JSZip
    const newZip = new JSZip();
    const total = validatedPages.length;

    for (let i = 0; i < validatedPages.length; i++) {
      if (i % 10 === 0) {
        postSanitizeProgress("building", 60 + Math.round((i / total) * 25));
      }
      const page = validatedPages[i];
      const filename = paddedFilename(i, total, page.ext);
      newZip.file(filename, page.bytes, { binary: true });
    }

    // Add reconstructed ComicInfo.xml if preserving metadata
    if (preserveMetadata && comicInfo) {
      const xmlContent = reconstructComicInfo(comicInfo);
      newZip.file("ComicInfo.xml", xmlContent);
    }

    const cbzBlob = await newZip.generateAsync({
      type: "blob",
      mimeType: "application/zip",
      compression: "STORE",
    });
    const url = URL.createObjectURL(cbzBlob);

    postSanitizeProgress("preparing-download", 100);

    const summary: SanitizeSummary = {
      keptPages: validatedPages.length,
      removedUnsupported,
      removedSystemNoise,
      removedInvalid,
      removedNestedArchives,
      preserveMetadata,
      metadataFound: hasComicInfo,
      outputFilename,
    };

    const result: SanitizeResult = {
      url,
      size: cbzBlob.size,
      summary,
    };

    postMessage_({ type: "SANITIZE_COMPLETE", result });
  } catch {
    postError("COMIC_SANITIZE_FAILED", "Failed to create a sanitized archive.");
  }
}

function postSanitizeProgress(stage: SanitizeProgress["stage"], percent: number) {
  postMessage_({ type: "SANITIZE_PROGRESS", progress: { stage, percent } });
}

// ─── RESET ────────────────────────────────────────────────────────────────────

async function reset(): Promise<void> {
  archiveBuffer = null;
  container = "unknown";
  declaredExt = "unknown";
  entries = [];
  pages = [];
  comicInfo = null;
  hasComicInfo = false;
  password = null;
  isEncrypted = false;
  isSolid = false;
  isMultiVolume = false;
  compressedSize = 0;
  currentFile = null;
  cancelledRequestIds.clear();
}

// ─── Message Handler ─────────────────────────────────────────────────────────

addEventListener("message", async (e: MessageEvent) => {
  const msg = e.data as ComicWorkerRequest;

  try {
    switch (msg.type) {
      case "INIT_ARCHIVE":
        await reset();
        await initArchive(msg.file, msg.password);
        break;

      case "GET_PAGE":
        await getPage(msg.requestId, msg.pageIndex);
        break;

      case "GET_THUMBNAIL":
        await getThumbnail(msg.requestId, msg.pageIndex, msg.targetWidth);
        break;

      case "SANITIZE_ARCHIVE":
        await sanitizeArchive(msg.preserveMetadata, msg.outputFilename);
        break;

      case "PROVIDE_PASSWORD":
        password = msg.password;
        if (currentFile) {
          await initArchive(currentFile, msg.password);
        }
        break;

      case "CANCEL":
        if (msg.requestId !== undefined) {
          cancelledRequestIds.add(msg.requestId);
        } else {
          cancelledRequestIds.clear();
        }
        break;

      case "RESET":
        await reset();
        break;
    }
  } catch {
    postError("COMIC_WORKER_FAILED", "An unexpected error occurred in the comic archive worker.");
  }
});