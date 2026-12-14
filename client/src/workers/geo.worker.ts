/**
 * Geospatial parsing Web Worker.
 *
 * Dispatches file parsing to the appropriate format parser (GPX, KML, KMZ,
 * GeoJSON) based on the format key. Posts progress updates and a final
 * GeoParseResult back to the main thread.
 *
 * File contents never leave the browser. No network requests are made.
 */

import type { GeoParseResult } from "../utils/geo/geoTypes";
import { parseGpx } from "../utils/geo/gpxParser";
import { parseKml } from "../utils/geo/kmlParser";
import { parseKmz } from "../utils/geo/kmzParser";
import { parseGeojson } from "../utils/geo/geojsonParser";
import { GEO_LIMITS } from "../utils/geo/geoTypes";

interface ParseMessage {
  type: "parse";
  file: File;
  format: "gpx" | "kml" | "kmz" | "geojson";
}

self.onmessage = async (e: MessageEvent<ParseMessage>) => {
  const { type, file, format } = e.data;
  if (type !== "parse") return;

  try {
    // Size check
    if (file.size > GEO_LIMITS.maxFileSize) {
      self.postMessage({
        status: "error",
        reason: `File is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). The maximum size for geospatial files is ${GEO_LIMITS.maxFileSize / 1024 / 1024}MB.`,
      });
      return;
    }

    if (file.size === 0) {
      self.postMessage({
        status: "error",
        reason: "The file is empty.",
      });
      return;
    }

    self.postMessage({ phase: "reading", percent: 10 });

    if (format === "kmz") {
      // KMZ needs async ZIP extraction
      self.postMessage({ phase: "extracting", percent: 20 });
      const result = await parseKmz(file);
      self.postMessage({ phase: "parsing", percent: 60 });
      self.postMessage({ phase: "normalizing", percent: 80 });
      if (!result.ok) {
        self.postMessage({
          status: "error",
          reason:
            result.warnings.find((w) => w.level === "error")?.message ||
            "Failed to parse the KMZ archive.",
        });
        return;
      }
      self.postMessage({ phase: "finalizing", percent: 95 });
      const parseResult: GeoParseResult = {
        dataset: result.dataset,
        rawText: truncateRawText(result.rawText),
        filename: file.name,
        filesize: file.size,
        hasWarnings: result.dataset.warnings.length > 0,
      };
      // Store blob URLs for cleanup
      (parseResult as any)._blobUrls = result.blobUrls;
      self.postMessage({ status: "ready", data: parseResult });
      return;
    }

    // Read file as text for GPX, KML, GeoJSON
    const text = await file.text();
    self.postMessage({ phase: "parsing", percent: 40 });

    let result;
    switch (format) {
      case "gpx":
        result = parseGpx(text);
        break;
      case "kml":
        result = parseKml(text);
        break;
      case "geojson":
        result = parseGeojson(text);
        break;
      default:
        self.postMessage({
          status: "error",
          reason: `Unknown format: ${format}`,
        });
        return;
    }

    self.postMessage({ phase: "validating", percent: 70 });
    self.postMessage({ phase: "normalizing", percent: 85 });

    // Check for fatal errors
    const fatalError = result.dataset.warnings.find((w) => w.level === "error");
    if (fatalError && result.dataset.features.length === 0) {
      self.postMessage({ status: "error", reason: fatalError.message });
      return;
    }

    self.postMessage({ phase: "finalizing", percent: 95 });

    const parseResult: GeoParseResult = {
      dataset: result.dataset,
      rawText: truncateRawText(result.rawText),
      filename: file.name,
      filesize: file.size,
      hasWarnings: result.dataset.warnings.length > 0,
    };

    self.postMessage({ status: "ready", data: parseResult });
  } catch (err: any) {
    self.postMessage({
      status: "error",
      reason:
        err?.message || "An unexpected error occurred while parsing the file.",
    });
  }
};

function truncateRawText(text: string): string {
  if (text.length > GEO_LIMITS.maxRawTextLength) {
    return (
      text.substring(0, GEO_LIMITS.maxRawTextLength) +
      "\n\n[... truncated for display ...]"
    );
  }
  return text;
}

export {};
