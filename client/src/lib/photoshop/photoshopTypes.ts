/**
 * Shared Photoshop document family types (PSD + PSB).
 *
 * These types are format-agnostic so both PSD and PSB reuse the same
 * runtime without duplicating architecture. The normalized result shape
 * is deliberately decoupled from the underlying parser library so React
 * never receives opaque parser objects.
 */

/** Photoshop formats supported by the shared engine. */
export type PhotoshopFormat = "psd" | "psb";

/** Normalized layer descriptor (no pixel data — decoded lazily). */
export interface PhotoshopLayerInfo {
  /** Stable per-document layer id (assigned by the adapter). */
  id: string;
  name: string;
  /** "group" for folder layers, "layer" for pixel layers. */
  type: "group" | "layer";
  hidden: boolean;
  opacity: number;
  blendMode: string;
  clipping: boolean;
  /** Layer bounds in document coordinates. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** True when the layer carries a text engine record. */
  isText: boolean;
  /** True when the layer is a smart object. */
  isSmartObject: boolean;
  /** True when the layer has a mask. */
  hasMask: boolean;
  /** Nested children (groups only). */
  children?: PhotoshopLayerInfo[];
}

/** Normalized document overview. */
export interface PhotoshopDocumentInfo {
  format: PhotoshopFormat;
  width: number;
  height: number;
  channels: number;
  bitDepth: number;
  colorMode: string;
  layerCount: number;
  /** True when the file contains a decodable composite (merged) image. */
  compositeAvailable: boolean;
}

/** Supported document-level metadata exposed by the adapter. */
export interface PhotoshopMetadata {
  /** Horizontal resolution in PPI when recorded. */
  horizontalResolution?: number;
  verticalResolution?: number;
  /** Application that wrote the file, when recorded. */
  writerName?: string;
  readerName?: string;
  /** True when the file contains real merged (composite) data. */
  hasRealMergedData?: boolean;
  /** Document guides, when recorded. */
  guides?: Array<{ location: number; direction: "horizontal" | "vertical" }>;
  /** Embedded thumbnail dimensions, when a thumbnail is present. */
  thumbnailWidth?: number;
  thumbnailHeight?: number;
  /** XMP creator tool string, when present. */
  creatorTool?: string;
}

/** Bounded composite preview payload. */
export interface PhotoshopPreviewResult {
  /** PNG bytes of the bounded composite preview. */
  data: Uint8Array;
  width: number;
  height: number;
  /** True when the preview was downscaled from the full composite. */
  downscaled: boolean;
}

/** Lazy layer preview payload. */
export interface PhotoshopLayerPreviewResult {
  layerId: string;
  data: Uint8Array;
  width: number;
  height: number;
}

/** Full normalized parse result posted by the worker. */
export interface PhotoshopParseResult {
  document: PhotoshopDocumentInfo;
  layers: PhotoshopLayerInfo[];
  metadata: PhotoshopMetadata;
  preview: PhotoshopPreviewResult | null;
}

/** Stable, user-facing error codes for the Photoshop family. */
export const PHOTOSHOP_ERROR_CODES = {
  PHOTOSHOP_INVALID_SIGNATURE: "PHOTOSHOP_INVALID_SIGNATURE",
  PHOTOSHOP_UNSUPPORTED_VERSION: "PHOTOSHOP_UNSUPPORTED_VERSION",
  PHOTOSHOP_CORRUPT_FILE: "PHOTOSHOP_CORRUPT_FILE",
  PHOTOSHOP_UNSUPPORTED_COLOR_MODE: "PHOTOSHOP_UNSUPPORTED_COLOR_MODE",
  PHOTOSHOP_MEMORY_LIMIT: "PHOTOSHOP_MEMORY_LIMIT",
  PHOTOSHOP_FILE_TOO_LARGE: "PHOTOSHOP_FILE_TOO_LARGE",
  PHOTOSHOP_LAYER_DECODE_FAILED: "PHOTOSHOP_LAYER_DECODE_FAILED",
  PHOTOSHOP_WORKER_FAILED: "PHOTOSHOP_WORKER_FAILED",
} as const;

export type PhotoshopErrorCode =
  (typeof PHOTOSHOP_ERROR_CODES)[keyof typeof PHOTOSHOP_ERROR_CODES];

/** Typed worker request messages (main thread → Photoshop worker). */
export type PhotoshopWorkerRequest =
  | {
      type: "parse";
      format: PhotoshopFormat;
      buffer: ArrayBuffer;
    }
  | {
      type: "decode-layer";
      format: PhotoshopFormat;
      buffer: ArrayBuffer;
      layerId: string;
    }
  | {
      type: "close";
    };

/** Typed worker response messages (Photoshop worker → main thread). */
export type PhotoshopWorkerResponse =
  | {
      type: "progress";
      stage: string;
      percent?: number;
    }
  | {
      type: "ready";
      result: PhotoshopParseResult;
    }
  | {
      type: "layer-preview";
      result: PhotoshopLayerPreviewResult;
    }
  | {
      type: "error";
      errorCode: PhotoshopErrorCode | string;
      message: string;
    }
  | {
      type: "closed";
    };
