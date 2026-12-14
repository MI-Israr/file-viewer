/**
 * ag-psd adapter for the shared Photoshop viewer family (PSD + PSB).
 *
 * WORKER-ONLY MODULE: this file imports ag-psd and must never be imported
 * from the React/client graph. The worker imports it lazily so the parser
 * stays out of the main bundle entirely.
 *
 * Memory safety strategy (per ag-psd's production guidance):
 *  1. Parse with `useRawData: true` — layer/composite bitmaps are NOT
 *     decoded during the initial parse; only structure + metadata is read.
 *  2. Decode the composite preview once, bounded to a maximum preview
 *     dimension, and encode it as PNG bytes.
 *  3. Decode individual layers lazily on demand (decode-layer requests),
 *     one at a time, bounded to the same preview limit.
 *  4. A `totalMemoryLimit` caps ag-psd's internal decode allocations.
 *
 * The adapter returns normalized shapes only — no parser objects, no
 * canvases, no opaque references cross the worker boundary.
 */

import {
  readPsd,
  initializeCanvas,
  getLayerImageData,
  getCompositeImageData,
  type Psd,
  type Layer,
  type PixelData,
  type ReadOptions,
} from "ag-psd";
import type {
  PhotoshopDocumentInfo,
  PhotoshopFormat,
  PhotoshopLayerInfo,
  PhotoshopMetadata,
  PhotoshopParseResult,
  PhotoshopPreviewResult,
  PhotoshopLayerPreviewResult,
} from "./photoshopTypes";

/** Maximum long-side dimension for decoded previews (composite + layers). */
export const MAX_PREVIEW_DIMENSION = 2048;

/**
 * Memory limit handed to ag-psd. 100MB files can decompress to several
 * hundred MB; 1GB leaves headroom for one bounded preview at a time while
 * protecting the browser tab from multi-GB allocations.
 */
const TOTAL_MEMORY_LIMIT = 1024 * 1024 * 1024;

/** Color mode names as recorded in the PSD/PSB header. */
const COLOR_MODES: Record<number, string> = {
  0: "Bitmap",
  1: "Grayscale",
  2: "Indexed",
  3: "RGB",
  4: "CMYK",
  7: "Multichannel",
  8: "Duotone",
  9: "Lab",
};

let canvasInitialized = false;

/**
 * Initialize ag-psd's canvas factory with OffscreenCanvas. In a worker
 * there is no DOM; OffscreenCanvas is the supported way to rasterize.
 * Falls back silently when OffscreenCanvas is unavailable — previews
 * are then reported as unavailable rather than crashing the parse.
 */
function ensureCanvas(): boolean {
  if (canvasInitialized) return typeof OffscreenCanvas !== "undefined";
  if (typeof OffscreenCanvas !== "undefined") {
    // ag-psd's declaration types the canvas factory as returning an
    // HTMLCanvasElement, but its runtime only uses getContext/width/height —
    // OffscreenCanvas is the supported canvas inside a worker (this is the
    // exact pattern from ag-psd's own Web Worker documentation). Cast through
    // unknown to satisfy the declaration without weakening type safety
    // anywhere else.
    const createOffscreenCanvas = ((width: number, height: number) =>
      new OffscreenCanvas(width, height)) as unknown as Parameters<
      typeof initializeCanvas
    >[0];
    initializeCanvas(createOffscreenCanvas);
    canvasInitialized = true;
    return true;
  }
  return false;
}

/** Assign stable hierarchical ids to layers (depth-first). */
function assignLayerIds(layers: Layer[], prefix = "layer"): void {
  layers.forEach((layer, index) => {
    const id = prefix === "layer" ? String(index) : `${prefix}-${index}`;
    (layer as Layer & { __viewerId?: string }).__viewerId = id;
    if (layer.children?.length) {
      assignLayerIds(layer.children, id);
    }
  });
}

/** Find a layer by its assigned viewer id. */
function findLayerById(
  layers: Layer[],
  layerId: string,
): (Layer & { __viewerId?: string }) | null {
  for (const layer of layers) {
    const withId = layer as Layer & { __viewerId?: string };
    if (withId.__viewerId === layerId) return withId;
    if (layer.children?.length) {
      const found = findLayerById(layer.children, layerId);
      if (found) return found;
    }
  }
  return null;
}

/** Normalize the layer tree (structure only — no pixel data). */
function normalizeLayers(layers: Layer[]): PhotoshopLayerInfo[] {
  return layers.map((layer) => {
    const info: PhotoshopLayerInfo = {
      id: (layer as Layer & { __viewerId?: string }).__viewerId ?? "",
      name: layer.name ?? "",
      type: layer.children?.length ? "group" : "layer",
      hidden: !!layer.hidden,
      opacity: typeof layer.opacity === "number" ? layer.opacity : 1,
      blendMode: layer.blendMode ?? "normal",
      clipping: !!layer.clipping,
      left: layer.left ?? 0,
      top: layer.top ?? 0,
      right: layer.right ?? 0,
      bottom: layer.bottom ?? 0,
      isText: !!layer.text,
      isSmartObject: !!layer.placedLayer,
      hasMask: !!layer.mask,
    };
    if (layer.children?.length) {
      info.children = normalizeLayers(layer.children);
    }
    return info;
  });
}

/** Count all layers in the tree (including nested group children). */
function countLayers(layers: PhotoshopLayerInfo[]): number {
  return layers.reduce(
    (sum, layer) =>
      sum + 1 + (layer.children ? countLayers(layer.children) : 0),
    0,
  );
}

/** Extract supported document-level metadata. */
function extractMetadata(psd: Psd): PhotoshopMetadata {
  const resources = psd.imageResources ?? {};
  const metadata: PhotoshopMetadata = {};

  const resolution = resources.resolutionInfo;
  if (resolution) {
    metadata.horizontalResolution = resolution.horizontalResolution;
    metadata.verticalResolution = resolution.verticalResolution;
  }

  const versionInfo = resources.versionInfo;
  if (versionInfo) {
    metadata.writerName = versionInfo.writerName;
    metadata.readerName = versionInfo.readerName;
    metadata.hasRealMergedData = versionInfo.hasRealMergedData;
  }

  const guides = resources.gridAndGuidesInformation?.guides;
  if (Array.isArray(guides) && guides.length > 0) {
    metadata.guides = guides.slice(0, 64).map((g) => ({
      location: g.location,
      direction: g.direction,
    }));
  }

  const xmp = resources.xmpMetadata;
  if (typeof xmp === "string") {
    const match = xmp.match(/<xmp:CreatorTool>([^<]+)<\/xmp:CreatorTool>/);
    if (match?.[1]) {
      metadata.creatorTool = match[1].slice(0, 120);
    }
  }

  return metadata;
}

/** Compute bounded preview dimensions for a source image. */
export function computePreviewSize(
  width: number,
  height: number,
  maxDimension = MAX_PREVIEW_DIMENSION,
): { width: number; height: number; downscaled: boolean } {
  if (width <= 0 || height <= 0) {
    return { width: 0, height: 0, downscaled: false };
  }
  const longest = Math.max(width, height);
  if (longest <= maxDimension) {
    return { width, height, downscaled: false };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    downscaled: true,
  };
}

/** Encode an ImageData-like buffer to PNG bytes via OffscreenCanvas. */
async function encodePng(
  imageData: PixelData,
  targetWidth: number,
  targetHeight: number,
): Promise<Uint8Array> {
  const source = new OffscreenCanvas(imageData.width, imageData.height);
  const srcCtx = source.getContext("2d");
  if (!srcCtx)
    throw new Error("Failed to acquire 2D context for preview encoding.");
  // Normalize to a fresh 8-bit ArrayBuffer-backed RGBA array: the ImageData
  // constructor requires an 8-bit ArrayBuffer backing store. Higher bit
  // depths (16-bit integer, 32-bit float composites) are down-converted by
  // taking the high byte of each sample.
  const pixelCopy = new Uint8ClampedArray(imageData.data.length);
  if (imageData.data instanceof Uint16Array) {
    for (let i = 0; i < imageData.data.length; i++) {
      pixelCopy[i] = imageData.data[i] >> 8;
    }
  } else if (imageData.data instanceof Float32Array) {
    for (let i = 0; i < imageData.data.length; i++) {
      pixelCopy[i] = imageData.data[i] * 255;
    }
  } else {
    pixelCopy.set(imageData.data);
  }
  const srcData = new ImageData(pixelCopy, imageData.width, imageData.height);
  srcCtx.putImageData(srcData, 0, 0);

  // Downscale into the bounded target canvas when needed.
  let output = source;
  if (targetWidth !== imageData.width || targetHeight !== imageData.height) {
    output = new OffscreenCanvas(targetWidth, targetHeight);
    const outCtx = output.getContext("2d");
    if (!outCtx)
      throw new Error("Failed to acquire 2D context for preview scaling.");
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = "high";
    outCtx.drawImage(source, 0, 0, targetWidth, targetHeight);
  }

  const blob = await output.convertToBlob({ type: "image/png" });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  // Release the canvases promptly.
  source.width = 0;
  source.height = 0;
  if (output !== source) {
    output.width = 0;
    output.height = 0;
  }
  return bytes;
}

/** Read options shared by every parse in this adapter. */
function baseReadOptions(): ReadOptions {
  return {
    // Production-safety: do not decode any bitmaps during parse.
    useRawData: true,
    useRawThumbnail: true,
    // Cap internal decode allocations.
    totalMemoryLimit: TOTAL_MEMORY_LIMIT,
    // Never throw on unimplemented optional features — skip them instead.
    throwForMissingFeatures: false,
    logMissingFeatures: false,
  };
}

/**
 * Parse a PSD/PSB buffer into the normalized document result.
 * The composite preview is decoded once (bounded) and returned as PNG bytes.
 */
export async function parsePhotoshopDocument(
  format: PhotoshopFormat,
  buffer: ArrayBuffer,
  onProgress?: (stage: string, percent: number) => void,
): Promise<PhotoshopParseResult> {
  onProgress?.("reading-header", 5);

  const hasCanvas = ensureCanvas();

  onProgress?.("parsing-structure", 20);
  const psd = readPsd(buffer, baseReadOptions());

  onProgress?.("normalizing-layers", 45);
  const children = psd.children ?? [];
  assignLayerIds(children);
  const layers = normalizeLayers(children);

  const document: PhotoshopDocumentInfo = {
    format,
    width: psd.width,
    height: psd.height,
    channels: psd.channels ?? 3,
    bitDepth: psd.bitsPerChannel ?? 8,
    colorMode: COLOR_MODES[psd.colorMode ?? 3] ?? `Unknown (${psd.colorMode})`,
    layerCount: countLayers(layers),
    compositeAvailable: false,
  };

  const metadata = extractMetadata(psd);

  // Thumbnail dimensions, when a raw thumbnail resource exists.
  const thumbRaw = (psd.imageResources as Record<string, unknown> | undefined)
    ?.thumbnailRaw as { width?: number; height?: number } | undefined;
  if (thumbRaw?.width && thumbRaw?.height) {
    metadata.thumbnailWidth = thumbRaw.width;
    metadata.thumbnailHeight = thumbRaw.height;
  }

  // Decode the composite preview (bounded) when a canvas is available.
  let preview: PhotoshopPreviewResult | null = null;
  if (hasCanvas) {
    try {
      onProgress?.("decoding-preview", 60);
      const composite = getCompositeImageData(psd);
      if (composite && composite.width > 0 && composite.height > 0) {
        const size = computePreviewSize(composite.width, composite.height);
        if (size.width > 0 && size.height > 0) {
          const png = await encodePng(composite, size.width, size.height);
          preview = {
            data: png,
            width: size.width,
            height: size.height,
            downscaled: size.downscaled,
          };
          document.compositeAvailable = true;
        }
      }
    } catch {
      // Preview is optional — the dashboard renders without it.
      preview = null;
    }
  }

  onProgress?.("finalizing", 90);
  return { document, layers, metadata, preview };
}

/**
 * Lazily decode a single layer's pixels (bounded) on demand.
 * Only one layer is decoded per request; nothing is retained between calls.
 */
export async function decodeLayerPreview(
  format: PhotoshopFormat,
  buffer: ArrayBuffer,
  layerId: string,
): Promise<PhotoshopLayerPreviewResult> {
  void format; // the parser detects PSD vs PSB from the header itself
  if (!ensureCanvas()) {
    throw new Error("Layer previews require OffscreenCanvas support.");
  }

  const psd = readPsd(buffer, baseReadOptions());
  const children = psd.children ?? [];
  assignLayerIds(children);
  const layer = findLayerById(children, layerId);
  if (!layer) {
    throw new Error(`Layer "${layerId}" was not found in the document.`);
  }

  const imageData = getLayerImageData(layer);
  if (!imageData || imageData.width <= 0 || imageData.height <= 0) {
    throw new Error("This layer does not contain decodable pixel data.");
  }

  const size = computePreviewSize(imageData.width, imageData.height);
  if (size.width <= 0 || size.height <= 0) {
    throw new Error("This layer is too large to preview safely.");
  }

  const png = await encodePng(imageData, size.width, size.height);
  return {
    layerId,
    data: png,
    width: size.width,
    height: size.height,
  };
}
