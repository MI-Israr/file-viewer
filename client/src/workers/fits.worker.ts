/**
 * FITS file parsing Web Worker
 * ------------------------------------
 * - Reads the FITS binary file via File.arrayBuffer()
 * - Validates the FITS header (SIMPLE = T) before parsing
 * - Parses all HDU headers and metadata into a normalized FitsDocument
 * - On demand, decodes image planes and table rows
 *
 * Privacy: file contents never leave the browser. The worker only posts
 * normalized data back — never raw file bytes, coordinates, or metadata
 * to any external service or analytics.
 */

import {
  parseFitsDocument,
  decodeImageData,
  decodeTableData,
  isLikelyFits,
} from "@/utils/fits/fitsParser";
import type {
  FitsDocument,
  FitsImageData,
  FitsTableData,
} from "@/utils/fits/types";

interface IncomingMessage {
  type: "parse" | "decodeImage" | "decodeTable";
  file?: File;
  buffer?: ArrayBuffer;
  hduIndex?: number;
  sliceIndex?: number;
  maxDimension?: number;
  offset?: number;
  limit?: number;
}

// Keep the parsed buffer for on-demand decoding
let storedBuffer: ArrayBuffer | null = null;
let storedDocument: FitsDocument | null = null;

self.onmessage = async (e: MessageEvent<IncomingMessage>) => {
  const { type } = e.data;

  if (type === "parse") {
    await handleParse(e.data);
  } else if (type === "decodeImage") {
    handleDecodeImage(e.data);
  } else if (type === "decodeTable") {
    handleDecodeTable(e.data);
  } else {
    postMessage({ status: "error", reason: "Invalid message type." });
  }
};

async function handleParse(data: IncomingMessage) {
  const file = data.file;
  if (!file) {
    postMessage({ status: "error", reason: "No file provided." });
    return;
  }

  try {
    postMessage({ phase: "reading", percent: 10 });

    let buffer: ArrayBuffer;
    try {
      buffer = await file.arrayBuffer();
    } catch {
      buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsArrayBuffer(file);
      });
    }

    postMessage({ phase: "detecting", percent: 20 });

    // Validate FITS header
    if (!isLikelyFits(buffer)) {
      postMessage({
        status: "error",
        reason:
          "This file does not appear to be a valid FITS file. The primary header must begin with 'SIMPLE  = T'. If this is a Garmin .FIT activity file, please use the FIT Viewer instead.",
      });
      return;
    }

    postMessage({ phase: "parsing", percent: 40 });

    let result: FitsDocument;
    try {
      result = parseFitsDocument(buffer, file.size);
    } catch (err) {
      postMessage({
        status: "error",
        reason:
          err instanceof Error
            ? `Failed to parse the FITS file: ${err.message}`
            : "Failed to parse the FITS file. It may be corrupt or use an unsupported format.",
      });
      return;
    }

    postMessage({ phase: "normalizing", percent: 80 });

    if (result.hdus.length === 0) {
      postMessage({
        status: "error",
        reason:
          "No valid HDUs were found in this FITS file. The file may be empty or corrupt.",
      });
      return;
    }

    // Store buffer and document for on-demand decoding
    storedBuffer = buffer;
    storedDocument = result;

    postMessage({ phase: "finalizing", percent: 95 });
    postMessage({ status: "ready", data: result });
  } catch (err) {
    postMessage({
      status: "error",
      reason:
        err instanceof Error
          ? `An unexpected error occurred while processing the FITS file: ${err.message}`
          : "An unexpected error occurred while processing the FITS file.",
    });
  }
}

function handleDecodeImage(data: IncomingMessage) {
  if (!storedBuffer || !storedDocument) {
    postMessage({ status: "error", reason: "No FITS file loaded." });
    return;
  }

  const hduIndex = data.hduIndex ?? 0;
  const sliceIndex = data.sliceIndex ?? 0;
  const maxDimension = data.maxDimension ?? 2048;

  const hdu = storedDocument.hdus.find((h) => h.index === hduIndex);
  if (!hdu || !hdu.imageMetadata || !hdu.imageMetadata.hasData) {
    postMessage({ status: "error", reason: "Selected HDU has no image data." });
    return;
  }

  try {
    const imageData = decodeImageData(
      storedBuffer,
      hdu,
      sliceIndex,
      maxDimension,
    );
    if (!imageData) {
      postMessage({ status: "error", reason: "Failed to decode image data." });
      return;
    }

    // Transfer the Float32Array's buffer for efficiency
    const transferable: Transferable[] = [imageData.pixels.buffer];
    (postMessage as (msg: unknown, transfer?: Transferable[]) => void)(
      { status: "imageReady", data: imageData },
      transferable,
    );
  } catch (err) {
    postMessage({
      status: "error",
      reason:
        err instanceof Error
          ? `Failed to decode image: ${err.message}`
          : "Failed to decode image data.",
    });
  }
}

function handleDecodeTable(data: IncomingMessage) {
  if (!storedBuffer || !storedDocument) {
    postMessage({ status: "error", reason: "No FITS file loaded." });
    return;
  }

  const hduIndex = data.hduIndex ?? 0;
  const offset = data.offset ?? 0;
  const limit = data.limit ?? 50;

  const hdu = storedDocument.hdus.find((h) => h.index === hduIndex);
  if (!hdu || !hdu.tableMetadata) {
    postMessage({ status: "error", reason: "Selected HDU has no table data." });
    return;
  }

  try {
    const tableData = decodeTableData(storedBuffer, hdu, offset, limit);
    if (!tableData) {
      postMessage({ status: "error", reason: "Failed to decode table data." });
      return;
    }

    postMessage({ status: "tableReady", data: tableData });
  } catch (err) {
    postMessage({
      status: "error",
      reason:
        err instanceof Error
          ? `Failed to decode table: ${err.message}`
          : "Failed to decode table data.",
    });
  }
}
