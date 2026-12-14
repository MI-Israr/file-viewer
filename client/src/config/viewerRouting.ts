import {
  ViewerRegistryItem,
  universalViewerRegistry,
} from "./viewerRegistryData";

/**
 * Safely inspects a chunk of text or bytes to determine if it possesses valid MBOX mailbox structure.
 * Rules:
 * - Empty, zero-byte, or null-containing binary files return false.
 * - Non-MBOX text (e.g. "backup", "database", "archive", "export") returns false.
 * - Must start with standard MBOX separator line ("From ") AND include email header lines.
 */
export function isLikelyMbox(
  content: string | Uint8Array | ArrayBuffer,
): boolean {
  let text = "";
  if (typeof content === "string") {
    text = content;
  } else if (content instanceof ArrayBuffer) {
    const bytes = new Uint8Array(content);
    if (bytes.length === 0) return false;
    for (let i = 0; i < Math.min(bytes.length, 512); i++) {
      if (bytes[i] === 0) return false; // Binary
    }
    text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } else if (content instanceof Uint8Array) {
    if (content.length === 0) return false;
    for (let i = 0; i < Math.min(content.length, 512); i++) {
      if (content[i] === 0) return false; // Binary
    }
    text = new TextDecoder("utf-8", { fatal: false }).decode(content);
  }

  const trimmed = text.trimStart();
  if (!trimmed) return false;

  // Plausible MBOX structure starts with "From " separator
  if (!/^From\s+/m.test(trimmed)) {
    return false;
  }

  // Must contain recognizable email header fields
  const headerPattern =
    /\n(?:From|Date|Subject|To|Message-ID|Received|MIME-Version|Content-Type):\s+/i;
  return headerPattern.test(trimmed);
}

/**
 * Safely inspects a text chunk to determine if it is valid GeoJSON structure.
 */
export function isLikelyGeoJson(text: string): boolean {
  if (!text || typeof text !== "string") return false;
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return false;

  try {
    const obj = JSON.parse(trimmed);
    const validTypes = [
      "FeatureCollection",
      "Feature",
      "Point",
      "LineString",
      "Polygon",
      "MultiPoint",
      "MultiLineString",
      "MultiPolygon",
      "GeometryCollection",
    ];
    if (obj && typeof obj === "object" && validTypes.includes(obj.type)) {
      return Boolean(obj.features || obj.geometry || obj.coordinates);
    }
    return false;
  } catch {
    const typeMatch =
      /"type"\s*:\s*"(?:FeatureCollection|Feature|Point|LineString|Polygon|MultiPoint|MultiLineString|MultiPolygon|GeometryCollection)"/.test(
        trimmed,
      );
    const structMatch = /"(?:features|geometry|coordinates)"\s*:/.test(trimmed);
    return typeMatch && structMatch;
  }
}

/**
 * Safely inspects a text chunk to determine if it is valid HAR network log structure.
 */
export function isLikelyHar(text: string): boolean {
  if (!text || typeof text !== "string") return false;
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return false;

  try {
    const obj = JSON.parse(trimmed);
    return Boolean(
      obj &&
      typeof obj === "object" &&
      obj.log &&
      (obj.log.version || obj.log.entries || obj.log.creator),
    );
  } catch {
    return (
      /"log"\s*:\s*\{/.test(trimmed) &&
      /"(?:version|entries|creator)"\s*:/.test(trimmed)
    );
  }
}

/**
 * Safely inspects a binary chunk to determine if it is a valid FITS file
 * (Flexible Image Transport System, used in astronomy).
 * FITS files begin with "SIMPLE  =                    T" in the first 80 bytes.
 * Only reads the first 80 bytes — never the whole file.
 */
export function isLikelyFits(content: ArrayBuffer | Uint8Array): boolean {
  const bytes =
    content instanceof ArrayBuffer ? new Uint8Array(content) : content;
  if (bytes.length < 30) return false;
  // First 9 bytes must be "SIMPLE  ="
  const simple = String.fromCharCode(...bytes.subarray(0, 9));
  if (simple !== "SIMPLE  =") return false;
  // Value field (bytes 9-29) must contain "T" (true)
  const valueArea = String.fromCharCode(...bytes.subarray(9, 30));
  return valueArea.trim() === "T";
}

/**
 * Safely inspects a binary chunk to determine if it is a valid FIT file.
 * FIT files contain the ".FIT" signature at bytes 8-11 of the header.
 * Only reads the first 14 bytes — never the whole file.
 */
export function isLikelyFit(content: ArrayBuffer | Uint8Array): boolean {
  const bytes =
    content instanceof ArrayBuffer ? new Uint8Array(content) : content;
  if (bytes.length < 12) return false;
  const headerSize = bytes[0];
  if (headerSize !== 12 && headerSize !== 14) return false;
  // Check ".FIT" signature at bytes 8-11
  return (
    bytes[8] === 0x2e &&
    bytes[9] === 0x46 &&
    bytes[10] === 0x49 &&
    bytes[11] === 0x54
  );
}

export interface FileRoutingInput {
  name: string;
  size?: number;
  type?: string;
  content?: string | ArrayBuffer | Uint8Array;
  slice?: (start: number, end: number) => Blob;
  text?: () => Promise<string>;
  arrayBuffer?: () => Promise<ArrayBuffer>;
}

/**
 * Read the initial small chunk of a file input safely without loading whole file.
 */
async function readInitialChunk(
  file: FileRoutingInput,
  maxBytes = 8192,
): Promise<{ text: string; raw: ArrayBuffer | Uint8Array | string | null }> {
  if (typeof file.content === "string") {
    return { text: file.content.slice(0, maxBytes), raw: file.content };
  }
  if (
    file.content instanceof ArrayBuffer ||
    file.content instanceof Uint8Array
  ) {
    const slice = file.content.slice(0, maxBytes);
    const text = new TextDecoder("utf-8", { fatal: false }).decode(slice);
    return { text, raw: file.content };
  }

  if (typeof file.slice === "function") {
    try {
      const blobSlice = file.slice(0, maxBytes);
      if (typeof blobSlice.text === "function") {
        const text = await blobSlice.text();
        return { text, raw: text };
      }
      if (typeof blobSlice.arrayBuffer === "function") {
        const buf = await blobSlice.arrayBuffer();
        const text = new TextDecoder("utf-8", { fatal: false }).decode(buf);
        return { text, raw: buf };
      }
    } catch {
      return { text: "", raw: null };
    }
  }

  if (typeof file.text === "function") {
    try {
      const fullText = await file.text();
      return { text: fullText.slice(0, maxBytes), raw: fullText };
    } catch {
      return { text: "", raw: null };
    }
  }

  if (typeof file.arrayBuffer === "function") {
    try {
      const buf = await file.arrayBuffer();
      const text = new TextDecoder("utf-8", { fatal: false }).decode(
        buf.slice(0, maxBytes),
      );
      return { text, raw: buf };
    } catch {
      return { text: "", raw: null };
    }
  }

  return { text: "", raw: null };
}

/**
 * Resolves a viewer for global dropzones (Homepage dropzone & TopNavBar upload).
 * Strictly respects:
 * - status === "live"
 * - showInGlobalDropzone !== false
 * - No extensionless auto-MBOX assumption: checks structure
 * - No generic .json -> GeoJSON assumption: inspects structure
 */
export async function resolveGlobalViewerForFile(
  file: FileRoutingInput,
): Promise<ViewerRegistryItem | null> {
  const name = file.name || "";
  const size =
    file.size ??
    (typeof (file as any).size === "number" ? (file as any).size : 0);
  const ext = name.includes(".")
    ? (name.split(".").pop()?.toLowerCase() ?? "")
    : "";

  const globalViewers = universalViewerRegistry.filter(
    (v) => v.status === "live" && v.showInGlobalDropzone !== false,
  );

  // 1. Safe Routing Extensions Check
  if (ext) {
    // Special format ambiguity handling for .json
    if (ext === "json") {
      const { text } = await readInitialChunk(file, 8192);
      if (text) {
        if (isLikelyGeoJson(text)) {
          const geojson = globalViewers.find((v) => v.id === "geojson");
          if (geojson) return geojson;
        }
        if (isLikelyHar(text)) {
          const har = globalViewers.find((v) => v.id === "har");
          if (har) return har;
        }
      }
      // Generic or ambiguous JSON returns null rather than guessing
      return null;
    }

    // .fit is ambiguous: could be Garmin FIT (activity) or astronomy FITS.
    // Must inspect the binary header to disambiguate.
    if (ext === "fit") {
      const { raw } = await readInitialChunk(file, 80);
      if (raw && raw instanceof ArrayBuffer) {
        if (isLikelyFits(raw)) {
          const fits = globalViewers.find((v) => v.id === "fits");
          if (fits) return fits;
        }
        if (isLikelyFit(raw)) {
          const fit = globalViewers.find((v) => v.id === "fit");
          if (fit) return fit;
        }
      } else if (raw && raw instanceof Uint8Array) {
        if (isLikelyFits(raw)) {
          const fits = globalViewers.find((v) => v.id === "fits");
          if (fits) return fits;
        }
        if (isLikelyFit(raw)) {
          const fit = globalViewers.find((v) => v.id === "fit");
          if (fit) return fit;
        }
      }
      // Cannot determine — return null rather than guessing
      return null;
    }

    const matched = globalViewers.find((v) =>
      v.routingExtensions.some(
        (e) => e.toLowerCase().replace(/^\./, "") === ext,
      ),
    );
    if (matched) return matched;
  }

  // 2. Extensionless files: Check for plausible MBOX structure
  if (!name.includes(".")) {
    if (size === 0 && !file.content) {
      return null;
    }

    const { raw } = await readInitialChunk(file, 4096);
    if (raw && isLikelyMbox(raw)) {
      const mboxViewer = globalViewers.find((v) => v.id === "mbox");
      if (mboxViewer) return mboxViewer;
    }

    return null;
  }

  return null;
}

/**
 * Universal resolver function for backwards-compatibility with existing sync / async callers.
 */
export function resolveViewerForFile(
  file: FileRoutingInput,
): ViewerRegistryItem | Promise<ViewerRegistryItem | null> | null {
  // If file has async methods or content that requires inspection, return the promise
  const name = file.name || "";
  const ext = name.includes(".")
    ? (name.split(".").pop()?.toLowerCase() ?? "")
    : "";

  // If sync content is provided directly
  if (file.content !== undefined) {
    if (!name.includes(".")) {
      if (isLikelyMbox(file.content)) {
        return (
          universalViewerRegistry.find(
            (v) => v.id === "mbox" && v.status === "live",
          ) || null
        );
      }
      return null;
    }
    if (ext === "json") {
      const str =
        typeof file.content === "string"
          ? file.content
          : new TextDecoder("utf-8").decode(file.content);
      if (isLikelyGeoJson(str)) {
        return (
          universalViewerRegistry.find(
            (v) => v.id === "geojson" && v.status === "live",
          ) || null
        );
      }
      if (isLikelyHar(str)) {
        return (
          universalViewerRegistry.find(
            (v) => v.id === "har" && v.status === "live",
          ) || null
        );
      }
      return null;
    }
    // .fit is ambiguous: Garmin FIT vs astronomy FITS — inspect binary header
    if (ext === "fit") {
      if (
        file.content instanceof ArrayBuffer ||
        file.content instanceof Uint8Array
      ) {
        if (isLikelyFits(file.content)) {
          return (
            universalViewerRegistry.find(
              (v) => v.id === "fits" && v.status === "live",
            ) || null
          );
        }
        if (isLikelyFit(file.content)) {
          return (
            universalViewerRegistry.find(
              (v) => v.id === "fit" && v.status === "live",
            ) || null
          );
        }
      }
      return null;
    }
  }

  // If async inspection might be needed (.json, .fit, or extensionless with size > 0 and no content)
  if (
    (ext === "json" || ext === "fit" || !name.includes(".")) &&
    (typeof file.slice === "function" || typeof file.text === "function")
  ) {
    return resolveGlobalViewerForFile(file);
  }

  // Direct safe routing match
  if (ext) {
    if (ext === "json") {
      // Without content, generic .json cannot be determined
      return null;
    }
    if (ext === "fit") {
      // .fit is ambiguous (Garmin FIT vs astronomy FITS) — without binary
      // content to inspect, we cannot safely route. Return null.
      return null;
    }
    const matched = universalViewerRegistry.find(
      (v) =>
        v.status === "live" &&
        v.showInGlobalDropzone !== false &&
        v.routingExtensions.some(
          (e) => e.toLowerCase().replace(/^\./, "") === ext,
        ),
    );
    if (matched) return matched;
  }

  return null;
}
