/**
 * Financial file parsing Web Worker.
 *
 * Dispatches file parsing to the appropriate parser (OFX-family or QIF)
 * based on the format key. Posts progress updates and a final
 * FinancialParseResult back to the main thread.
 *
 * File contents never leave the browser. No network requests are made.
 * No financial data is uploaded.
 */

import type { FinancialParseResult } from "../utils/financial/finTypes";
import { FIN_LIMITS } from "../utils/financial/finTypes";
import { parseOfxFamily } from "../utils/financial/parseOFXFamily";
import { parseQif } from "../utils/financial/parseQIF";
import {
  resolveOfxEncoding,
  resolveQifEncoding,
  decodeBytes,
} from "../utils/financial/resolveEncoding";
import type { QifDateFormat } from "../utils/financial/parseFinancialDate";

interface ParseMessage {
  type: "parse";
  file: File;
  format: "qbo" | "ofx" | "qfx" | "qif";
  encodingOverride?: string;
  qifDateFormat?: QifDateFormat;
}

self.onmessage = async (e: MessageEvent<ParseMessage>) => {
  const { type, file, format, encodingOverride, qifDateFormat } = e.data;
  if (type !== "parse") return;

  const startTime = performance.now();

  try {
    // Size check
    if (file.size > FIN_LIMITS.maxFileSize) {
      self.postMessage({
        status: "error",
        reason: `File is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). The maximum size for financial files is ${FIN_LIMITS.maxFileSize / 1024 / 1024}MB.`,
      });
      return;
    }

    if (file.size === 0) {
      self.postMessage({ status: "error", reason: "The file is empty." });
      return;
    }

    self.postMessage({ phase: "reading", percent: 10 });

    // Read file bytes for encoding detection
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    self.postMessage({ phase: "detecting", percent: 20 });

    let text: string;
    let encoding: string;

    if (format === "qif") {
      encoding = resolveQifEncoding(bytes, (encodingOverride as any) || "auto");
      text = decodeBytes(bytes, encoding);
    } else {
      // OFX-family: read header first for encoding declaration
      const previewText = decodeBytes(bytes, "utf-8");
      const headers = extractOfxHeadersFromPreview(previewText);
      encoding = resolveOfxEncoding(
        bytes,
        headers,
        (encodingOverride as any) || "auto",
      );
      text = decodeBytes(bytes, encoding);
    }

    self.postMessage({ phase: "parsing", percent: 40 });

    let result;
    if (format === "qif") {
      result = parseQif(
        text,
        file.name,
        file.size,
        encoding,
        qifDateFormat || "auto",
      );
    } else {
      result = parseOfxFamily(text, file.name, file.size, encoding);
    }

    self.postMessage({ phase: "normalizing", percent: 70 });
    self.postMessage({ phase: "scanning", percent: 85 });

    const parseTimeMs = performance.now() - startTime;

    const parseResult: FinancialParseResult = {
      document: result.document,
      rawText: truncateRawText(text),
      filename: file.name,
      filesize: file.size,
      hasWarnings: result.warnings.length > 0,
      parseTimeMs,
    };

    self.postMessage({ phase: "finalizing", percent: 95 });
    self.postMessage({ status: "ready", data: parseResult });
  } catch (err: any) {
    self.postMessage({
      status: "error",
      reason:
        err?.message ||
        "An unexpected error occurred while parsing the financial file.",
    });
  }
};

function truncateRawText(text: string): string {
  if (text.length > FIN_LIMITS.maxRawTextLength) {
    return (
      text.substring(0, FIN_LIMITS.maxRawTextLength) +
      "\n\n[... truncated for display ...]"
    );
  }
  return text;
}

function extractOfxHeadersFromPreview(text: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const ofxMatch = text.match(/<OFX\b/i);
  const headerText =
    ofxMatch && ofxMatch.index !== undefined
      ? text.slice(0, ofxMatch.index)
      : text.slice(0, 2048);
  const lines = headerText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toUpperCase();
    const value = line.slice(colonIdx + 1).trim();
    headers[key] = value;
  }
  return headers;
}

export {};
