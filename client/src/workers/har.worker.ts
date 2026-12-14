/**
 * HAR (HTTP Archive) parsing Web Worker
 * ------------------------------------
 * - Reads the entire file via File.text() (HAR is a single JSON object)
 * - Validates the internal HAR structure (not the extension)
 * - Normalizes entries into a flat, UI-friendly structure
 * - Scans for potentially sensitive content
 * - Calculates summary statistics
 * - Posts progress updates and a final HarParseResult
 *
 * Privacy: file contents never leave the browser. The worker only posts
 * normalized entry objects, statistics, and masked privacy findings back.
 */

import {
  validateHAR,
  normalizeEntry,
  calculateStatistics,
  scanSensitiveData,
  type HarFile,
  type NormalizedEntry,
  type HarStatistics,
  type PrivacyFinding,
  type HarWarning,
} from "@/utils/harUtils";

export interface HarParseResult {
  har: HarFile;
  entries: NormalizedEntry[];
  statistics: HarStatistics;
  findings: PrivacyFinding[];
  warnings: HarWarning[];
  parseTimeMs: number;
}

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

  const startTime = performance.now();

  try {
    postMessage({ phase: "reading", percent: 10 });

    // Read the file as text — HAR is JSON
    let text: string;
    try {
      text = await file.text();
    } catch {
      // Fallback for older browsers
      text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsText(file);
      });
    }

    postMessage({ phase: "parsing", percent: 30 });

    // Parse JSON
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      postMessage({
        status: "error",
        reason: "This file does not contain valid JSON.",
      });
      return;
    }

    postMessage({ phase: "validating", percent: 45 });

    // Validate HAR structure
    const validation = validateHAR(parsed);
    if (!validation.valid) {
      postMessage({
        status: "error",
        reason: validation.error,
      });
      return;
    }

    const har = parsed as HarFile;

    postMessage({ phase: "normalizing", percent: 60 });

    // Normalize entries
    const rawEntries = har.log.entries ?? [];
    const baseTime =
      rawEntries.length > 0 && rawEntries[0].startedDateTime
        ? Date.parse(rawEntries[0].startedDateTime) || Date.now()
        : Date.now();

    const entries: NormalizedEntry[] = [];
    for (let i = 0; i < rawEntries.length; i++) {
      const entry = rawEntries[i];
      if (entry === null || typeof entry !== "object") continue;
      entries.push(normalizeEntry(entry, i, baseTime));
    }

    postMessage({ phase: "scanning", percent: 75 });

    // Scan for sensitive data
    const findings = scanSensitiveData(har);

    postMessage({ phase: "analyzing", percent: 90 });

    // Calculate statistics
    const statistics = calculateStatistics(
      entries,
      har,
      file.name,
      file.size,
      findings,
      validation.warnings,
    );

    const parseTimeMs = performance.now() - startTime;

    postMessage({ phase: "finalizing", percent: 95 });

    const result: HarParseResult = {
      har,
      entries,
      statistics,
      findings,
      warnings: validation.warnings,
      parseTimeMs,
    };

    postMessage({ status: "ready", data: result, percent: 100 });
  } catch (err: any) {
    postMessage({
      status: "error",
      reason: err?.message || "An error occurred while parsing the HAR file.",
    });
  }
};
