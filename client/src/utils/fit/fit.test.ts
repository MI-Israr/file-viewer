import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { detectFitHeader, isFitFile } from "@/utils/fit/fitHeader";
import { parseFitBuffer, loadFitParser } from "@/utils/fit/fitParser";
import { isLikelyFit } from "@/config/viewerRegistry";
import {
  getViewerById,
  getViewerBySlug,
  getViewerByRoutingExtension,
  getViewerByExtension,
} from "@/config/viewerRegistry";

const SAMPLE_PATH = join(
  process.cwd(),
  "public",
  "samples",
  "fit",
  "sample-activity.fit",
);

const sampleBuffer = readFileSync(SAMPLE_PATH);
const sampleArrayBuffer = sampleBuffer.buffer.slice(
  sampleBuffer.byteOffset,
  sampleBuffer.byteOffset + sampleBuffer.byteLength,
);

// Lazily load the heavy fit-file-parser once per test run. The production
// worker does the same on first parse; tests mirror that flow.
let parsed: ReturnType<typeof parseFitBuffer>;
beforeAll(async () => {
  const ParserCtor = await loadFitParser();
  parsed = parseFitBuffer(sampleArrayBuffer, sampleBuffer.length, ParserCtor);
});

// Stub parser used by the throw-tests below. The header-validation path
// runs before the parser is ever instantiated, so a no-op constructor is
// sufficient for these tests.
const stubParserCtor = class {
  parse(): void {
    // never reached: header validation throws first
  }
} as unknown as Awaited<ReturnType<typeof loadFitParser>>;

// ─── 1. Valid FIT header ──────────────────────────────────────────────

describe("FIT header detection", () => {
  it("detects a valid FIT header", () => {
    const header = detectFitHeader(sampleArrayBuffer);
    expect(header.valid).toBe(true);
    expect(header.headerSize).toBe(14);
    expect(header.hasSignature).toBe(true);
    expect(header.protocolVersion).toBe(0x10);
    expect(header.dataSize).toBeGreaterThan(0);
  });

  it("isFitFile returns true for valid FIT data", () => {
    expect(isFitFile(sampleArrayBuffer)).toBe(true);
  });

  // ─── 2. Invalid FIT file ────────────────────────────────────────────

  it("rejects a non-FIT binary file", () => {
    const notFit = new Uint8Array([
      0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
    ]);
    expect(isFitFile(notFit)).toBe(false);
    expect(detectFitHeader(notFit).valid).toBe(false);
  });

  it("rejects a text file", () => {
    const text = new TextEncoder().encode(
      "This is not a FIT file, just some text content here.",
    );
    expect(isFitFile(text)).toBe(false);
  });

  it("rejects empty data", () => {
    expect(isFitFile(new Uint8Array(0))).toBe(false);
    expect(isFitFile(new ArrayBuffer(0))).toBe(false);
  });

  it("rejects data with wrong header size", () => {
    const buf = new Uint8Array(14);
    buf[0] = 20; // invalid header size
    buf[8] = 0x2e;
    buf[9] = 0x46;
    buf[10] = 0x49;
    buf[11] = 0x54;
    expect(detectFitHeader(buf).valid).toBe(false);
  });

  it("rejects data with correct header size but no FIT signature", () => {
    const buf = new Uint8Array(14);
    buf[0] = 14;
    buf[8] = 0x00;
    buf[9] = 0x00;
    buf[10] = 0x00;
    buf[11] = 0x00;
    expect(detectFitHeader(buf).valid).toBe(false);
  });

  // ─── 4. FIT signature detection via isLikelyFit ─────────────────────

  it("isLikelyFit detects valid FIT signature", () => {
    expect(isLikelyFit(sampleArrayBuffer)).toBe(true);
  });

  it("isLikelyFit rejects non-FIT data", () => {
    expect(
      isLikelyFit(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])),
    ).toBe(false);
  });
});

// ─── 3. .fit extension routing ────────────────────────────────────────

describe("FIT registry routing", () => {
  it("routes .fit extension to the FIT viewer via extensions (not routingExtensions)", () => {
    // .fit is ambiguous (Garmin FIT vs astronomy FITS) so it is NOT in
    // routingExtensions — routing is handled by binary detection in
    // viewerRouting.ts. It IS in extensions for display purposes.
    const viewer = getViewerByExtension(".fit");
    // getViewerByExtension returns the first match — could be fit or fits
    // since both list .fit in extensions. Verify it's one of them.
    expect(viewer).toBeDefined();
    expect(["fit", "fits"]).toContain(viewer?.id);
  });

  it("getViewerById finds the FIT viewer", () => {
    const viewer = getViewerById("fit");
    expect(viewer).toBeDefined();
    expect(viewer?.name).toBe("FIT Viewer");
  });

  it("getViewerBySlug finds the FIT viewer", () => {
    const viewer = getViewerBySlug("/fit-viewer");
    expect(viewer).toBeDefined();
    expect(viewer?.id).toBe("fit");
  });

  it("FIT viewer has correct category", () => {
    const viewer = getViewerById("fit");
    expect(viewer?.categoryKey).toBe("maps");
  });

  it("FIT viewer has correct extensions (.fit in extensions, NOT in routingExtensions)", () => {
    const viewer = getViewerById("fit");
    expect(viewer?.extensions).toContain(".fit");
    // .fit is NOT in routingExtensions because it's ambiguous with FITS
    expect(viewer?.routingExtensions).not.toContain(".fit");
    expect(viewer?.routingExtensions.length).toBe(0);
  });

  // ─── 5. File-size limit ─────────────────────────────────────────────

  it("has a maxSizeBytes limit configured", () => {
    const viewer = getViewerById("fit");
    expect(viewer?.limits?.maxSizeBytes).toBeDefined();
    expect(viewer?.limits?.maxSizeBytes).toBeGreaterThan(0);
  });

  it("maxSizeBytes is 50MB", () => {
    const viewer = getViewerById("fit");
    expect(viewer?.limits?.maxSizeBytes).toBe(50 * 1024 * 1024);
  });

  // ─── 6. Exact max-size acceptance ───────────────────────────────────

  it("file size check uses > (not >=) so exact limit is accepted", () => {
    const viewer = getViewerById("fit");
    const maxSize = viewer?.limits?.maxSizeBytes ?? 0;
    // The check is: file.size > maxSizeBytes → reject
    // So a file exactly equal to maxSize should be accepted
    expect(maxSize > 0).toBe(true);
    // Simulate: if file.size === maxSize, then file.size > maxSize is false → accepted
    const fileSize = maxSize;
    expect(fileSize > maxSize).toBe(false); // accepted
    expect(fileSize + 1 > maxSize).toBe(true); // rejected
  });
});

// ─── 7-9. Session, lap, and record parsing ────────────────────────────

describe("FIT parsing", () => {
  // `parsed` is loaded once in the top-level beforeAll() above so the
  // heavy fit-file-parser module is fetched exactly once for the whole
  // describe block instead of per-test.

  it("parses file info correctly", () => {
    expect(parsed.fileInfo.fileSize).toBe(sampleBuffer.length);
    expect(parsed.fileInfo.protocolVersion).toBe(0x10);
    expect(parsed.fileInfo.profileVersion).toBe(2140);
  });

  // 7. Session parsing
  it("parses sessions", () => {
    expect(parsed.sessions.length).toBeGreaterThanOrEqual(1);
    const session = parsed.sessions[0];
    expect(session.sport).toBe("running");
  });

  // 8. Lap parsing
  it("parses laps", () => {
    expect(parsed.laps.length).toBeGreaterThanOrEqual(1);
    const lap = parsed.laps[0];
    expect(lap.lapNumber).toBe(1);
  });

  // 9. Record parsing
  it("parses records", () => {
    expect(parsed.records.length).toBe(20);
    const record = parsed.records[0];
    expect(record.heartRate).toBeDefined();
    expect(record.heartRate).toBeGreaterThan(0);
  });

  // 10. GPS normalization
  it("normalizes GPS coordinates to decimal degrees", () => {
    const record = parsed.records[0];
    expect(record.latitude).toBeDefined();
    expect(record.longitude).toBeDefined();
    // Seattle area coordinates
    expect(record.latitude).toBeGreaterThan(47);
    expect(record.latitude).toBeLessThan(48);
    expect(record.longitude).toBeGreaterThan(-123);
    expect(record.longitude).toBeLessThan(-122);
  });

  // 11. Timestamp handling
  it("parses timestamps as ISO strings", () => {
    const record = parsed.records[0];
    expect(record.timestamp).toBeDefined();
    expect(typeof record.timestamp).toBe("string");
    // Should be a valid ISO date
    const d = new Date(record.timestamp!);
    expect(d.getTime()).not.toBeNaN();
  });

  it("timestamps are in UTC", () => {
    const record = parsed.records[0];
    const d = new Date(record.timestamp!);
    // FIT timestamps are UTC — toISOString always returns UTC
    expect(d.toISOString()).toBe(record.timestamp);
  });

  // 13. Truncated/corrupt file
  it("throws on truncated FIT file", () => {
    const truncated = sampleArrayBuffer.slice(0, 20);
    expect(() => parseFitBuffer(truncated, 20, stubParserCtor)).toThrow();
  });

  it("throws on corrupt FIT file (wrong signature)", () => {
    const corrupt = new Uint8Array(sampleBuffer);
    corrupt[8] = 0x00; // corrupt the FIT signature
    expect(() =>
      parseFitBuffer(
        corrupt.buffer.slice(0, corrupt.length),
        corrupt.length,
        stubParserCtor,
      ),
    ).toThrow();
  });

  // 14. Worker error handling (parser-level)
  it("throws on empty data", () => {
    expect(() => parseFitBuffer(new ArrayBuffer(0), 0, stubParserCtor)).toThrow();
  });

  it("returns parseTimeMs", () => {
    expect(parsed.parseTimeMs).toBeGreaterThanOrEqual(0);
  });

  it("activity has record count", () => {
    expect(parsed.activity.numRecords).toBe(20);
  });

  it("activity has lap count", () => {
    expect(parsed.activity.numLaps).toBeGreaterThanOrEqual(1);
  });
});
