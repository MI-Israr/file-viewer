/**
 * Shared RAW image family types.
 *
 * These types are format-agnostic so future RAW viewers (DNG, RW2, ORF, ...)
 * can reuse the same runtime without duplicating the CR2 architecture.
 *
 * CR2 is the only format wired into the registry today. Do NOT advertise
 * other RAW formats until their viewer routes launch.
 */

/** RAW formats supported by the shared RAW engine. */
export type RawFormat = "cr2" | "dng";
// Future: | "rw2" | "orf" | "nef" | "arw"

/** Normalized, privacy-safe metadata shared across RAW formats. */
export interface RawMetadata {
  format: RawFormat;

  /** Oriented (post-rotation) visible image dimensions. */
  width?: number;
  height?: number;

  /** Full RAW sensor dimensions (includes masked border pixels). */
  rawWidth?: number;
  rawHeight?: number;

  cameraMake?: string;
  cameraModel?: string;

  iso?: number | string;
  /** Exposure time in seconds (e.g. 0.004). */
  exposureTime?: number;
  /** F-number (e.g. 5.6). */
  aperture?: number;
  /** Focal length in mm. */
  focalLength?: number;
  /** 35mm-equivalent focal length in mm, when recorded. */
  focalLength35mm?: number;

  captureDate?: string;
  /** EXIF orientation flip code (0..7) as reported by the decoder. */
  orientation?: number;

  colorSpace?: string;
  bitDepth?: number;

  lens?: string;
  software?: string;

  /** Embedded preview dimensions, when a preview is present. */
  previewWidth?: number;
  previewHeight?: number;

  /**
   * DNG-specific: DNGVersion tag value (e.g. 1.4) when the decoder reports
   * it. Only present for DNG files.
   */
  dngVersion?: string;
  /**
   * DNG-specific: DNGBackwardVersion tag value (e.g. 1.1) when reported.
   */
  dngBackwardVersion?: string;
  /**
   * DNG-specific: UniqueCameraModel EXIF tag, when reported by the decoder.
   */
  uniqueCameraModel?: string;
}

/** Result of the lightweight inspection pass (metadata + capability flags). */
export interface RawInspectionResult {
  metadata: RawMetadata;
  /** True when the file contains an extractable embedded JPEG preview. */
  embeddedPreviewAvailable: boolean;
  /** True when the decoder reports a decodable full RAW image. */
  fullRawDecodeAvailable: boolean;
}

/** Embedded preview payload (fast path). */
export interface RawPreviewResult {
  /** JPEG bytes of the embedded preview. */
  data: Uint8Array;
  width: number;
  height: number;
  format: "jpeg" | "bitmap" | "unknown";
}

/** Fully rendered (demosaiced) image payload. */
export interface RawRenderResult {
  width: number;
  height: number;
  colors: number;
  bits: number;
  /** RGB(A) pixel samples as reported by the decoder. */
  data: Uint8Array | Uint16Array;
}

/** Render options passed to the RAW engine. */
export interface RawRenderOptions {
  /** Output at half size (faster, quarter pixels). */
  halfSize?: boolean;
  /** Use the camera's recorded white balance. */
  useCameraWb?: boolean;
  /** Output colorspace: 1 = sRGB. */
  outputColor?: number;
  /** Output bits per sample: 8 or 16. */
  outputBps?: number;
}

/** Stable, user-facing error codes for the RAW family. */
export const RAW_ERROR_CODES = {
  RAW_INVALID_SIGNATURE: "RAW_INVALID_SIGNATURE",
  RAW_UNSUPPORTED_VARIANT: "RAW_UNSUPPORTED_VARIANT",
  RAW_DECODE_FAILED: "RAW_DECODE_FAILED",
  RAW_PREVIEW_UNAVAILABLE: "RAW_PREVIEW_UNAVAILABLE",
  RAW_MEMORY_LIMIT: "RAW_MEMORY_LIMIT",
  RAW_FILE_TOO_LARGE: "RAW_FILE_TOO_LARGE",
  RAW_WORKER_FAILED: "RAW_WORKER_FAILED",
} as const;

export type RawErrorCode =
  (typeof RAW_ERROR_CODES)[keyof typeof RAW_ERROR_CODES];

/** Typed worker request messages (main thread → RAW worker). */
export type RawWorkerRequest =
  | {
      type: "inspect";
      format: RawFormat;
      buffer: ArrayBuffer;
    }
  | {
      type: "preview";
      format: RawFormat;
      buffer: ArrayBuffer;
    }
  | {
      type: "render";
      format: RawFormat;
      buffer: ArrayBuffer;
      options?: RawRenderOptions;
    }
  | {
      type: "close";
    };

/** Typed worker response messages (RAW worker → main thread). */
export type RawWorkerResponse =
  | {
      type: "progress";
      stage: string;
      percent?: number;
    }
  | {
      type: "metadata";
      result: RawInspectionResult;
    }
  | {
      type: "preview";
      result: RawPreviewResult;
    }
  | {
      type: "rendered";
      result: RawRenderResult;
    }
  | {
      type: "error";
      errorCode: RawErrorCode | string;
      message?: string;
    }
  | {
      type: "closed";
    };
