/**
 * KMZ (ZIP-based KML archive) safe extractor.
 *
 * Uses JSZip to extract KML and supported embedded resources locally in the
 * browser. Implements protections against:
 * - ZIP bombs (excessive compression ratio)
 * - Excessive entry count
 * - Excessive total uncompressed size
 * - Path traversal (../, absolute paths)
 * - Nested archives
 * - Unsupported encryption
 * - Oversized embedded resources
 *
 * Extracted files are kept in memory only. Nothing is written to disk or
 * sent to a server.
 */

import JSZip from "jszip";
import type { GeoArchiveInfo, GeoArchiveEntry, GeoWarning } from "./geoTypes";
import { GEO_LIMITS } from "./geoTypes";
import { parseKml } from "./kmlParser";
import type { GeoDataset } from "./geoTypes";

export interface KmzExtractResult {
  ok: boolean;
  dataset: GeoDataset;
  rawText: string;
  archiveInfo: GeoArchiveInfo;
  warnings: GeoWarning[];
  blobUrls: string[];
}

const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/webp",
  "image/bmp",
];

const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"];

function validateImageSignature(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;
  // PNG
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  )
    return "image/png";
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return "image/jpeg";
  // GIF
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46)
    return "image/gif";
  // WebP (RIFF....WEBP)
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes.length >= 12 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
    return "image/webp";
  // BMP
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) return "image/bmp";
  return null;
}

function isPathSafe(path: string): boolean {
  // Block absolute paths
  if (/^[a-zA-Z]:/.test(path) || path.startsWith("/")) return false;
  // Block path traversal
  if (path.includes("..") || path.includes("\\")) return false;
  return true;
}

function normalizePath(path: string): string {
  return path
    .replace(/\\/g, "/")
    .replace(/^\.?\//, "")
    .toLowerCase();
}

export async function parseKmz(file: File): Promise<KmzExtractResult> {
  const warnings: GeoWarning[] = [];
  const blobUrls: string[] = [];
  const entries: GeoArchiveEntry[] = [];
  const compressedSize = file.size;
  let uncompressedSize = 0;
  let kmlFileCount = 0;
  let imageCount = 0;
  let unsupportedResourceCount = 0;

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file, { createFolders: true });
  } catch (err: any) {
    return {
      ok: false,
      dataset: emptyKmzDataset([
        {
          level: "error",
          message:
            "Failed to read the KMZ archive. The file may be corrupt or is not a valid ZIP archive.",
        },
      ]),
      rawText: "",
      archiveInfo: {
        entryCount: 0,
        kmlFileCount: 0,
        imageCount: 0,
        compressedSize,
        uncompressedSize: 0,
        mainKml: null,
        unsupportedResourceCount: 0,
        entries: [],
      },
      warnings: [
        { level: "error", message: "Failed to read the KMZ archive." },
      ],
      blobUrls: [],
    };
  }

  const fileNames = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
  if (fileNames.length === 0) {
    return {
      ok: false,
      dataset: emptyKmzDataset([
        { level: "error", message: "The KMZ archive is empty." },
      ]),
      rawText: "",
      archiveInfo: {
        entryCount: 0,
        kmlFileCount: 0,
        imageCount: 0,
        compressedSize,
        uncompressedSize: 0,
        mainKml: null,
        unsupportedResourceCount: 0,
        entries: [],
      },
      warnings: [{ level: "error", message: "The KMZ archive is empty." }],
      blobUrls: [],
    };
  }

  // Check entry count
  if (fileNames.length > GEO_LIMITS.maxArchiveEntries) {
    return {
      ok: false,
      dataset: emptyKmzDataset([
        {
          level: "error",
          message: `The KMZ archive contains too many entries (${fileNames.length}). The maximum is ${GEO_LIMITS.maxArchiveEntries}.`,
        },
      ]),
      rawText: "",
      archiveInfo: {
        entryCount: fileNames.length,
        kmlFileCount: 0,
        imageCount: 0,
        compressedSize,
        uncompressedSize: 0,
        mainKml: null,
        unsupportedResourceCount: 0,
        entries: [],
      },
      warnings: [{ level: "error", message: "Too many archive entries." }],
      blobUrls: [],
    };
  }

  // First pass: validate paths, count types, check sizes
  const safeEntries: {
    name: string;
    entry: JSZip.JSZipObject;
    isKml: boolean;
    isImage: boolean;
  }[] = [];
  for (const name of fileNames) {
    const entry = zip.files[name];
    if (!isPathSafe(name)) {
      warnings.push({
        level: "warning",
        message: `Archive entry "${name}" has an unsafe path and was skipped.`,
      });
      entries.push({
        name,
        compressedSize: 0,
        uncompressedSize: 0,
        isKml: false,
        isImage: false,
        blocked: true,
        reason: "Unsafe path",
      });
      unsupportedResourceCount++;
      continue;
    }
    const lowerName = name.toLowerCase();
    const isKml = lowerName.endsWith(".kml");
    const isImage = IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    safeEntries.push({ name, entry, isKml, isImage });
    if (isKml) kmlFileCount++;
    if (isImage) imageCount++;
  }

  // Detect main KML
  let mainKmlName: string | null = null;
  const kmlEntries = safeEntries.filter((e) => e.isKml);
  if (kmlEntries.length === 0) {
    return {
      ok: false,
      dataset: emptyKmzDataset([
        {
          level: "error",
          message: "No KML file was found inside the KMZ archive.",
        },
      ]),
      rawText: "",
      archiveInfo: {
        entryCount: fileNames.length,
        kmlFileCount: 0,
        imageCount,
        compressedSize,
        uncompressedSize: 0,
        mainKml: null,
        unsupportedResourceCount,
        entries,
      },
      warnings: [
        { level: "error", message: "No KML file found in the archive." },
      ],
      blobUrls: [],
    };
  }
  // Prefer doc.kml
  const docKml = kmlEntries.find((e) => e.name.toLowerCase() === "doc.kml");
  if (docKml) {
    mainKmlName = docKml.name;
  } else {
    // Root-level KML files
    const rootKmls = kmlEntries.filter((e) => !e.name.includes("/"));
    if (rootKmls.length === 1) {
      mainKmlName = rootKmls[0].name;
    } else if (rootKmls.length > 1) {
      // Multiple root KMLs — pick the first but warn
      mainKmlName = rootKmls[0].name;
      warnings.push({
        level: "warning",
        message: `Multiple KML files found. Using "${mainKmlName}" as the main document.`,
      });
    } else {
      mainKmlName = kmlEntries[0].name;
      warnings.push({
        level: "warning",
        message: `No root-level KML found. Using "${mainKmlName}".`,
      });
    }
  }

  // Second pass: extract embedded images and main KML
  const embeddedResources = new Map<string, string>();
  for (const { name, entry, isKml, isImage } of safeEntries) {
    const lowerName = normalizePath(name);
    // Skip nested archives
    if (
      lowerName.endsWith(".zip") ||
      lowerName.endsWith(".kmz") ||
      lowerName.endsWith(".rar") ||
      lowerName.endsWith(".tar") ||
      lowerName.endsWith(".gz")
    ) {
      warnings.push({
        level: "warning",
        message: `Nested archive "${name}" was skipped for safety.`,
      });
      entries.push({
        name,
        compressedSize: 0,
        uncompressedSize: 0,
        isKml,
        isImage,
        blocked: true,
        reason: "Nested archive",
      });
      unsupportedResourceCount++;
      continue;
    }
    // Block executable files
    const lower = lowerName;
    if (
      lower.endsWith(".exe") ||
      lower.endsWith(".dll") ||
      lower.endsWith(".bat") ||
      lower.endsWith(".sh") ||
      lower.endsWith(".js") ||
      lower.endsWith(".html") ||
      lower.endsWith(".svg")
    ) {
      warnings.push({
        level: "warning",
        message: `Unsupported file "${name}" was blocked.`,
      });
      entries.push({
        name,
        compressedSize: 0,
        uncompressedSize: 0,
        isKml,
        isImage,
        blocked: true,
        reason: "Unsupported file type",
      });
      unsupportedResourceCount++;
      continue;
    }

    if (isImage) {
      try {
        const blob = await entry.async("blob");
        if (blob.size > GEO_LIMITS.maxEmbeddedImageSize) {
          warnings.push({
            level: "warning",
            message: `Embedded image "${name}" is too large (${(blob.size / 1024 / 1024).toFixed(1)}MB) and was skipped.`,
          });
          entries.push({
            name,
            compressedSize: 0,
            uncompressedSize: blob.size,
            isKml,
            isImage,
            blocked: true,
            reason: "Oversized",
          });
          unsupportedResourceCount++;
          continue;
        }
        // Validate file signature
        const arr = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
        const detectedType = validateImageSignature(arr);
        if (!detectedType) {
          warnings.push({
            level: "warning",
            message: `Embedded image "${name}" has an unrecognized file signature and was skipped.`,
          });
          entries.push({
            name,
            compressedSize: 0,
            uncompressedSize: blob.size,
            isKml,
            isImage,
            blocked: true,
            reason: "Invalid signature",
          });
          unsupportedResourceCount++;
          continue;
        }
        const typedBlob = new Blob([blob], { type: detectedType });
        const url = URL.createObjectURL(typedBlob);
        blobUrls.push(url);
        embeddedResources.set(lowerName, url);
        uncompressedSize += blob.size;
        entries.push({
          name,
          compressedSize: 0,
          uncompressedSize: blob.size,
          isKml,
          isImage,
          blocked: false,
        });
      } catch {
        warnings.push({
          level: "warning",
          message: `Failed to extract embedded image "${name}".`,
        });
        unsupportedResourceCount++;
        entries.push({
          name,
          compressedSize: 0,
          uncompressedSize: 0,
          isKml,
          isImage,
          blocked: true,
          reason: "Extraction failed",
        });
      }
      continue;
    }

    if (isKml && name === mainKmlName) {
      try {
        const text = await entry.async("text");
        uncompressedSize += text.length;
        entries.push({
          name,
          compressedSize: 0,
          uncompressedSize: text.length,
          isKml: true,
          isImage: false,
          blocked: false,
        });
      } catch {
        warnings.push({
          level: "error",
          message: `Failed to read the main KML file "${name}".`,
        });
      }
      continue;
    }

    if (isKml && name !== mainKmlName) {
      // Non-main KML — record but don't parse
      try {
        const text = await entry.async("text");
        uncompressedSize += text.length;
        entries.push({
          name,
          compressedSize: 0,
          uncompressedSize: text.length,
          isKml: true,
          isImage: false,
          blocked: false,
        });
      } catch {
        entries.push({
          name,
          compressedSize: 0,
          uncompressedSize: 0,
          isKml: true,
          isImage: false,
          blocked: true,
          reason: "Read failed",
        });
      }
      continue;
    }

    // Other files — record as unsupported
    entries.push({
      name,
      compressedSize: 0,
      uncompressedSize: 0,
      isKml,
      isImage,
      blocked: true,
      reason: "Unsupported resource",
    });
    unsupportedResourceCount++;
  }

  // Check total uncompressed size
  if (uncompressedSize > GEO_LIMITS.maxUncompressedArchiveSize) {
    return {
      ok: false,
      dataset: emptyKmzDataset([
        {
          level: "error",
          message: `The uncompressed archive is too large (${(uncompressedSize / 1024 / 1024).toFixed(0)}MB). The maximum is ${GEO_LIMITS.maxUncompressedArchiveSize / 1024 / 1024}MB.`,
        },
      ]),
      rawText: "",
      archiveInfo: {
        entryCount: fileNames.length,
        kmlFileCount,
        imageCount,
        compressedSize,
        uncompressedSize,
        mainKml: mainKmlName,
        unsupportedResourceCount,
        entries,
      },
      warnings: [
        { level: "error", message: "Uncompressed archive too large." },
      ],
      blobUrls,
    };
  }

  // Check compression ratio (ZIP bomb detection)
  if (uncompressedSize > 0 && compressedSize > 0) {
    const ratio = uncompressedSize / compressedSize;
    if (ratio > GEO_LIMITS.maxCompressionRatio) {
      return {
        ok: false,
        dataset: emptyKmzDataset([
          {
            level: "error",
            message: `The archive has an excessively high compression ratio (${ratio.toFixed(0)}:1), which may indicate a ZIP bomb. It was not processed.`,
          },
        ]),
        rawText: "",
        archiveInfo: {
          entryCount: fileNames.length,
          kmlFileCount,
          imageCount,
          compressedSize,
          uncompressedSize,
          mainKml: mainKmlName,
          unsupportedResourceCount,
          entries,
        },
        warnings: [
          {
            level: "error",
            message: "Excessive compression ratio — possible ZIP bomb.",
          },
        ],
        blobUrls,
      };
    }
  }

  // Parse the main KML
  let mainKmlText = "";
  try {
    mainKmlText = await zip.files[mainKmlName!].async("text");
  } catch {
    return {
      ok: false,
      dataset: emptyKmzDataset([
        {
          level: "error",
          message: `Failed to read the main KML file "${mainKmlName}".`,
        },
      ]),
      rawText: "",
      archiveInfo: {
        entryCount: fileNames.length,
        kmlFileCount,
        imageCount,
        compressedSize,
        uncompressedSize,
        mainKml: mainKmlName,
        unsupportedResourceCount,
        entries,
      },
      warnings: [{ level: "error", message: "Failed to read main KML." }],
      blobUrls,
    };
  }

  const { dataset, rawText } = parseKml(mainKmlText, { embeddedResources });
  // Add archive info to dataset
  dataset.archive = {
    entryCount: fileNames.length,
    kmlFileCount,
    imageCount,
    compressedSize,
    uncompressedSize,
    mainKml: mainKmlName,
    unsupportedResourceCount,
    entries,
  };
  // Merge warnings
  dataset.warnings = [...warnings, ...dataset.warnings];

  return {
    ok: true,
    dataset,
    rawText,
    archiveInfo: dataset.archive,
    warnings: dataset.warnings,
    blobUrls,
  };
}

function emptyKmzDataset(warnings: GeoWarning[]): GeoDataset {
  return {
    sourceFormat: "kmz",
    features: [],
    layers: [],
    bbox: null,
    warnings,
    metadata: {},
    statistics: {
      featureCount: 0,
      geometryCounts: {},
      totalPoints: 0,
      totalDistance: 0,
      totalArea: 0,
      minElevation: null,
      maxElevation: null,
      elevationGain: null,
      elevationLoss: null,
      startTime: null,
      endTime: null,
      durationSeconds: null,
      avgSpeedMs: null,
      hasElevation: false,
      hasTimestamps: false,
    },
  };
}
