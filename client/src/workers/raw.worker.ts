/**
 * RAW image decoding Web Worker.
 *
 * Handles all expensive RAW operations off the main UI thread:
 *  - structural validation beyond lightweight client checks
 *  - metadata extraction
 *  - embedded preview extraction (fast path)
 *  - full RAW decoding / demosaicing / processing
 *
 * The heavy libraw-wasm decoder is dynamically imported only when a file
 * actually arrives, so the worker stays cheap until needed.
 *
 * File contents never leave the browser. No network requests are made.
 */

import type { RawWorkerRequest, RawWorkerResponse } from "../lib/raw/rawTypes";
import { validateRawHeader } from "../lib/raw/rawValidation";
import {
  inspectRaw,
  extractPreview,
  renderRaw,
  mapDecoderError,
} from "../lib/raw/rawDecoder";

function post(message: RawWorkerResponse, transfer?: Transferable[]) {
  // Cast to Worker: the DOM lib types `self` as Window, whose postMessage
  // overload does not accept a transfer list.
  const ctx = self as unknown as Worker;
  if (transfer && transfer.length > 0) {
    ctx.postMessage(message, transfer);
  } else {
    ctx.postMessage(message);
  }
}

self.onmessage = async (e: MessageEvent<RawWorkerRequest>) => {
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
        errorCode: "RAW_INVALID_SIGNATURE",
        message: "The file is empty.",
      });
      return;
    }

    // Structural validation: distinguish real RAW from renamed/generic files.
    const validation = validateRawHeader(buffer, format);
    if (!validation.ok) {
      post({
        type: "error",
        errorCode: "RAW_INVALID_SIGNATURE",
        message: validation.reason,
      });
      return;
    }

    if (msg.type === "inspect") {
      const result = await inspectRaw(format, buffer, (stage, percent) =>
        post({ type: "progress", stage, percent }),
      );
      post({ type: "metadata", result });
      return;
    }

    if (msg.type === "preview") {
      const result = await extractPreview(format, buffer, (stage, percent) =>
        post({ type: "progress", stage, percent }),
      );
      if (!result) {
        post({
          type: "error",
          errorCode: "RAW_PREVIEW_UNAVAILABLE",
          message: "This file does not contain an embedded preview image.",
        });
        return;
      }
      // Transfer the preview bytes — avoid a structured-clone copy.
      post({ type: "preview", result }, [result.data.buffer]);
      return;
    }

    if (msg.type === "render") {
      const result = await renderRaw(
        format,
        buffer,
        msg.options ?? {},
        (stage, percent) => post({ type: "progress", stage, percent }),
      );
      // Transfer the pixel buffer — avoid a structured-clone copy.
      post({ type: "rendered", result }, [result.data.buffer]);
      return;
    }
  } catch (err: unknown) {
    const errorCode = mapDecoderError(err);
    const raw = err instanceof Error ? err.message : String(err ?? "");
    // Never surface raw decoder stack traces to users; the main thread maps
    // errorCode → a clean message and only the safe code reaches telemetry.
    post({ type: "error", errorCode, message: raw.slice(0, 200) });
  }
};
