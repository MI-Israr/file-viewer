/* ------------------------------------------------------------------ */
/*  IPYNB Parser Web Worker                                            */
/*  Parses notebook JSON off the main thread.                          */
/*  File contents never leave the browser.                             */
/* ------------------------------------------------------------------ */

import { parseNotebook } from "../utils/parseNotebook";
import type {
  IpynbParseResult,
  IpynbWorkerError,
  IpynbWorkerProgress,
} from "../types";
import { HARD_MAX_FILE_SIZE_BYTES } from "../constants";

interface ParseMessage {
  type: "parse";
  file: File;
  fileName?: string;
}

interface ParseTextMessage {
  type: "parseText";
  text: string;
  fileName?: string;
}

type WorkerMessage = ParseMessage | ParseTextMessage;

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const msg = e.data;
  if (msg.type === "parse") {
    parseFile(msg.file, msg.fileName || msg.file.name);
  } else if (msg.type === "parseText") {
    parseText(msg.text, msg.fileName || "notebook.ipynb");
  }
};

async function parseFile(file: File, fileName: string) {
  const startTime = performance.now();

  // Hard size check
  if (file.size > HARD_MAX_FILE_SIZE_BYTES) {
    const err: IpynbWorkerError = {
      status: "error",
      reason: `File is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). The maximum supported size is ${HARD_MAX_FILE_SIZE_BYTES / 1024 / 1024}MB. For very large notebooks, consider using a desktop notebook application.`,
    };
    (self as any).postMessage(err);
    return;
  }

  try {
    sendProgress("reading", 10);

    // Read file as text
    const text = await file.text();
    sendProgress("parsing", 40);

    parseTextInternal(text, fileName, file.size, startTime);
  } catch (err: any) {
    const error: IpynbWorkerError = {
      status: "error",
      reason:
        err?.message ||
        "Your browser does not have enough available memory to process this notebook.",
    };
    (self as any).postMessage(error);
  }
}

function parseText(text: string, fileName: string) {
  const startTime = performance.now();
  const size = new Blob([text]).size;
  parseTextInternal(text, fileName, size, startTime);
}

function parseTextInternal(
  text: string,
  fileName: string,
  fileSize: number,
  startTime: number,
) {
  try {
    sendProgress("parsing", 50);

    // Parse and validate the notebook
    const notebook = parseNotebook(text);

    sendProgress("normalizing", 80);

    // Compute summary statistics
    const summary = computeSummary(notebook, fileName, fileSize, startTime);

    sendProgress("validating", 95);

    const result: IpynbParseResult = {
      notebook,
      summary,
    };

    (self as any).postMessage({ status: "ready", data: result });
  } catch (err: any) {
    const error: IpynbWorkerError = {
      status: "error",
      reason: err?.message || "Failed to parse the notebook.",
    };
    (self as any).postMessage(error);
  }
}

function sendProgress(phase: IpynbWorkerProgress["phase"], percent: number) {
  const progress: IpynbWorkerProgress = { phase, percent };
  (self as any).postMessage(progress);
}

function computeSummary(
  notebook: {
    nbformat: number;
    nbformat_minor: number;
    metadata: any;
    cells: any[];
    warnings: string[];
  },
  fileName: string,
  fileSize: number,
  startTime: number,
) {
  let markdownCells = 0;
  let codeCells = 0;
  let rawCells = 0;
  let cellsWithOutputs = 0;
  let totalOutputs = 0;
  let cellsWithErrors = 0;
  let embeddedImageCount = 0;

  const imageMimes = ["image/png", "image/jpeg", "image/gif", "image/webp"];

  for (const cell of notebook.cells) {
    if (cell.cell_type === "markdown") markdownCells++;
    else if (cell.cell_type === "code") {
      codeCells++;
      if (cell.outputs && cell.outputs.length > 0) {
        cellsWithOutputs++;
        totalOutputs += cell.outputs.length;
        for (const out of cell.outputs) {
          if (out.output_type === "error") cellsWithErrors++;
          if (out.data) {
            for (const mime of imageMimes) {
              if (out.data[mime]) embeddedImageCount++;
            }
          }
        }
      }
    } else if (cell.cell_type === "raw") {
      rawCells++;
    }
  }

  const kernelName = notebook.metadata?.kernelspec?.name || "Not specified";
  const language =
    notebook.metadata?.language_info?.name ||
    notebook.metadata?.kernelspec?.language ||
    "Unknown";
  const languageVersion =
    notebook.metadata?.language_info?.version || "Not available";

  return {
    fileName,
    fileSize,
    nbformat: notebook.nbformat,
    nbformatMinor: notebook.nbformat_minor,
    kernelName,
    language,
    languageVersion,
    totalCells: notebook.cells.length,
    markdownCells,
    codeCells,
    rawCells,
    cellsWithOutputs,
    totalOutputs,
    cellsWithErrors,
    embeddedImageCount,
    warnings: notebook.warnings,
    processingTimeMs: Math.round(performance.now() - startTime),
  };
}
