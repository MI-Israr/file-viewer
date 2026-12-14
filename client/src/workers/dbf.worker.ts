/**
 * DBF parsing Web Worker
 * ----------------------
 * Reads a .dbf file (and optional .dbt / .fpt / .cpg companion files)
 * entirely inside the browser, then posts a DbfParseResult back to the
 * main thread. File contents never leave the browser.
 *
 * Messages in:
 *  { type: "parse", dbf: File, dbt?: File|null, fpt?: File|null, cpg?: File|null, encoding?: string }
 *  { type: "redecode", result: DbfParseResult, dbfBytes: ArrayBuffer, encoding: string, memoBytes?: ArrayBuffer|null, memoType?: "dbt"|"fpt"|null }
 *
 * Messages out:
 *  { phase: "reading"|"parsing", percent }
 *  { status: "ready", data: DbfParseResult }
 *  { status: "error", reason }
 */

import {
  parseHeader,
  parseFields,
  parseRecords,
  validateDbf,
  resolveEncoding,
  DbtMemoResolver,
  FptMemoResolver,
  type DbfParseResult,
  type MemoResolver,
} from "../utils/dbfUtils";

interface ParseMessage {
  type: "parse";
  dbf: File;
  dbt: File | null;
  fpt: File | null;
  cpg: File | null;
  encoding: string;
}

interface RedecodeMessage {
  type: "redecode";
  dbfBytes: ArrayBuffer;
  memoBytes: ArrayBuffer | null;
  memoType: "dbt" | "fpt" | null;
  encoding: string;
  cpgText: string | null;
}

type IncomingMessage = ParseMessage | RedecodeMessage;

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data as IncomingMessage;
  if (msg.type === "parse") {
    await handleParse(msg);
  } else if (msg.type === "redecode") {
    handleRedecode(msg);
  }
};

async function handleParse(msg: ParseMessage) {
  const { dbf, dbt, fpt, cpg, encoding } = msg;
  try {
    (self as any).postMessage({ phase: "reading", percent: 5 });

    const dbfBuffer = await dbf.arrayBuffer();
    (self as any).postMessage({ phase: "reading", percent: 25 });

    // Validate structure
    const validationError = validateDbf(dbfBuffer);
    if (validationError) {
      (self as any).postMessage({
        status: "error",
        reason: validationError,
      });
      return;
    }

    // Read CPG companion if present
    let cpgText: string | null = null;
    if (cpg) {
      try {
        const cpgBuf = await cpg.arrayBuffer();
        cpgText = new TextDecoder("ascii")
          .decode(new Uint8Array(cpgBuf))
          .trim();
      } catch {
        cpgText = null;
      }
    }

    // Read memo companion if present
    let memoBytes: ArrayBuffer | null = null;
    let memoType: "dbt" | "fpt" | null = null;
    if (dbt) {
      memoBytes = await dbt.arrayBuffer();
      memoType = "dbt";
    } else if (fpt) {
      memoBytes = await fpt.arrayBuffer();
      memoType = "fpt";
    }

    (self as any).postMessage({ phase: "parsing", percent: 35 });

    const result = parseDbfBytes(
      dbfBuffer,
      memoBytes,
      memoType,
      encoding,
      cpgText,
      (p) => {
        // Map 35..95 range to parsing progress
        const percent = 35 + Math.floor(p * 0.6);
        (self as any).postMessage({ phase: "parsing", percent });
      },
    );

    (self as any).postMessage({ phase: "parsing", percent: 100 });
    (self as any).postMessage({ status: "ready", data: result });
  } catch (err: any) {
    (self as any).postMessage({
      status: "error",
      reason: err?.message || "An error occurred while parsing the DBF file.",
    });
  }
}

function handleRedecode(msg: RedecodeMessage) {
  try {
    const result = parseDbfBytes(
      msg.dbfBytes,
      msg.memoBytes,
      msg.memoType,
      msg.encoding,
      msg.cpgText,
      null,
    );
    (self as any).postMessage({
      status: "ready",
      data: result,
      redecode: true,
    });
  } catch (err: any) {
    (self as any).postMessage({
      status: "error",
      reason: err?.message || "Failed to re-decode with the selected encoding.",
    });
  }
}

function parseDbfBytes(
  dbfBuffer: ArrayBuffer,
  memoBytes: ArrayBuffer | null,
  memoType: "dbt" | "fpt" | null,
  userEncoding: string,
  cpgText: string | null,
  onProgress: ((p: number) => void) | null,
): DbfParseResult {
  const start = Date.now();
  const view = new DataView(dbfBuffer);

  const { header, warnings } = parseHeader(view);
  const fields = parseFields(view, header, warnings);

  // Resolve encoding
  const effectiveEncoding = resolveEncoding(
    header.languageDriver,
    cpgText,
    userEncoding,
  );

  // Build memo resolver if a companion file was provided
  let memoResolver: MemoResolver | null = null;
  if (memoBytes && memoType === "dbt") {
    memoResolver = new DbtMemoResolver(memoBytes, effectiveEncoding);
  } else if (memoBytes && memoType === "fpt") {
    memoResolver = new FptMemoResolver(memoBytes, effectiveEncoding);
  }

  // Warn if memo fields exist but no companion was provided
  const hasMemoField = fields.some((f) => f.needsMemo);
  if (hasMemoField && !memoResolver) {
    warnings.push({
      code: "missing_memo_file",
      message:
        "This table contains memo fields, but the companion memo file is missing. Memo values will show “Memo file required”.",
    });
  }

  const { records, deletedCount, activeCount } = parseRecords(
    view,
    header,
    fields,
    effectiveEncoding,
    memoResolver,
    warnings,
    onProgress ?? undefined,
  );

  return {
    header,
    fields,
    records,
    deletedCount,
    activeCount,
    parsedCount: records.length,
    warnings,
    parseTimeMs: Date.now() - start,
    encoding: effectiveEncoding,
    memoProvided: memoResolver !== null,
    memoType,
  };
}
