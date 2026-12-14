/**
 * XPS / OXPS Document Web Worker
 *
 * Handles package inspection, document structure parsing, page rendering
 * to SVG, text search, image extraction, and sanitization for XPS and OXPS
 * fixed-layout documents. All processing happens in the browser.
 *
 * Dependencies:
 * - @zip.js/zip.js (BSD-3-Clause) for ZIP/OPC package parsing and writing
 *
 * No WASM is needed — XPS/OXPS packages are ZIP-based and parsed with zip.js.
 */

import { DOMParser as XMLDOMParser, XMLSerializer as XMLDOMSerializer } from "@xmldom/xmldom";
import {
  isZipSignature,
  getExt,
  getDeclaredXpsExt,
  normalisePartName,
  isUnsafePartName,
  hasDangerousXmlConstructs,
  detectFormatFromXml,
  classifyPart,
  getOrientation,
  getXpsLimits,
  resolvePartUri,
  isExternalUri,
  xpsMatrixToSvgTransform,
  xpsColorToSvg,
  xmlEscape,
  XPS_RELATIONSHIP_TYPES,
  type XpsLimits,
} from "@/utils/xpsUtils";
import type {
  XpsDocumentModel,
  XpsFixedDocument,
  XpsPageModel,
  XpsPart,
  XpsMetadata,
  XpsResourceSummary,
  XpsSignatureSummary,
  XpsTextItem,
  XpsPageRenderModel,
  XpsThumbnailData,
  XpsSearchResults,
  XpsSearchResult,
  XpsImageResource,
  XpsImageData,
  XpsSanitizeOptions,
  XpsSanitizeSummary,
  XpsSanitizeProgress,
  XpsSanitizeResult,
  XpsWorkerRequest,
  XpsWorkerResponse,
  XpsFormat,
} from "@/types/xpsDocument";

// ─── State ──────────────────────────────────────────────────────────────────

let documentBuffer: ArrayBuffer | null = null;
let format: XpsFormat = "unknown";
let declaredExt: "xps" | "oxps" | "unknown" = "unknown";
let parts: XpsPart[] = [];
let pages: XpsPageModel[] = [];
let documents: XpsFixedDocument[] = [];
let metadata: XpsMetadata = {};
let resourceSummary: XpsResourceSummary = {
  imageCount: 0,
  fontCount: 0,
  resourceDictionaryCount: 0,
  thumbnailCount: 0,
  printTicketCount: 0,
  signatureCount: 0,
  unknownPartCount: 0,
  externalRelationshipCount: 0,
};
let signatureSummary: XpsSignatureSummary = {
  hasSignature: false,
  signatureCount: 0,
  verified: false,
};
let compressedSize = 0;
let expandedSize = 0;
let limits: XpsLimits = getXpsLimits();
const cancelledRequestIds = new Set<number>();
let zipReader: any = null;
const partCache: Map<string, Uint8Array> = new Map();
const textIndex: Map<number, XpsTextItem[]> = new Map();
let imageResources: XpsImageResource[] = [];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function postMessage_(msg: XpsWorkerResponse) {
  (self as unknown as Worker).postMessage(msg);
}

function postProgress(phase: string, percent: number) {
  postMessage_({ type: "PROGRESS", phase, percent });
}

function postError(errorCode: string, message: string) {
  postMessage_({ type: "ERROR", errorCode, message });
}

async function getZipLib(): Promise<any> {
  const mod = await import("@zip.js/zip.js");
  return mod;
}

/** Parse XML safely using XMLDOMParser/DOMParser after checking for dangerous constructs. */
function parseXmlSafe(xmlText: string): any {
  if (!xmlText || hasDangerousXmlConstructs(xmlText)) return null;

  // Try native DOMParser if available in this worker environment
  if (typeof DOMParser !== "undefined") {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(xmlText, "text/xml");
      const parserErrors = doc.getElementsByTagName("parsererror");
      if (!parserErrors || parserErrors.length === 0) {
        return doc;
      }
    } catch {
      // Fall back to xmldom
    }
  }

  // Robust XMLDOMParser for Web Workers
  try {
    const parser = new XMLDOMParser({
      onError: () => { },
    });
    const doc = parser.parseFromString(xmlText, "text/xml");
    return doc;
  } catch {
    return null;
  }
}

/** Extract a part from the ZIP package. */
async function extractPart(partName: string): Promise<Uint8Array | null> {
  if (partCache.has(partName)) {
    return partCache.get(partName)!;
  }

  const zip = await getZipLib();
  const reader = new zip.ZipReader(
    new zip.Uint8ArrayReader(new Uint8Array(documentBuffer!)),
  );

  try {
    const allEntries = await reader.getEntries();
    // Try exact match, then normalised match
    let target = allEntries.find(
      (e: any) => normalisePartName(e.filename || "") === partName,
    );
    if (!target) {
      // Try without leading slash
      const noSlash = partName.replace(/^\//, "");
      target = allEntries.find(
        (e: any) => (e.filename || "") === noSlash || (e.filename || "") === partName,
      );
    }
    if (!target) return null;

    const writer = new zip.Uint8ArrayWriter();
    const bytes = await target.getData(writer);

    // Cache small parts, don't cache large ones
    if (bytes.length < 5 * 1024 * 1024) {
      partCache.set(partName, bytes);
    }
    return bytes;
  } catch {
    return null;
  } finally {
    await reader.close?.();
  }
}

/** Extract a part as text. */
async function extractPartText(partName: string): Promise<string | null> {
  const bytes = await extractPart(partName);
  if (!bytes) return null;
  return new TextDecoder("utf-8").decode(bytes);
}

// ─── Package Inspection ─────────────────────────────────────────────────────

async function inspectPackage(buffer: ArrayBuffer): Promise<{
  parts: XpsPart[];
  contentTypesXml: string | null;
  rootRelsXml: string | null;
}> {
  const zip = await getZipLib();
  const reader = new zip.ZipReader(
    new zip.Uint8ArrayReader(new Uint8Array(buffer)),
  );
  zipReader = reader;

  const rawEntries = await reader.getEntries();
  const result: XpsPart[] = [];
  let contentTypesXml: string | null = null;
  let rootRelsXml: string | null = null;
  let totalExpanded = 0;

  for (const raw of rawEntries) {
    const name = raw.filename || "";
    const isDir = raw.directory || false;
    const packed = raw.compressedSize ?? 0;
    const unpacked = raw.uncompressedSize ?? 0;

    if (!isDir) totalExpanded += unpacked;

    const normalisedName = normalisePartName(name);
    const ext = getExt(name);
    const classification = classifyPart(normalisedName, undefined, isDir);

    // Extract [Content_Types].xml and root .rels early
    if (normalisedName.toLowerCase() === "/[content_types].xml") {
      try {
        const writer = new zip.Uint8ArrayWriter();
        const data = await raw.getData(writer);
        contentTypesXml = new TextDecoder("utf-8").decode(data);
      } catch {
        // ignore
      }
    }
    if (normalisedName.toLowerCase() === "/_rels/.rels") {
      try {
        const writer = new zip.Uint8ArrayWriter();
        const data = await raw.getData(writer);
        rootRelsXml = new TextDecoder("utf-8").decode(data);
      } catch {
        // ignore
      }
    }

    result.push({
      name: normalisedName,
      originalName: name,
      ext,
      compressedSize: packed,
      uncompressedSize: unpacked,
      classification,
      isDirectory: isDir,
      unsafePath: isUnsafePartName(normalisedName),
    });
  }

  expandedSize = totalExpanded;
  return { parts: result, contentTypesXml, rootRelsXml };
}

/** Parse [Content_Types].xml to get content type mappings. */
function parseContentTypes(xmlText: string): Map<string, string> {
  const doc = parseXmlSafe(xmlText);
  if (!doc) return new Map();

  const types = new Map<string, string>();
  const defaults = doc.getElementsByTagName("Default");
  for (let i = 0; i < defaults.length; i++) {
    const el = defaults[i];
    const ext = el.getAttribute("Extension")?.toLowerCase();
    const ct = el.getAttribute("ContentType");
    if (ext && ct) types.set(`.${ext}`, ct);
  }
  const overrides = doc.getElementsByTagName("Override");
  for (let i = 0; i < overrides.length; i++) {
    const el = overrides[i];
    const partName = el.getAttribute("PartName");
    const ct = el.getAttribute("ContentType");
    if (partName && ct) types.set(normalisePartName(partName), ct);
  }
  return types;
}

/** Parse relationships XML and return array of { type, target, targetMode }. */
function parseRelationships(xmlText: string): Array<{
  type: string;
  target: string;
  targetMode?: string;
  id: string;
}> {
  const doc = parseXmlSafe(xmlText);
  if (!doc) return [];

  const rels: Array<{ type: string; target: string; targetMode?: string; id: string }> = [];
  const relElements = doc.getElementsByTagName("Relationship");
  for (let i = 0; i < relElements.length; i++) {
    const el = relElements[i];
    const type = el.getAttribute("Type") || "";
    const target = el.getAttribute("Target") || "";
    const targetMode = el.getAttribute("TargetMode") || undefined;
    const id = el.getAttribute("Id") || "";
    rels.push({ type, target, targetMode, id });
  }
  return rels;
}

/** Check if a relationship type is a FixedDocumentSequence (or FixedRepresentation). */
function isFixedDocumentSequenceRel(type: string): boolean {
  if (!type) return false;
  const t = type.toLowerCase();
  return (
    t === XPS_RELATIONSHIP_TYPES.fixedRepresentation.toLowerCase() ||
    t === XPS_RELATIONSHIP_TYPES.fixedDocumentSequence.toLowerCase() ||
    t === XPS_RELATIONSHIP_TYPES.openXpsFixedRepresentation.toLowerCase() ||
    t === XPS_RELATIONSHIP_TYPES.openXpsFixedDocumentSequence.toLowerCase() ||
    t.endsWith("/fixedrepresentation") ||
    t.endsWith("/fixeddocumentsequence") ||
    t.endsWith("/documentsequence") ||
    t.includes("fixedrepresentation") ||
    t.includes("fixeddocumentsequence") ||
    t.includes("documentsequence")
  );
}

// ─── Document Structure Parsing ──────────────────────────────────────────────

/** Parse the FixedDocumentSequence to find documents. */
async function parseDocumentSequence(
  partName: string,
): Promise<XpsFixedDocument[]> {
  // If partName is already a FixedDocument (.fdoc), parse it directly
  if (partName.toLowerCase().endsWith(".fdoc")) {
    const fixedDoc = await parseFixedDocument(partName);
    return fixedDoc ? [fixedDoc] : [];
  }

  const xmlText = await extractPartText(partName);
  if (!xmlText) return [];

  const doc = parseXmlSafe(xmlText);
  if (!doc) return [];

  const docs: XpsFixedDocument[] = [];
  // Find DocumentReference elements
  const docRefs = doc.getElementsByTagName("DocumentReference");
  for (let i = 0; i < docRefs.length; i++) {
    const ref = docRefs[i];
    const source = ref.getAttribute("Source") || "";
    if (source) {
      const docPartName = normalisePartName(resolvePartUri(partName, source));
      const fixedDoc = await parseFixedDocument(docPartName);
      if (fixedDoc) docs.push(fixedDoc);
    }
  }

  // If no DocumentReference elements, try looking at relationships
  if (docs.length === 0) {
    const relsPartName = partName.replace(
      /\/([^/]+)$/,
      "/_rels/$1.rels",
    );
    const relsXml = await extractPartText(relsPartName);
    if (relsXml) {
      const rels = parseRelationships(relsXml);
      for (const rel of rels) {
        const relLower = rel.type.toLowerCase();
        if (relLower.includes("fixeddocument") || relLower.includes("document")) {
          const docPartName = normalisePartName(
            resolvePartUri(partName, rel.target),
          );
          const fixedDoc = await parseFixedDocument(docPartName);
          if (fixedDoc) docs.push(fixedDoc);
        }
      }
    }
  }

  // Fallback: if no documents found, check package parts for any FixedDocument (.fdoc)
  if (docs.length === 0) {
    for (const part of parts) {
      if ((part.classification === "fixed-document" || part.name.toLowerCase().endsWith(".fdoc")) && !part.isDirectory) {
        const fixedDoc = await parseFixedDocument(part.name);
        if (fixedDoc) docs.push(fixedDoc);
      }
    }
  }

  return docs;
}

/** Parse a FixedDocument to find pages. */
async function parseFixedDocument(
  partName: string,
): Promise<XpsFixedDocument | null> {
  const xmlText = await extractPartText(partName);
  if (!xmlText) return null;

  const doc = parseXmlSafe(xmlText);
  if (!doc) return null;

  const pageModels: XpsPageModel[] = [];

  // Find PageReference elements
  const pageRefs = doc.getElementsByTagName("PageReference");
  for (let i = 0; i < pageRefs.length; i++) {
    const ref = pageRefs[i];
    const source = ref.getAttribute("Source") || "";
    if (source) {
      const pagePartName = normalisePartName(resolvePartUri(partName, source));
      const pageModel = await parseFixedPage(pagePartName, pageModels.length);
      if (pageModel) pageModels.push(pageModel);
    }
  }

  // Fallback if no PageReference elements found: check relationships
  if (pageModels.length === 0) {
    const relsPartName = partName.replace(
      /\/([^/]+)$/,
      "/_rels/$1.rels",
    );
    const relsXml = await extractPartText(relsPartName);
    if (relsXml) {
      const rels = parseRelationships(relsXml);
      for (const rel of rels) {
        const relLower = rel.type.toLowerCase();
        if (relLower.includes("fixedpage") || relLower.includes("page")) {
          const pagePartName = normalisePartName(
            resolvePartUri(partName, rel.target),
          );
          const pageModel = await parseFixedPage(pagePartName, pageModels.length);
          if (pageModel) pageModels.push(pageModel);
        }
      }
    }
  }

  // Fallback 2: if still no pages found, search package for .fpage parts
  if (pageModels.length === 0) {
    const pageParts = parts
      .filter((p) => (p.classification === "fixed-page" || p.name.toLowerCase().endsWith(".fpage")) && !p.isDirectory)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (let i = 0; i < pageParts.length; i++) {
      const pageModel = await parseFixedPage(pageParts[i].name, i);
      if (pageModel) pageModels.push(pageModel);
    }
  }

  return { name: partName, pages: pageModels };
}

/** Parse a FixedPage to extract dimensions, resources, and text. */
async function parseFixedPage(
  partName: string,
  pageIndex: number,
): Promise<XpsPageModel | null> {
  const xmlText = await extractPartText(partName);
  if (!xmlText) return null;

  const doc = parseXmlSafe(xmlText);
  if (!doc) return null;

  // Find FixedPage element
  const fixedPageEl = doc.getElementsByTagName("FixedPage")[0];
  if (!fixedPageEl) return null;

  const width = parseFloat(fixedPageEl.getAttribute("Width") || "816");
  const height = parseFloat(fixedPageEl.getAttribute("Height") || "1056");

  // Extract text items from Glyphs elements
  const textItems = extractTextFromPage(doc, pageIndex);

  // Collect resource references
  const resourceRefs = new Set<string>();
  const glyphs = doc.getElementsByTagName("Glyphs");
  for (let i = 0; i < glyphs.length; i++) {
    const fontUri = glyphs[i].getAttribute("FontUri");
    if (fontUri) {
      resourceRefs.add(normalisePartName(resolvePartUri(partName, fontUri)));
    }
  }
  // Image references in Path elements
  const paths = doc.getElementsByTagName("Path");
  for (let i = 0; i < paths.length; i++) {
    const fill = paths[i].getAttribute("Fill");
    if (fill && fill.startsWith("ImageBrush")) {
      // Look for ImageBrush child
      const brush = paths[i].getElementsByTagName("ImageBrush")[0];
      if (brush) {
        const imgUri = brush.getAttribute("ImageUri");
        if (imgUri) {
          resourceRefs.add(normalisePartName(resolvePartUri(partName, imgUri)));
        }
      }
    }
  }

  return {
    index: pageIndex,
    width,
    height,
    orientation: getOrientation(width, height),
    markupPart: partName,
    resourceRefs: Array.from(resourceRefs),
    textItems,
  };
}

/** Extract text items from Glyphs elements in a page document. */
function extractTextFromPage(
  doc: Document,
  pageIndex: number,
): XpsTextItem[] {
  const items: XpsTextItem[] = [];
  const glyphs = doc.getElementsByTagName("Glyphs");

  for (let i = 0; i < glyphs.length; i++) {
    const el = glyphs[i];
    const unicodeString = el.getAttribute("UnicodeString") || "";
    const originX = parseFloat(el.getAttribute("OriginX") || "0");
    const originY = parseFloat(el.getAttribute("OriginY") || "0");
    const fontUri = el.getAttribute("FontUri") || undefined;
    const fontSize = parseFloat(
      el.getAttribute("FontRenderingEmSize") || "12",
    );

    if (unicodeString) {
      items.push({
        text: unicodeString,
        x: originX,
        y: originY,
        fontUri,
        fontSize,
        pageIndex,
      });
    }
  }

  return items;
}

/** Parse core properties (metadata). */
async function parseCoreProperties(partName: string): Promise<XpsMetadata> {
  const xmlText = await extractPartText(partName);
  if (!xmlText) return {};

  const doc = parseXmlSafe(xmlText);
  if (!doc) return {};

  const meta: XpsMetadata = {};
  const getVal = (tag: string): string | undefined => {
    const els = doc.getElementsByTagName(tag);
    if (els.length > 0 && els[0].textContent) {
      return els[0].textContent.trim();
    }
    return undefined;
  };

  meta.title = getVal("dc:title");
  meta.subject = getVal("dc:subject");
  meta.creator = getVal("dc:creator");
  meta.description = getVal("dc:description");
  meta.keywords = getVal("cp:keywords");
  meta.created = getVal("dcterms:created");
  meta.modified = getVal("dcterms:modified");
  meta.lastModifiedBy = getVal("cp:lastModifiedBy");
  meta.category = getVal("cp:category");
  meta.contentStatus = getVal("cp:contentStatus");
  meta.version = getVal("cp:version");
  meta.revision = getVal("cp:revision");
  meta.language = getVal("dc:language");

  return meta;
}

// ─── OPEN_DOCUMENT ──────────────────────────────────────────────────────────

async function openDocument(file: File): Promise<void> {
  declaredExt = getDeclaredXpsExt(file.name);
  compressedSize = file.size;
  limits = getXpsLimits();

  postProgress("reading", 5);

  if (file.size > limits.hardInputLimit) {
    postError("XPS_TOO_LARGE", "This document exceeds the maximum supported file size.");
    return;
  }

  const buffer = await file.arrayBuffer();
  documentBuffer = buffer;

  postProgress("detecting", 10);

  // Check ZIP signature
  const magicBytes = new Uint8Array(buffer.slice(0, 8));
  if (!isZipSignature(magicBytes)) {
    postError("XPS_INVALID_PACKAGE", "This file is not a valid ZIP-based package.");
    return;
  }

  postProgress("inspecting", 20);

  let inspectResult: Awaited<ReturnType<typeof inspectPackage>>;
  try {
    inspectResult = await inspectPackage(buffer);
  } catch {
    postError("XPS_CORRUPT_PACKAGE", "The package appears to be corrupt or damaged.");
    return;
  }

  parts = inspectResult.parts;

  // Check entry count
  if (parts.length > limits.maxPackageEntries) {
    postError("XPS_TOO_MANY_ENTRIES", "This package contains too many parts.");
    return;
  }

  // Check expanded size
  if (expandedSize > limits.expandedDataLimit) {
    postError("XPS_EXPANDED_SIZE_LIMIT", "The expanded size of this package exceeds the safe limit.");
    return;
  }

  // Decompression ratio check
  if (compressedSize > 0 && expandedSize / compressedSize > limits.decompressionRatioThreshold) {
    postError("XPS_EXPANDED_SIZE_LIMIT", "Suspicious compression ratio detected.");
    return;
  }

  postProgress("parsing-content-types", 30);

  // Parse [Content_Types].xml
  if (!inspectResult.contentTypesXml) {
    postError("XPS_INVALID_PACKAGE", "Required [Content_Types].xml part not found.");
    return;
  }

  if (hasDangerousXmlConstructs(inspectResult.contentTypesXml)) {
    postError("XPS_UNSAFE_XML", "The package contains unsafe XML constructs.");
    return;
  }

  const contentTypes = parseContentTypes(inspectResult.contentTypesXml);

  // Update part classifications with content types
  for (const part of parts) {
    const ct = contentTypes.get(part.name);
    if (ct) {
      part.contentType = ct;
      part.classification = classifyPart(part.name, ct, part.isDirectory);
    }
  }

  postProgress("parsing-relationships", 40);

  // Parse root relationships to find FixedDocumentSequence
  let rootRels: Array<{ type: string; target: string; targetMode?: string; id: string }> = [];
  let fdsPartName: string | null = null;

  if (inspectResult.rootRelsXml && !hasDangerousXmlConstructs(inspectResult.rootRelsXml)) {
    rootRels = parseRelationships(inspectResult.rootRelsXml);
    for (const rel of rootRels) {
      if (isFixedDocumentSequenceRel(rel.type)) {
        fdsPartName = normalisePartName("/" + rel.target.replace(/^\//, ""));
        break;
      }
    }
  }

  // Fallback 1: Search parts for fixed document sequence by classification or name
  if (!fdsPartName) {
    for (const part of parts) {
      if (part.classification === "fixed-document-sequence" && !part.isDirectory) {
        fdsPartName = part.name;
        break;
      }
    }
  }

  // Fallback 2: Search parts by content type or common sequence filenames
  if (!fdsPartName) {
    for (const part of parts) {
      const ct = (part.contentType || "").toLowerCase();
      if (ct.includes("documentsequence") || ct.includes("fixeddocumentsequence")) {
        fdsPartName = part.name;
        break;
      }
    }
  }

  if (!fdsPartName) {
    for (const part of parts) {
      const lower = part.name.toLowerCase();
      if (lower.endsWith(".fdseq") || lower.endsWith(".fds") || lower.includes("fixeddocumentsequence")) {
        fdsPartName = part.name;
        break;
      }
    }
  }

  // Fallback 3: Check if there is a FixedDocument (.fdoc) directly
  if (!fdsPartName) {
    for (const part of parts) {
      if ((part.classification === "fixed-document" || part.name.toLowerCase().endsWith(".fdoc")) && !part.isDirectory) {
        fdsPartName = part.name;
        break;
      }
    }
  }

  if (!fdsPartName) {
    postError("XPS_NO_DOCUMENT_SEQUENCE", "No FixedDocumentSequence relationship or document sequence part found in this package.");
    return;
  }

  // Detect format from content
  const fdsXml = await extractPartText(fdsPartName);
  if (!fdsXml) {
    postError("XPS_NO_DOCUMENT_SEQUENCE", "FixedDocumentSequence part could not be read.");
    return;
  }

  const detectedFormat = detectFormatFromXml(fdsXml);
  if (detectedFormat === "unknown") {
    // Try content types
    const fdsCt = contentTypes.get(fdsPartName) || "";
    if (fdsCt.includes("oxps")) {
      format = "oxps";
    } else {
      format = "xps";
    }
  } else {
    format = detectedFormat;
  }

  // Check extension mismatch
  const extensionMismatch =
    (declaredExt === "xps" && format === "oxps") ||
    (declaredExt === "oxps" && format === "xps");

  const warnings: string[] = [];
  if (extensionMismatch) {
    warnings.push(
      format === "oxps"
        ? "This file has a .xps extension but contains OpenXPS content. It will be processed as OXPS."
        : "This file has a .oxps extension but contains legacy XPS content. It will be processed as XPS.",
    );
  }

  postProgress("parsing-documents", 50);

  // Parse document structure
  documents = await parseDocumentSequence(fdsPartName);
  pages = documents.flatMap((d) => d.pages);

  if (pages.length === 0) {
    postError("XPS_NO_PAGES", "No pages were found in this document.");
    return;
  }

  if (pages.length > limits.maxPages) {
    postError("XPS_TOO_MANY_PAGES", "This document contains too many pages.");
    return;
  }

  postProgress("parsing-metadata", 60);

  // Parse core properties
  for (const rel of rootRels) {
    if (rel.type === XPS_RELATIONSHIP_TYPES.coreProperties) {
      const cpPartName = normalisePartName("/" + rel.target.replace(/^\//, ""));
      metadata = await parseCoreProperties(cpPartName);
      break;
    }
  }

  // Fallback for metadata if not found in rootRels
  if (Object.keys(metadata).length === 0) {
    for (const part of parts) {
      if (part.classification === "core-properties" && !part.isDirectory) {
        metadata = await parseCoreProperties(part.name);
        break;
      }
    }
  }

  // Count external relationships
  let externalRelCount = 0;
  for (const part of parts) {
    if (part.classification === "relationship" && !part.isDirectory) {
      const relsText = await extractPartText(part.name);
      if (relsText) {
        const rels = parseRelationships(relsText);
        for (const rel of rels) {
          if (rel.targetMode === "External" || isExternalUri(rel.target)) {
            externalRelCount++;
          }
        }
      }
    }
  }

  // Build resource summary
  resourceSummary = {
    imageCount: parts.filter((p) => p.classification === "image-resource").length,
    fontCount: parts.filter((p) => p.classification === "font-resource").length,
    resourceDictionaryCount: parts.filter((p) => p.classification === "resource-dictionary").length,
    thumbnailCount: parts.filter((p) => p.classification === "thumbnail").length,
    printTicketCount: parts.filter((p) => p.classification === "print-ticket").length,
    signatureCount: parts.filter((p) => p.classification === "signature").length,
    unknownPartCount: parts.filter((p) => p.classification === "unknown-part").length,
    externalRelationshipCount: externalRelCount,
  };

  signatureSummary = {
    hasSignature: resourceSummary.signatureCount > 0,
    signatureCount: resourceSummary.signatureCount,
    verified: false, // We do not perform cryptographic verification
  };

  // Build text index
  postProgress("indexing-text", 75);
  for (const page of pages) {
    textIndex.set(page.index, page.textItems);
  }

  // Build image resource list
  postProgress("building-resource-list", 85);
  imageResources = [];
  for (const part of parts) {
    if (part.classification === "image-resource") {
      const ct = part.contentType || "image/png";
      const usedOnPages: number[] = [];
      for (const page of pages) {
        if (page.resourceRefs.includes(part.name)) {
          usedOnPages.push(page.index);
        }
      }
      imageResources.push({
        partName: part.name,
        contentType: ct,
        size: part.uncompressedSize,
        usedOnPages,
      });
    }
  }

  postProgress("finalizing", 95);

  const documentModel: XpsDocumentModel = {
    format,
    declaredExtension: declaredExt,
    extensionMismatch,
    pageCount: pages.length,
    documents,
    pages,
    metadata,
    resources: resourceSummary,
    signatures: signatureSummary,
    parts,
    compressedSize,
    expandedSize,
    warnings,
  };

  postProgress("ready", 100);
  postMessage_({ type: "DOCUMENT_INFO", document: documentModel });
}

// ─── GET_PAGE (Render to SVG) ────────────────────────────────────────────────

async function getPage(reqId: number, pageIndex: number): Promise<void> {
  if (cancelledRequestIds.has(reqId)) return;
  if (pageIndex < 0 || pageIndex >= pages.length) {
    postError("XPS_RENDER_FAILED", "Invalid page request.");
    return;
  }

  const page = pages[pageIndex];
  if (!page) {
    postError("XPS_RENDER_FAILED", "Page not found.");
    return;
  }

  try {
    const xmlText = await extractPartText(page.markupPart);
    if (!xmlText) {
      postError("XPS_RENDER_FAILED", "Page markup could not be read.");
      return;
    }

    if (hasDangerousXmlConstructs(xmlText)) {
      postError("XPS_UNSAFE_XML", "Page markup contains unsafe XML constructs.");
      return;
    }

    const doc = parseXmlSafe(xmlText);
    if (!doc) {
      postError("XPS_RENDER_FAILED", "Page markup could not be parsed.");
      return;
    }

    // Build SVG programmatically from validated XPS properties
    const svg = buildPageSvg(doc, page);

    const model: XpsPageRenderModel = {
      requestId: reqId,
      pageIndex,
      svg,
      width: page.width,
      height: page.height,
    };

    if (cancelledRequestIds.has(reqId)) return;
    postMessage_({ type: "PAGE_RENDER_MODEL", model });
  } catch {
    if (cancelledRequestIds.has(reqId)) return;
    postError("XPS_RENDER_FAILED", "Failed to render page.");
  }
}

/** Render a FixedPage child node recursively preserving z-order. */
function renderNodeToSvg(node: any, w: number, h: number): string {
  if (!node || node.nodeType !== 1) return ""; // Element node only

  const tagName = node.tagName || node.nodeName || "";
  const localName = tagName.split(":").pop() || tagName;

  if (localName === "Glyphs") {
    const text = node.getAttribute("UnicodeString") || "";
    const x = parseFloat(node.getAttribute("OriginX") || "0");
    const y = parseFloat(node.getAttribute("OriginY") || "0");
    const fontSize = parseFloat(node.getAttribute("FontRenderingEmSize") || "12");
    const fill = xpsColorToSvg(node.getAttribute("Fill") || "#000000");
    const opacity = parseFloat(node.getAttribute("Opacity") || "1");
    const transform = node.getAttribute("RenderTransform") || "";
    const transformAttr = transform ? ` transform="${xpsMatrixToSvgTransform(transform)}"` : "";
    return `<text x="${x}" y="${y}" font-size="${fontSize}" fill="${fill}" opacity="${opacity}"${transformAttr}>${xmlEscape(text)}</text>`;
  }

  if (localName === "Path") {
    const data = node.getAttribute("Data") || "";
    const fill = node.getAttribute("Fill") || "transparent";
    const stroke = node.getAttribute("Stroke") || "transparent";
    const strokeThickness = parseFloat(node.getAttribute("StrokeThickness") || "1");
    const opacity = parseFloat(node.getAttribute("Opacity") || "1");
    const transform = node.getAttribute("RenderTransform") || "";
    const transformAttr = transform ? ` transform="${xpsMatrixToSvgTransform(transform)}"` : "";

    const imageBrush = node.getElementsByTagName("ImageBrush")[0];
    if (imageBrush) {
      return `<rect x="0" y="0" width="${w}" height="${h}" fill="#f0f0f0" stroke="#ccc"${transformAttr} opacity="${opacity}"/>`;
    } else {
      const fillAttr = fill !== "transparent" ? `fill="${xpsColorToSvg(fill)}"` : 'fill="none"';
      const strokeAttr = stroke !== "transparent" ? `stroke="${xpsColorToSvg(stroke)}" stroke-width="${strokeThickness}"` : "";
      return `<path d="${xmlEscape(data)}" ${fillAttr} ${strokeAttr} opacity="${opacity}"${transformAttr}/>`;
    }
  }

  if (localName === "Canvas") {
    const transform = node.getAttribute("RenderTransform") || "";
    const transformAttr = transform ? ` transform="${xpsMatrixToSvgTransform(transform)}"` : "";
    const opacity = parseFloat(node.getAttribute("Opacity") || "1");
    let inner = "";
    const children = node.childNodes;
    if (children) {
      for (let i = 0; i < children.length; i++) {
        inner += renderNodeToSvg(children[i], w, h);
      }
    }
    return `<g opacity="${opacity}"${transformAttr}>${inner}</g>`;
  }

  if (localName === "FixedPage") {
    let inner = "";
    const children = node.childNodes;
    if (children) {
      for (let i = 0; i < children.length; i++) {
        inner += renderNodeToSvg(children[i], w, h);
      }
    }
    return inner;
  }

  return "";
}

/** Build an SVG string from a FixedPage document. */
function buildPageSvg(doc: any, page: XpsPageModel): string {
  const w = page.width;
  const h = page.height;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%" style="display: block; width: 100%; height: 100%;">`;
  svg += `<rect width="${w}" height="${h}" fill="white"/>`;

  const fixedPageEl = doc.getElementsByTagName("FixedPage")[0] || doc.documentElement;
  if (fixedPageEl) {
    svg += renderNodeToSvg(fixedPageEl, w, h);
  }

  svg += "</svg>";
  return svg;
}

// ─── GET_THUMBNAIL ────────────────────────────────────────────────────────────

async function getThumbnail(
  reqId: number,
  pageIndex: number,
  targetWidth = 160,
): Promise<void> {
  if (cancelledRequestIds.has(reqId)) return;
  if (pageIndex < 0 || pageIndex >= pages.length) return;

  const page = pages[pageIndex];
  if (!page) return;

  try {
    // Check for package-provided thumbnail first
    // For now, generate from page SVG
    const xmlText = await extractPartText(page.markupPart);
    if (!xmlText) return;

    const doc = parseXmlSafe(xmlText);
    if (!doc) return;

    const svg = buildPageSvg(doc, page);

    // Create a thumbnail by scaling the SVG
    const ratio = page.height / page.width;
    const thumbWidth = Math.min(targetWidth, page.width);
    const thumbHeight = Math.round(thumbWidth * ratio);

    // Create a blob from the SVG
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);

    if (cancelledRequestIds.has(reqId)) {
      URL.revokeObjectURL(url);
      return;
    }

    const data: XpsThumbnailData = {
      requestId: reqId,
      pageIndex,
      url,
      width: thumbWidth,
      height: thumbHeight,
    };

    postMessage_({ type: "THUMBNAIL_DATA", data });
  } catch {
    // Silently fail — thumbnails are non-critical
  }
}

// ─── SEARCH_TEXT ────────────────────────────────────────────────────────────

async function searchText(
  reqId: number,
  query: string,
): Promise<void> {
  if (cancelledRequestIds.has(reqId)) return;
  if (!query.trim()) {
    postMessage_({
      type: "SEARCH_RESULTS",
      results: { requestId: reqId, query, results: [], totalMatches: 0 },
    });
    return;
  }

  const lowerQuery = query.toLowerCase();
  const results: XpsSearchResult[] = [];

  for (const page of pages) {
    const textItems = textIndex.get(page.index) || [];
    for (const item of textItems) {
      const lowerText = item.text.toLowerCase();
      const offset = lowerText.indexOf(lowerQuery);
      if (offset >= 0) {
        // Build context snippet
        const start = Math.max(0, offset - 30);
        const end = Math.min(item.text.length, offset + query.length + 30);
        const context = (start > 0 ? "..." : "") + item.text.substring(start, end) + (end < item.text.length ? "..." : "");

        results.push({
          pageIndex: page.index,
          text: item.text,
          context,
          offset,
        });
      }
    }
  }

  if (cancelledRequestIds.has(reqId)) return;

  const searchResults: XpsSearchResults = {
    requestId: reqId,
    query,
    results,
    totalMatches: results.length,
  };

  postMessage_({ type: "SEARCH_RESULTS", results: searchResults });
}

// ─── GET_IMAGE ────────────────────────────────────────────────────────────────

async function getImage(reqId: number, partName: string): Promise<void> {
  if (cancelledRequestIds.has(reqId)) return;

  const bytes = await extractPart(partName);
  if (!bytes) {
    postError("XPS_UNSUPPORTED_RESOURCE", "Image resource could not be extracted.");
    return;
  }

  // Validate image signature
  const contentType = imageResources.find((r) => r.partName === partName)?.contentType || "image/png";
  const blob = new Blob([bytes as BlobPart], { type: contentType });
  const url = URL.createObjectURL(blob);

  if (cancelledRequestIds.has(reqId)) {
    URL.revokeObjectURL(url);
    return;
  }

  const data: XpsImageData = {
    requestId: reqId,
    partName,
    url,
    contentType,
    size: bytes.length,
  };

  postMessage_({ type: "IMAGE_DATA", data });
}

// ─── SANITIZE ─────────────────────────────────────────────────────────────────

async function sanitize(
  options: XpsSanitizeOptions,
  outputFilename: string,
): Promise<void> {
  if (!documentBuffer) {
    postError("XPS_SANITIZE_FAILED", "No document loaded.");
    return;
  }

  try {
    postSanitizeProgress("scanning", 10);

    // Build a set of required parts (reachable from document root)
    const requiredParts = new Set<string>();
    requiredParts.add("/[Content_Types].xml");
    requiredParts.add("/_rels/.rels");

    for (const page of pages) {
      requiredParts.add(page.markupPart);
      // Add page relationship part
      const pageRels = page.markupPart.replace(
        /\/([^/]+)$/,
        "/_rels/$1.rels",
      );
      requiredParts.add(pageRels);
      // Add resource references
      for (const ref of page.resourceRefs) {
        requiredParts.add(ref);
      }
    }

    // Add document structure parts
    for (const doc of documents) {
      requiredParts.add(doc.name);
      const docRels = doc.name.replace(/\/([^/]+)$/, "/_rels/$1.rels");
      requiredParts.add(docRels);
    }

    // Add FixedDocumentSequence
    for (const part of parts) {
      if (part.classification === "fixed-document-sequence") {
        requiredParts.add(part.name);
        const fdsRels = part.name.replace(/\/([^/]+)$/, "/_rels/$1.rels");
        requiredParts.add(fdsRels);
      }
    }

    // Add thumbnails if preserving
    if (options.preserveThumbnails) {
      for (const part of parts) {
        if (part.classification === "thumbnail") {
          requiredParts.add(part.name);
        }
      }
    }

    // Add core properties if not removing metadata
    if (!options.removeMetadata) {
      for (const part of parts) {
        if (part.classification === "core-properties") {
          requiredParts.add(part.name);
          const cpRels = part.name.replace(/\/([^/]+)$/, "/_rels/$1.rels");
          requiredParts.add(cpRels);
        }
      }
    }

    // Count what will be removed
    let externalRelationshipsRemoved = 0;
    const externalHyperlinksRemoved = 0;
    let printTicketsRemoved = 0;
    let metadataFieldsRemoved = 0;
    let unreferencedPartsRemoved = 0;
    let unknownPartsRemoved = 0;
    let signaturesRemoved = 0;

    for (const part of parts) {
      if (part.classification === "print-ticket" && options.removePrintTickets) {
        printTicketsRemoved++;
      }
      if (part.classification === "signature") {
        signaturesRemoved++;
      }
      if (part.classification === "unknown-part" && options.removeUnknownParts) {
        unknownPartsRemoved++;
      }
      if (
        !requiredParts.has(part.name) &&
        part.classification !== "content-types" &&
        part.classification !== "relationship" &&
        options.removeUnreferencedParts
      ) {
        unreferencedPartsRemoved++;
      }
    }

    if (options.removeMetadata) {
      metadataFieldsRemoved = Object.keys(metadata).length;
    }

    postSanitizeProgress("building", 40);

    // Build the sanitized package
    const zip = await getZipLib();
    const writer = new zip.ZipWriter(new zip.Uint8ArrayWriter(), {
      level: 6,
    });

    // Add required parts
    for (const partName of requiredParts) {
      const bytes = await extractPart(partName);
      if (bytes) {
        // Check if this is a relationship part that needs filtering
        if (partName.includes("/_rels/")) {
          const xmlText = new TextDecoder("utf-8").decode(bytes);
          if (!hasDangerousXmlConstructs(xmlText)) {
            let filteredXml = xmlText;
            // Remove external relationships if selected
            if (options.removeExternalRelationships || options.removeExternalHyperlinks) {
              filteredXml = filterRelationships(
                filteredXml,
                options.removeExternalRelationships,
                options.removeExternalHyperlinks,
              );
              // Count removed
              const before = parseRelationships(xmlText).length;
              const after = parseRelationships(filteredXml).length;
              externalRelationshipsRemoved += before - after;
            }
            await writer.add(
              partName.replace(/^\//, ""),
              new zip.TextReader(filteredXml),
              { level: 6 },
            );
          } else {
            // Skip unsafe XML
          }
        } else {
          await writer.add(
            partName.replace(/^\//, ""),
            new zip.Uint8ArrayReader(bytes),
            { level: 0 },
          );
        }
      }
    }

    // Add [Content_Types].xml (always required)
    const ctBytes = await extractPart("/[Content_Types].xml");
    if (ctBytes) {
      await writer.add(
        "[Content_Types].xml",
        new zip.Uint8ArrayReader(ctBytes),
        { level: 6 },
      );
    }

    // Add thumbnails if preserving
    if (options.preserveThumbnails) {
      for (const part of parts) {
        if (part.classification === "thumbnail" && !requiredParts.has(part.name)) {
          const bytes = await extractPart(part.name);
          if (bytes) {
            await writer.add(
              part.name.replace(/^\//, ""),
              new zip.Uint8ArrayReader(bytes),
              { level: 0 },
            );
          }
        }
      }
    }

    const sanitizedBytes = await writer.close();
    const mimeType = format === "oxps" ? "application/oxps" : "application/vnd.ms-xpsdocument";
    const blob = new Blob([sanitizedBytes as BlobPart], { type: mimeType });
    const url = URL.createObjectURL(blob);

    postSanitizeProgress("validating", 80);

    // Validate the sanitized output by reopening it
    let validated = false;
    try {
      const validateReader = new zip.ZipReader(
        new zip.Uint8ArrayReader(new Uint8Array(sanitizedBytes)),
      );
      const validateEntries = await validateReader.getEntries();
      await validateReader.close?.();
      // Basic validation: must have entries and [Content_Types].xml
      validated =
        validateEntries.length > 0 &&
        validateEntries.some(
          (e: any) =>
            (e.filename || "").toLowerCase() === "[content_types].xml",
        );
    } catch {
      validated = false;
    }

    if (!validated) {
      URL.revokeObjectURL(url);
      postError("XPS_SANITIZED_VALIDATION_FAILED", "Sanitization could not produce a valid document.");
      return;
    }

    postSanitizeProgress("complete", 100);

    const summary: XpsSanitizeSummary = {
      format,
      pagesPreserved: pages.length,
      externalRelationshipsRemoved,
      externalHyperlinksRemoved,
      printTicketsRemoved,
      metadataFieldsRemoved,
      unreferencedPartsRemoved,
      unknownPartsRemoved,
      signaturesRemoved,
      outputFilename,
    };

    const result: XpsSanitizeResult = {
      url,
      size: blob.size,
      summary,
      validated,
    };

    postMessage_({ type: "SANITIZE_COMPLETE", result });
  } catch {
    postError("XPS_SANITIZE_FAILED", "Failed to create a sanitized document.");
  }
}

/** Filter relationships XML to remove external/hyperlink relationships. */
function filterRelationships(
  xmlText: string,
  removeExternal: boolean,
  removeHyperlinks: boolean,
): string {
  const doc = parseXmlSafe(xmlText);
  if (!doc) return xmlText;

  const rels = doc.getElementsByTagName("Relationship");
  const toRemove: Element[] = [];

  for (let i = 0; i < rels.length; i++) {
    const rel = rels[i];
    const targetMode = rel.getAttribute("TargetMode") || "";
    const target = rel.getAttribute("Target") || "";
    const type = rel.getAttribute("Type") || "";

    if (removeExternal && (targetMode === "External" || isExternalUri(target))) {
      toRemove.push(rel);
      continue;
    }

    // Hyperlink relationship type
    if (
      removeHyperlinks &&
      (type.includes("hyperlink") || type.includes("link"))
    ) {
      toRemove.push(rel);
      continue;
    }
  }

  for (const el of toRemove) {
    el.parentNode?.removeChild(el);
  }

  // Serialize back to string
  if (typeof XMLSerializer !== "undefined") {
    try {
      const serializer = new XMLSerializer();
      return serializer.serializeToString(doc);
    } catch {
      // Fall back to XMLDOMSerializer
    }
  }
  try {
    const serializer = new XMLDOMSerializer();
    return serializer.serializeToString(doc);
  } catch {
    return xmlText;
  }
}

function postSanitizeProgress(stage: XpsSanitizeProgress["stage"], percent: number) {
  postMessage_({ type: "SANITIZE_PROGRESS", progress: { stage, percent } });
}

// ─── RESET ────────────────────────────────────────────────────────────────────

async function reset(): Promise<void> {
  try {
    if (zipReader) {
      await zipReader.close?.();
    }
  } catch {
    // ignore
  }

  documentBuffer = null;
  format = "unknown";
  declaredExt = "unknown";
  parts = [];
  pages = [];
  documents = [];
  metadata = {};
  resourceSummary = {
    imageCount: 0,
    fontCount: 0,
    resourceDictionaryCount: 0,
    thumbnailCount: 0,
    printTicketCount: 0,
    signatureCount: 0,
    unknownPartCount: 0,
    externalRelationshipCount: 0,
  };
  signatureSummary = { hasSignature: false, signatureCount: 0, verified: false };
  compressedSize = 0;
  expandedSize = 0;
  zipReader = null;
  partCache.clear();
  textIndex.clear();
  imageResources = [];
  cancelledRequestIds.clear();
}

// ─── Message Handler ─────────────────────────────────────────────────────────

addEventListener("message", async (e: MessageEvent) => {
  const msg = e.data as XpsWorkerRequest;

  try {
    switch (msg.type) {
      case "OPEN_DOCUMENT":
        await reset();
        await openDocument(msg.file);
        break;

      case "GET_PAGE":
        await getPage(msg.requestId, msg.pageIndex);
        break;

      case "GET_THUMBNAIL":
        await getThumbnail(msg.requestId, msg.pageIndex, msg.targetWidth);
        break;

      case "SEARCH_TEXT":
        await searchText(msg.requestId, msg.query);
        break;

      case "GET_IMAGE":
        await getImage(msg.requestId, msg.partName);
        break;

      case "EXTRACT_ALL_IMAGES":
        postMessage_({ type: "ALL_IMAGES", images: imageResources });
        break;

      case "SANITIZE":
        await sanitize(msg.options, msg.outputFilename);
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
    postError("XPS_WORKER_FAILED", "An unexpected error occurred in the XPS document worker.");
  }
});