/**
 * Photoshop document (PSD + PSB) parsing Web Worker.
 *
 * Handles all expensive Photoshop operations off the main UI thread:
 *  - structural validation beyond the lightweight client checks
 *  - document structure + layer tree parsing (no bitmap decode)
 *  - bounded composite preview extraction
 *  - lazy per-layer pixel decoding on demand
 *
 * The ag-psd parser is dynamically imported only when a file actually
 * arrives, so the worker stays cheap until needed. ag-psd is pure
 * TypeScript/JavaScript (no WASM, no nested workers), so it bundles
 * cleanly into this single worker graph.
 *
 * File contents never leave the browser. No network requests are made.
 */

import type {
  PhotoshopWorkerRequest,
  PhotoshopWorkerResponse,
} from "../lib/photoshop/photoshopTypes";
import { validatePhotoshopHeader } from "../lib/photoshop/photoshopValidation";

function post(message: PhotoshopWorkerResponse, transfer?: Transferable[]) {
  // Cast to Worker: the DOM lib types `self` as Window, whose postMessage
  // overload does not accept a transfer list.
  const ctx = self as unknown as Worker;
  if (transfer && transfer.length > 0) {
    ctx.postMessage(message, transfer);
  } else {
    ctx.postMessage(message);
  }
}

self.onmessage = async (e: MessageEvent<PhotoshopWorkerRequest>) => {
  const msg = e.data;

  if (msg.type === "close") {
    post({ type: "closed" });
    return;
  }

  const { format, buffer } = msg;

  try {
    if (buffer.byteLength === 0) {
      post({
        type: "error",
        errorCode: "PHOTOSHOP_INVALID_SIGNATURE",
        message: "The file is empty.",
      });
      return;
    }

    // Structural validation: distinguish real Photoshop documents from
    // renamed/generic files, and PSD (version 1) from PSB (version 2).
    const validation = validatePhotoshopHeader(buffer, format);
    if (!validation.ok) {
      post({
        type: "error",
        errorCode: "PHOTOSHOP_INVALID_SIGNATURE",
        message:
          validation.reason ??
          "This file does not appear to be a valid Photoshop document.",
      });
      return;
    }

    // Lazy-load the parser adapter so ag-psd only enters the worker graph
    // when a file actually arrives.
    const parser = await import("../lib/photoshop/photoshopParser");

    if (msg.type === "parse") {
      const result = await parser.parsePhotoshopDocument(
        format,
        buffer,
        (stage, percent) => post({ type: "progress", stage, percent }),
      );
      // Transfer the preview PNG bytes — avoid a structured-clone copy.
      post(
        { type: "ready", result },
        result.preview ? [result.preview.data.buffer] : undefined,
      );
      return;
    }

    if (msg.type === "decode-layer") {
      const result = await parser.decodeLayerPreview(
        format,
        buffer,
        msg.layerId,
      );
      // Transfer the layer PNG bytes — avoid a structured-clone copy.
      post({ type: "layer-preview", result }, [result.data.buffer]);
      return;
    }
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : String(err ?? "");
    const lower = raw.toLowerCase();
    let errorCode = "PHOTOSHOP_CORRUPT_FILE";
    if (
      lower.includes("memory") ||
      lower.includes("allocation") ||
      lower.includes("too large")
    ) {
      errorCode = "PHOTOSHOP_MEMORY_LIMIT";
    } else if (lower.includes("color mode")) {
      errorCode = "PHOTOSHOP_UNSUPPORTED_COLOR_MODE";
    } else if (lower.includes("version")) {
      errorCode = "PHOTOSHOP_UNSUPPORTED_VERSION";
    } else if (lower.includes("layer")) {
      errorCode = "PHOTOSHOP_LAYER_DECODE_FAILED";
    }
    // Never surface raw parser stack traces to users; the main thread maps
    // errorCode → a clean message and only the safe code reaches telemetry.
    post({ type: "error", errorCode, message: raw.slice(0, 200) });
  }
};
