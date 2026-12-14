/**
 * Utility functions for XPS/OXPS document handling.
 * Shared between the worker and main thread.
 */

import type { XpsFormat, PartClassification } from "@/types/xpsDocument";

/** XPS namespace URIs (verified against ECMA-388 and Microsoft XPS spec). */
export const XPS_NAMESPACES = {
  /** Legacy Microsoft XPS namespace. */
  legacyXps: "http://schemas.microsoft.com/xps/2005/06",
  /** OpenXPS namespace (ECMA-388). */
  openXps: "http://schemas.openxps.org/oxps/v1.0",
  /** Open Packaging Conventions. */
  opc: "http://schemas.openxmlformats.org/package/2006/06/content-types",
  /** Core properties namespace. */
  coreProperties: "http://schemas.openxmlformats.org/package/2006/metadata/core-properties",
  /** Dublin Core. */
  dublinCore: "http://purl.org/dc/elements/1.1/",
  /** DCMI terms. */
  dcmiTerms: "http://purl.org/dc/terms/",
  /** XSI. */
  xsi: "http://www.w3.org/2001/XMLSchema-instance",
  /** Relationships namespace. */
  relationships: "http://schemas.openxmlformats.org/package/2006/relationships",
} as const;

/** Content types for XPS/OXPS parts. */
export const XPS_CONTENT_TYPES = {
  fixedDocumentSequence: "application/vnd.ms-xps.documentsequence",
  fixedDocument: "application/vnd.ms-xps.document",
  fixedPage: "application/vnd.ms-xps.fixedpage",
  resourceDictionary: "application/vnd.ms-xps.resourcedictionary",
  printTicket: "application/vnd.ms-xps.printticket",
  coreProperties: "application/vnd.openxmlformats-package.core-properties+xml",
  thumbnail: "image/jpeg",
  signature: "application/vnd.ms-xps.digital-signature",
  /** OpenXPS variants. */
  openXpsFixedDocumentSequence: "application/oxps.documentsequence",
  openXpsFixedDocument: "application/oxps.document",
  openXpsFixedPage: "application/oxps.fixedpage",
  openXpsResourceDictionary: "application/oxps.resourcedictionary",
  openXpsPrintTicket: "application/oxps.printticket",
  openXpsSignature: "application/oxps.digital-signature",
} as const;

/** Known XPS relationship types. */
export const XPS_RELATIONSHIP_TYPES = {
  fixedRepresentation: "http://schemas.microsoft.com/xps/2005/06/fixedrepresentation",
  fixedDocumentSequence: "http://schemas.microsoft.com/xps/2005/06/fixeddocumentsequence",
  fixedDocument: "http://schemas.microsoft.com/xps/2005/06/fixeddocument",
  fixedPage: "http://schemas.microsoft.com/xps/2005/06/fixedpage",
  thumbnail: "http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail",
  coreProperties: "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties",
  printTicket: "http://schemas.microsoft.com/xps/2005/06/printticket",
  signature: "http://schemas.microsoft.com/xps/2005/06/signature",
  resourceDictionary: "http://schemas.microsoft.com/xps/2005/06/resourcedictionary",
  /** OpenXPS variants. */
  openXpsFixedRepresentation: "http://schemas.openxps.org/oxps/v1.0/fixedrepresentation",
  openXpsFixedDocumentSequence: "http://schemas.openxps.org/oxps/v1.0/fixeddocumentsequence",
  openXpsFixedDocument: "http://schemas.openxps.org/oxps/v1.0/fixeddocument",
  openXpsFixedPage: "http://schemas.openxps.org/oxps/v1.0/fixedpage",
  openXpsPrintTicket: "http://schemas.openxps.org/oxps/v1.0/printticket",
  openXpsSignature: "http://schemas.openxps.org/oxps/v1.0/signature",
  openXpsResourceDictionary: "http://schemas.openxps.org/oxps/v1.0/resourcedictionary",
} as const;

/** Image content types supported by the browser. */
export const SUPPORTED_IMAGE_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/bmp",
  "image/webp",
] as const;

/** Image content types that may need special handling. */
export const PARTIALLY_SUPPORTED_IMAGE_TYPES = [
  "image/tiff",
  "image/vnd.ms-photo", // JPEG XR / WDP
] as const;

/** File safety limits. */
export interface XpsLimits {
  fileWarning: number;
  hardInputLimit: number;
  expandedDataLimit: number;
  maxPackageEntries: number;
  maxPages: number;
  maxSinglePart: number;
  decompressionRatioThreshold: number;
}

export const DESKTOP_LIMITS: XpsLimits = {
  fileWarning: 75 * 1024 * 1024,
  hardInputLimit: 200 * 1024 * 1024,
  expandedDataLimit: 750 * 1024 * 1024,
  maxPackageEntries: 5000,
  maxPages: 2000,
  maxSinglePart: 100 * 1024 * 1024,
  decompressionRatioThreshold: 40,
};

export const MOBILE_LIMITS: XpsLimits = {
  fileWarning: 30 * 1024 * 1024,
  hardInputLimit: 80 * 1024 * 1024,
  expandedDataLimit: 250 * 1024 * 1024,
  maxPackageEntries: 2000,
  maxPages: 750,
  maxSinglePart: 50 * 1024 * 1024,
  decompressionRatioThreshold: 40,
};

export function isMobileEnvironment(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /android|iphone|ipad|ipod|mobile/i.test(ua);
}

export function getXpsLimits(): XpsLimits {
  return isMobileEnvironment() ? MOBILE_LIMITS : DESKTOP_LIMITS;
}

/** Detect ZIP signature from magic bytes. */
export function isZipSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07)
  );
}

/** Get the extension from a filename (without dot, lowercase). */
export function getExt(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot < 0 || dot === filename.length - 1) return "";
  return filename.slice(dot + 1).toLowerCase();
}

/** Get declared extension type. */
export function getDeclaredXpsExt(filename: string): "xps" | "oxps" | "unknown" {
  const ext = getExt(filename);
  if (ext === "xps") return "xps";
  if (ext === "oxps") return "oxps";
  return "unknown";
}

/** Normalise an OPC part name. OPC part names start with / and use forward slashes. */
export function normalisePartName(name: string): string {
  let p = name.replace(/\\/g, "/");
  // Remove null bytes and control chars
  p = p.replace(/[\x00-\x1f]/g, "");
  // Collapse multiple slashes
  p = p.replace(/\/+/g, "/");
  // Ensure leading slash for OPC
  if (!p.startsWith("/")) p = "/" + p;
  return p;
}

/** Check if a part name is unsafe (path traversal, drive letters, etc.). */
export function isUnsafePartName(name: string): boolean {
  if (name.includes("..")) return true;
  if (name.includes("\0")) return true;
  // Drive-letter paths
  if (/^[a-zA-Z]:/.test(name)) return true;
  // Check for traversal after normalisation
  const parts = name.split("/");
  for (const part of parts) {
    if (part === "..") return true;
  }
  // Null bytes
  if (name.includes("\0")) return true;
  return false;
}

/** Check if XML text contains dangerous constructs (DOCTYPE, ENTITY). */
export function hasDangerousXmlConstructs(xmlText: string): boolean {
  const upper = xmlText.toUpperCase();
  if (upper.includes("<!DOCTYPE")) return true;
  if (upper.includes("<!ENTITY")) return true;
  return false;
}

/** Detect XPS format from XML namespace. */
export function detectFormatFromXml(xmlText: string): XpsFormat {
  if (xmlText.includes(XPS_NAMESPACES.openXps)) return "oxps";
  if (xmlText.includes(XPS_NAMESPACES.legacyXps)) return "xps";
  return "unknown";
}

/** Classify a package part based on its name and content type. */
export function classifyPart(
  partName: string,
  contentType?: string,
  isDirectory?: boolean,
): PartClassification {
  if (isDirectory) return "directory";
  if (isUnsafePartName(partName)) return "unsafe-path";

  const lower = partName.toLowerCase();
  const basename = lower.split("/").pop() ?? "";

  // Check for [Content_Types].xml
  if (basename === "[content_types].xml") return "content-types";

  // Check for .rels
  if (basename.endsWith(".rels") && lower.includes("/_rels/")) return "relationship";

  // Check by content type
  if (contentType) {
    const ct = contentType.toLowerCase();
    if (ct.includes("fixedpage")) return "fixed-page";
    if (ct.includes("fixeddocumentsequence") || ct.includes("documentsequence")) return "fixed-document-sequence";
    if (ct.includes("fixeddocument") || ct.includes("document")) return "fixed-document";
    if (ct.includes("resourcedictionary")) return "resource-dictionary";
    if (ct.includes("printticket")) return "print-ticket";
    if (ct.includes("core-properties")) return "core-properties";
    if (ct.includes("signature")) return "signature";
    if (ct.startsWith("image/")) return "image-resource";
  }

  // Check by extension
  const ext = getExt(partName);
  if (ext === "fpage") return "fixed-page";
  if (ext === "fdoc") return "fixed-document";
  if (ext === "fds") return "fixed-document-sequence";
  if (ext === "fdseq") return "fixed-document-sequence";
  if (ext === "rd") return "resource-dictionary";
  if (ext === "pt") return "print-ticket";
  if (ext === "jpg" || ext === "jpeg" || ext === "png" || ext === "gif" || ext === "bmp" || ext === "webp" || ext === "tif" || ext === "tiff" || ext === "wdp" || ext === "hdp" || ext === "jxr") return "image-resource";
  if (ext === "ttf" || ext === "otf" || ext === "odttf") return "font-resource";
  if (ext === "thumbnail") return "thumbnail";
  if (ext === "ps") return "signature";
  if (ext === "xml" && basename === "core.properties") return "core-properties";

  // Nested archives
  if (["zip", "rar", "7z", "tar", "gz", "xps", "oxps"].includes(ext)) return "nested-archive";

  return "unknown-part";
}

/** Determine orientation from page dimensions. */
export function getOrientation(
  width: number,
  height: number,
): "portrait" | "landscape" | "square" {
  if (width === height) return "square";
  return width > height ? "landscape" : "portrait";
}

/** Convert XPS units to inches (96 units per inch). */
export function xpsUnitsToInches(units: number): number {
  return units / 96;
}

/** Format XPS dimensions for display. */
export function formatDimensions(width: number, height: number): string {
  const wIn = xpsUnitsToInches(width).toFixed(1);
  const hIn = xpsUnitsToInches(height).toFixed(1);
  return `${width} × ${height} XPS units (${wIn} × ${hIn} in)`;
}

/** Format bytes as human-readable string. */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** XML-escape text for safe SVG generation. */
export function xmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Resolve a relative URI against a base part name (OPC-style). */
export function resolvePartUri(basePart: string, relativeUri: string): string {
  // Remove the filename from the base part
  const baseDir = basePart.substring(0, basePart.lastIndexOf("/") + 1);
  const resolved = baseDir + relativeUri;

  // Handle ../
  const parts = resolved.split("/");
  const result: string[] = [];
  for (const part of parts) {
    if (part === "..") {
      result.pop();
    } else if (part !== ".") {
      result.push(part);
    }
  }
  return result.join("/");
}

/** Check if a URI is external (not a package-internal reference). */
export function isExternalUri(uri: string): boolean {
  if (uri.startsWith("http://") || uri.startsWith("https://")) return true;
  if (uri.startsWith("ftp://") || uri.startsWith("file://")) return true;
  if (uri.startsWith("//")) return true;
  return false;
}

/** Check if a hyperlink scheme is safe. */
export function isSafeHyperlinkScheme(uri: string): boolean {
  const lower = uri.toLowerCase();
  if (lower.startsWith("javascript:")) return false;
  if (lower.startsWith("data:")) return false;
  if (lower.startsWith("file:")) return false;
  if (lower.startsWith("vbscript:")) return false;
  return true;
}

/** Parse a comma-separated transform matrix string into an SVG transform. */
export function xpsMatrixToSvgTransform(matrix: string): string {
  // XPS MatrixTransform uses "m11,m12,m21,m22,dx,dy"
  const parts = matrix.split(",").map((p) => parseFloat(p.trim()));
  if (parts.length === 6 && parts.every((p) => !isNaN(p))) {
    return `matrix(${parts[0]} ${parts[1]} ${parts[2]} ${parts[3]} ${parts[4]} ${parts[5]})`;
  }
  return "";
}

/** Convert XPS color string (sRGB, optionally with alpha) to SVG fill. */
export function xpsColorToSvg(color: string): string {
  // XPS colors can be: #RRGGBB, #AARRGGBB, or scRGB values
  if (color.startsWith("#")) {
    if (color.length === 9) {
      // #AARRGGBB — extract RGB, ignore alpha for now
      return "#" + color.substring(3);
    }
    return color;
  }
  // Default to black
  return "#000000";
}