/**
 * Type definitions for the XPS & OXPS document viewer.
 */

/** Actual document format detected from package content. */
export type XpsFormat = "xps" | "oxps" | "unknown";

/** Declared extension from the filename. */
export type DeclaredXpsExtension = "xps" | "oxps" | "unknown";

/** Classification of a package part. */
export type PartClassification =
  | "fixed-page"
  | "fixed-document"
  | "fixed-document-sequence"
  | "content-types"
  | "relationship"
  | "core-properties"
  | "print-ticket"
  | "thumbnail"
  | "image-resource"
  | "font-resource"
  | "resource-dictionary"
  | "document-structure"
  | "signature"
  | "unknown-part"
  | "unsafe-path"
  | "nested-archive"
  | "directory";

/** A single package part after inspection. */
export interface XpsPart {
  /** Normalised part name (forward slashes, leading slash preserved for OPC). */
  name: string;
  /** Original part name as stored in the package. */
  originalName: string;
  /** Lowercase extension without dot. */
  ext: string;
  /** Compressed size in bytes. */
  compressedSize: number;
  /** Uncompressed size in bytes. */
  uncompressedSize: number;
  /** Classification determined during scan. */
  classification: PartClassification;
  /** Whether the part is a directory. */
  isDirectory: boolean;
  /** Whether the path was flagged as unsafe. */
  unsafePath: boolean;
  /** Content type from [Content_Types].xml if known. */
  contentType?: string;
}

/** A text item extracted from a Glyphs element. */
export interface XpsTextItem {
  text: string;
  x: number;
  y: number;
  fontUri?: string;
  fontSize?: number;
  pageIndex: number;
}

/** A page in the document model. */
export interface XpsPageModel {
  /** Zero-based page index. */
  index: number;
  /** Page width in XPS units (96 DPI). */
  width: number;
  /** Page height in XPS units (96 DPI). */
  height: number;
  /** Orientation derived from dimensions. */
  orientation: "portrait" | "landscape" | "square";
  /** Part name for this page's markup. */
  markupPart: string;
  /** Resource references used by this page. */
  resourceRefs: string[];
  /** Text items extracted from this page. */
  textItems: XpsTextItem[];
}

/** A fixed document in the package. */
export interface XpsFixedDocument {
  /** Part name. */
  name: string;
  /** Pages in this document. */
  pages: XpsPageModel[];
}

/** Document metadata (core properties). */
export interface XpsMetadata {
  title?: string;
  subject?: string;
  creator?: string;
  description?: string;
  keywords?: string;
  created?: string;
  modified?: string;
  lastModifiedBy?: string;
  language?: string;
  category?: string;
  contentStatus?: string;
  version?: string;
  revision?: string;
}

/** Resource summary. */
export interface XpsResourceSummary {
  imageCount: number;
  fontCount: number;
  resourceDictionaryCount: number;
  thumbnailCount: number;
  printTicketCount: number;
  signatureCount: number;
  unknownPartCount: number;
  externalRelationshipCount: number;
}

/** Digital signature summary. */
export interface XpsSignatureSummary {
  /** Whether any signature parts exist. */
  hasSignature: boolean;
  /** Number of signature parts. */
  signatureCount: number;
  /** Whether cryptographic verification was performed. */
  verified: boolean;
}

/** Complete document model. */
export interface XpsDocumentModel {
  format: XpsFormat;
  declaredExtension: DeclaredXpsExtension;
  extensionMismatch: boolean;
  pageCount: number;
  documents: XpsFixedDocument[];
  pages: XpsPageModel[];
  metadata: XpsMetadata;
  resources: XpsResourceSummary;
  signatures: XpsSignatureSummary;
  parts: XpsPart[];
  compressedSize: number;
  expandedSize: number;
  warnings: string[];
}

/** Result of a page render request. */
export interface XpsPageRenderModel {
  requestId: number;
  pageIndex: number;
  /** SVG string built programmatically from validated XPS properties. */
  svg: string;
  width: number;
  height: number;
}

/** Result of a thumbnail request. */
export interface XpsThumbnailData {
  requestId: number;
  pageIndex: number;
  url: string;
  width: number;
  height: number;
}

/** Search result item. */
export interface XpsSearchResult {
  pageIndex: number;
  text: string;
  context: string;
  /** Character offset within the page text. */
  offset: number;
}

/** Result of a text search. */
export interface XpsSearchResults {
  requestId: number;
  query: string;
  results: XpsSearchResult[];
  totalMatches: number;
}

/** Image resource info. */
export interface XpsImageResource {
  partName: string;
  contentType: string;
  size: number;
  width?: number;
  height?: number;
  usedOnPages: number[];
}

/** Result of image extraction. */
export interface XpsImageData {
  requestId: number;
  partName: string;
  url: string;
  contentType: string;
  size: number;
}

/** Sanitization options. */
export interface XpsSanitizeOptions {
  removeExternalRelationships: boolean;
  removeExternalHyperlinks: boolean;
  removePrintTickets: boolean;
  removeUnreferencedParts: boolean;
  removeUnknownParts: boolean;
  removeMetadata: boolean;
  preserveThumbnails: boolean;
  preserveRequiredFonts: boolean;
  preserveRequiredImages: boolean;
}

/** Sanitization summary. */
export interface XpsSanitizeSummary {
  format: XpsFormat;
  pagesPreserved: number;
  externalRelationshipsRemoved: number;
  externalHyperlinksRemoved: number;
  printTicketsRemoved: number;
  metadataFieldsRemoved: number;
  unreferencedPartsRemoved: number;
  unknownPartsRemoved: number;
  signaturesRemoved: number;
  outputFilename: string;
}

/** Sanitization progress. */
export interface XpsSanitizeProgress {
  stage: "scanning" | "building" | "validating" | "complete";
  percent: number;
}

/** Result of sanitization. */
export interface XpsSanitizeResult {
  url: string;
  size: number;
  summary: XpsSanitizeSummary;
  validated: boolean;
}

/** Reader display mode. */
export type XpsReaderMode = "single" | "continuous";

/** Fit mode. */
export type XpsFitMode = "width" | "page" | "manual";

/** Saved reading progress. */
export interface XpsProgress {
  currentPage: number;
  readerMode: XpsReaderMode;
  fitMode: XpsFitMode;
  zoom: number;
  rotation: number;
  bookmarks: number[];
  updatedAt: number;
}

/** Worker request message types. */
export type XpsWorkerRequest =
  | { type: "OPEN_DOCUMENT"; file: File }
  | { type: "GET_PAGE"; requestId: number; pageIndex: number }
  | { type: "GET_THUMBNAIL"; requestId: number; pageIndex: number; targetWidth?: number }
  | { type: "SEARCH_TEXT"; requestId: number; query: string }
  | { type: "GET_IMAGE"; requestId: number; partName: string }
  | { type: "EXTRACT_ALL_IMAGES"; requestId: number }
  | { type: "SANITIZE"; options: XpsSanitizeOptions; outputFilename: string }
  | { type: "CANCEL"; requestId?: number }
  | { type: "RESET" };

/** Worker response message types. */
export type XpsWorkerResponse =
  | { type: "DOCUMENT_INFO"; document: XpsDocumentModel }
  | { type: "PAGE_RENDER_MODEL"; model: XpsPageRenderModel }
  | { type: "THUMBNAIL_DATA"; data: XpsThumbnailData }
  | { type: "SEARCH_RESULTS"; results: XpsSearchResults }
  | { type: "IMAGE_DATA"; data: XpsImageData }
  | { type: "ALL_IMAGES"; images: XpsImageResource[] }
  | { type: "SANITIZE_PROGRESS"; progress: XpsSanitizeProgress }
  | { type: "SANITIZE_COMPLETE"; result: XpsSanitizeResult }
  | { type: "PROGRESS"; phase: string; percent: number }
  | { type: "ERROR"; errorCode: string; message: string };