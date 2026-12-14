/**
 * FIT file parsing Web Worker
 * ------------------------------------
 * - Reads the FIT binary file via File.arrayBuffer()
 * - Validates the FIT header signature before parsing
 * - Parses using the fit-file-parser library inside the worker
 * - Normalizes the output into a clean FitDocument
 * - Posts progress updates and a final FitDocument
 *
 * Privacy: file contents never leave the browser. The worker only posts
 * normalized data back — never raw file bytes, GPS coordinates to any
 * external service, or activity metrics to analytics.
 */

import { parseFitBuffer, loadFitParser } from "@/utils/fit/fitParser";
import { detectFitHeader } from "@/utils/fit/fitHeader";
import type { FitDocument } from "@/utils/fit/types";

interface IncomingMessage {
  type: "parse";
  file: File;
}

self.onmessage = async (e: MessageEvent<IncomingMessage>) => {
  const { type, file } = e.data;
  if (type !== "parse" || !file) {
    postMessage({ status: "error", reason: "Invalid message." });
    return;
  }

  try {
    postMessage({ phase: "reading", percent: 10 });

    // Read the file as an ArrayBuffer
    let buffer: ArrayBuffer;
    try {
      buffer = await file.arrayBuffer();
    } catch {
      // Fallback for older browsers
      buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsArrayBuffer(file);
      });
    }

    postMessage({ phase: "detecting", percent: 20 });

    // Validate the FIT header before attempting to parse
    const header = detectFitHeader(buffer);
    if (!header.valid) {
      postMessage({
        status: "error",
        reason:
          "This file does not appear to be a valid FIT file. The FIT header signature '.FIT' was not found.",
      });
      return;
    }

    // Check for truncated files: declared data size + header + CRC should
    // not exceed the actual file size. We allow some tolerance.
    const expectedSize =
      header.dataSize + header.headerSize + (header.hasCrc ? 2 : 0);
    if (expectedSize > buffer.byteLength + 4) {
      // The file is significantly smaller than the header declares
      postMessage({
        status: "error",
        reason:
          "This FIT file appears to be truncated. The file size is smaller than the data size declared in the header.",
      });
      return;
    }

    postMessage({ phase: "parsing", percent: 40 });

    let result: FitDocument;
    try {
      // Load the heavy fit-file-parser (~460KB generated Garmin profile)
      // lazily, only when a FIT file actually needs to be parsed. This
      // keeps the parser out of the build's module graph for every other
      // viewer route.
      const ParserCtor = await loadFitParser();
      result = parseFitBuffer(buffer, file.size, ParserCtor);
    } catch (err) {
      postMessage({
        status: "error",
        reason:
          err instanceof Error
            ? err.message
            : "Failed to parse the FIT file. It may be corrupt or use an unsupported FIT protocol version.",
      });
      return;
    }

    postMessage({ phase: "normalizing", percent: 80 });

    // Check if we got any useful data
    const hasData =
      result.sessions.length > 0 ||
      result.laps.length > 0 ||
      result.records.length > 0 ||
      result.events.length > 0 ||
      result.devices.length > 0;

    if (!hasData && result.warnings.length === 0) {
      postMessage({
        status: "error",
        reason:
          "The FIT file was parsed but no activity, session, lap, or record messages were found. This may not be an activity file.",
      });
      return;
    }

    postMessage({ phase: "finalizing", percent: 95 });

    postMessage({ status: "ready", data: result });
  } catch (err) {
    postMessage({
      status: "error",
      reason:
        err instanceof Error
          ? `An unexpected error occurred while processing the FIT file: ${err.message}`
          : "An unexpected error occurred while processing the FIT file.",
    });
  }
};
