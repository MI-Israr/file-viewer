/**
 * JSONL / NDJSON parsing Web Worker
 * ----------------------------------
 * - Reads the file in chunks using File.stream() + TextDecoder (streaming)
 * - Falls back to file.slice() loop when ReadableStream is unavailable
 * - Preserves original source line numbers (1-indexed)
 * - Handles Unix (\n) and Windows (\r\n) line endings
 * - Strips a UTF-8 BOM if present at the start of the file
 * - Parses each non-empty line independently with JSON.parse
 * - Continues parsing after malformed lines (never fails the whole file)
 * - Keeps valid records, invalid line metadata, and counts
 * - Posts progress updates so the main thread can show a progress bar
 *   without freezing the UI
 *
 * Privacy: file contents never leave the browser. The worker only posts
 * parsed record objects and short error metadata back to the main thread.
 */

export interface JsonlValidRecord {
  line: number; // 1-indexed source line number
  recordNumber: number; // 1-indexed among valid records
  value: unknown; // parsed JSON value (object, array, primitive)
  raw: string; // original raw line text (kept for raw view / copy)
}

export interface JsonlInvalidLine {
  line: number; // 1-indexed source line number
  raw: string; // original raw line text
  error: string; // human-readable parser error message
  position?: number; // approximate error position when available
}

export interface JsonlParseResult {
  valid: JsonlValidRecord[];
  invalid: JsonlInvalidLine[];
  totalLines: number;
  emptyLines: number;
  validCount: number;
  invalidCount: number;
  parseTimeMs: number;
  isLikelyJsonArray: boolean; // detected a single JSON array spanning many lines
}

interface BaseMessage {
  type: "parse" | "parseText";
}

interface ParseFileMessage extends BaseMessage {
  type: "parse";
  file: File;
}

interface ParseTextMessage extends BaseMessage {
  type: "parseText";
  text: string;
}

type IncomingMessage = ParseFileMessage | ParseTextMessage;

const CHUNK_SIZE = 1024 * 1024; // 1 MB chunks for fallback slicing
const PROGRESS_INTERVAL = 200; // throttle progress posts (ms)
const MAX_RAW_LINE_PREVIEW = 4000; // cap stored raw line length to bound memory

function truncateRaw(raw: string): string {
  if (raw.length <= MAX_RAW_LINE_PREVIEW) return raw;
  return raw.slice(0, MAX_RAW_LINE_PREVIEW) + "…";
}

/**
 * Attempt to extract an approximate error position from a SyntaxError message.
 * V8 (Chrome/Edge) messages look like:  Unexpected token } in JSON at position 37
 * SpiderMonkey (Firefox):              JSON.parse: expected property name at line 2 column 5 of the JSON data
 * JavaScriptCore (Safari):             mostly lacks position info.
 */
function extractPosition(err: unknown): number | undefined {
  const msg = err instanceof Error ? err.message : String(err);
  const m1 = msg.match(/position\s+(\d+)/i);
  if (m1) return parseInt(m1[1], 10);
  const m2 = msg.match(/column\s+(\d+)/i);
  if (m2) return parseInt(m2[1], 10);
  return undefined;
}

function humanizeError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  // Strip the redundant "JSON.parse: " prefix some engines add
  return msg.replace(/^JSON\.parse:\s*/i, "").trim();
}

/**
 * Core line-by-line parser. Receives an iterable of complete lines (already
 * split on line boundaries) and accumulates valid/invalid records.
 */
function parseLines(
  lines: string[],
  startLine: number,
  acc: {
    valid: JsonlValidRecord[];
    invalid: JsonlInvalidLine[];
    totalLines: number;
    emptyLines: number;
  },
) {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNo = startLine + i;
    acc.totalLines++;

    const trimmed = line.trim();
    if (trimmed === "") {
      acc.emptyLines++;
      continue;
    }

    try {
      const value = JSON.parse(trimmed);
      acc.valid.push({
        line: lineNo,
        recordNumber: acc.valid.length + 1,
        value,
        raw: truncateRaw(line),
      });
    } catch (err) {
      acc.invalid.push({
        line: lineNo,
        raw: truncateRaw(line),
        error: humanizeError(err),
        position: extractPosition(err),
      });
    }
  }
}

/**
 * Heuristic: detect a standard JSON array uploaded as JSONL.
 * If the first non-empty line starts with "[" and the file does not contain
 * a complete JSON array on a single line, flag it so the UI can explain.
 */
function detectJsonArray(
  firstNonEmptyLine: string,
  totalLines: number,
  validCount: number,
): boolean {
  const t = firstNonEmptyLine.trim();
  if (!t.startsWith("[")) return false;
  // A real JSONL file could legitimately have a single line containing an array.
  // Only flag when the array clearly spans multiple lines (i.e. parsing failed).
  if (validCount > 0) return false;
  return totalLines > 1;
}

/**
 * Stream-parse a File using ReadableStream + TextDecoder. Splits on \n while
 * keeping partial lines in a buffer between chunks.
 */
async function parseFileStream(file: File): Promise<JsonlParseResult> {
  const acc = {
    valid: [] as JsonlValidRecord[],
    invalid: [] as JsonlInvalidLine[],
    totalLines: 0,
    emptyLines: 0,
  };
  const startTime = performance.now();
  let firstNonEmptyLine = "";
  let lastProgressPost = 0;

  // @ts-ignore - stream() exists on File in modern browsers
  const stream: ReadableStream<Uint8Array> = file.stream();
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let currentLineNo = 1;
  let bomStripped = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    let text = decoder.decode(value, { stream: true });
    if (!bomStripped) {
      // Strip UTF-8 BOM (U+FEFF) if present at the very start of the file
      if (text.charCodeAt(0) === 0xfeff) {
        text = text.slice(1);
      }
      bomStripped = true;
    }

    buffer += text;

    // Split on \n; keep the last partial segment in buffer
    let idx: number;
    const completeLines: string[] = [];
    while ((idx = buffer.indexOf("\n")) !== -1) {
      completeLines.push(buffer.slice(0, idx));
      buffer = buffer.slice(idx + 1);
    }

    if (completeLines.length > 0) {
      parseLines(completeLines, currentLineNo, acc);
      currentLineNo += completeLines.length;
      if (firstNonEmptyLine === "") {
        const found = completeLines.find((l) => l.trim() !== "");
        if (found) firstNonEmptyLine = found;
      }
    }

    // Throttled progress posts
    const now = performance.now();
    if (now - lastProgressPost > PROGRESS_INTERVAL) {
      lastProgressPost = now;
      postMessage({
        phase: "parsing",
        percent: Math.min(
          95,
          Math.round((acc.totalLines / Math.max(1, file.size / 80)) * 100),
        ),
        validCount: acc.valid.length,
        invalidCount: acc.invalid.length,
      });
    }
  }

  // Flush decoder
  buffer += decoder.decode();
  // Handle any final line without trailing newline
  if (buffer.length > 0) {
    // Normalize \r\n -> already split on \n so trailing \r may remain
    const finalLine = buffer.replace(/\r$/, "");
    if (finalLine !== "") {
      parseLines([finalLine], currentLineNo, acc);
      if (firstNonEmptyLine === "" && finalLine.trim() !== "") {
        firstNonEmptyLine = finalLine;
      }
    }
  }

  const parseTimeMs = Math.round(performance.now() - startTime);
  return {
    valid: acc.valid,
    invalid: acc.invalid,
    totalLines: acc.totalLines,
    emptyLines: acc.emptyLines,
    validCount: acc.valid.length,
    invalidCount: acc.invalid.length,
    parseTimeMs,
    isLikelyJsonArray: detectJsonArray(
      firstNonEmptyLine,
      acc.totalLines,
      acc.valid.length,
    ),
  };
}

/**
 * Fallback parser for browsers without File.stream(): reads the file in
 * fixed-size slices using file.slice(). Because slices may split a line, we
 * detect the last newline in each slice and carry the remainder forward.
 */
async function parseFileFallback(file: File): Promise<JsonlParseResult> {
  const acc = {
    valid: [] as JsonlValidRecord[],
    invalid: [] as JsonlInvalidLine[],
    totalLines: 0,
    emptyLines: 0,
  };
  const startTime = performance.now();
  let firstNonEmptyLine = "";
  let currentLineNo = 1;
  let carry = "";
  let bomStripped = false;
  let offset = 0;

  while (offset < file.size) {
    const end = Math.min(offset + CHUNK_SIZE, file.size);
    const buf = await file.slice(offset, end).arrayBuffer();
    let text = new TextDecoder("utf-8").decode(new Uint8Array(buf));
    if (!bomStripped) {
      if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
      bomStripped = true;
    }

    // If this is not the final slice, trim past the last newline so we don't
    // split a line across chunk boundaries.
    let chunkText = text;
    if (end < file.size) {
      const lastNl = text.lastIndexOf("\n");
      if (lastNl !== -1) {
        chunkText = text.slice(0, lastNl);
        carry += text.slice(lastNl + 1);
      } else {
        // No newline in this chunk — keep it all in carry and continue
        carry += text;
        offset = end;
        continue;
      }
    } else {
      // Final slice — append any carried bytes
      chunkText = carry + text;
      carry = "";
    }

    const lines = chunkText.split("\n");
    parseLines(lines, currentLineNo, acc);
    currentLineNo += lines.length;
    if (firstNonEmptyLine === "") {
      const found = lines.find((l) => l.trim() !== "");
      if (found) firstNonEmptyLine = found;
    }

    offset = end;
    postMessage({
      phase: "parsing",
      percent: Math.min(95, Math.round((end / file.size) * 100)),
      validCount: acc.valid.length,
      invalidCount: acc.invalid.length,
    });
  }

  // Flush any remaining carry (file without trailing newline)
  if (carry.length > 0) {
    parseLines([carry.replace(/\r$/, "")], currentLineNo, acc);
  }

  const parseTimeMs = Math.round(performance.now() - startTime);
  return {
    valid: acc.valid,
    invalid: acc.invalid,
    totalLines: acc.totalLines,
    emptyLines: acc.emptyLines,
    validCount: acc.valid.length,
    invalidCount: acc.invalid.length,
    parseTimeMs,
    isLikelyJsonArray: detectJsonArray(
      firstNonEmptyLine,
      acc.totalLines,
      acc.valid.length,
    ),
  };
}

/**
 * Parse a plain string (pasted JSONL). Same line-by-line logic, no streaming.
 */
function parseText(text: string): JsonlParseResult {
  const acc = {
    valid: [] as JsonlValidRecord[],
    invalid: [] as JsonlInvalidLine[],
    totalLines: 0,
    emptyLines: 0,
  };
  const startTime = performance.now();
  let firstNonEmptyLine = "";

  // Strip BOM if present
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

  // Normalize \r\n to \n so Windows line endings split cleanly
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  parseLines(lines, 1, acc);
  firstNonEmptyLine = lines.find((l) => l.trim() !== "") || "";

  const parseTimeMs = Math.round(performance.now() - startTime);
  return {
    valid: acc.valid,
    invalid: acc.invalid,
    totalLines: acc.totalLines,
    emptyLines: acc.emptyLines,
    validCount: acc.valid.length,
    invalidCount: acc.invalid.length,
    parseTimeMs,
    isLikelyJsonArray: detectJsonArray(
      firstNonEmptyLine,
      acc.totalLines,
      acc.valid.length,
    ),
  };
}

addEventListener("message", async (e: MessageEvent<IncomingMessage>) => {
  const msg = e.data;
  try {
    let result: JsonlParseResult;

    if (msg.type === "parseText") {
      postMessage({ phase: "parsing", percent: 30 });
      result = parseText(msg.text);
      postMessage({ phase: "parsing", percent: 95 });
    } else if (msg.type === "parse") {
      postMessage({ phase: "reading", percent: 5 });
      // Prefer streaming; fall back to slice loop for older browsers
      // @ts-ignore - feature-detect stream()
      if (typeof msg.file.stream === "function") {
        result = await parseFileStream(msg.file);
      } else {
        result = await parseFileFallback(msg.file);
      }
    } else {
      postMessage({ status: "error", reason: "Unknown message type." });
      return;
    }

    postMessage({ phase: "parsing", percent: 100 });
    postMessage({ status: "ready", data: result });
  } catch {
    // Never expose stack traces to the UI
    postMessage({
      status: "error",
      reason:
        "An error occurred while parsing the JSONL file. The file may be too large for available browser memory.",
    });
  }
});
