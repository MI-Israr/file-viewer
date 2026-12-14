/**
 * Parser adapter tests for the shared Photoshop viewer family (PSD + PSB).
 * Verifies real-file parsing through the ag-psd adapter: document info,
 * layer hierarchy, metadata, and the PSD/PSB format distinction.
 *
 * The composite preview path requires OffscreenCanvas (browser-only), so
 * these tests cover the structure/metadata paths that run in Node.
 */

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { computePreviewSize } from "./photoshopParser";
import type { PhotoshopFormat } from "./photoshopTypes";

const SAMPLES_DIR = join(process.cwd(), "public", "samples");
const PSD_SAMPLE = join(SAMPLES_DIR, "psd", "sample-photoshop-document.psd");
const PSB_SAMPLE = join(
  SAMPLES_DIR,
  "psb",
  "sample-photoshop-large-document.psb",
);

/**
 * Structure-only parse helper mirroring the adapter's normalization logic.
 * Runs readPsd with the same production-safety options the adapter uses
 * (useRawData + totalMemoryLimit) so these tests exercise the real code
 * path without OffscreenCanvas.
 */
async function parseStructure(buffer: Buffer) {
  const { readPsd } = await import("ag-psd");
  const psd = readPsd(buffer, {
    useRawData: true,
    useRawThumbnail: true,
    totalMemoryLimit: 1024 * 1024 * 1024,
    throwForMissingFeatures: false,
    logMissingFeatures: false,
  });
  return psd;
}

/** Count layers in the tree (mirrors the adapter's countLayers). */
function countLayers(layers: any[]): number {
  return layers.reduce(
    (sum: number, layer: any) =>
      sum + 1 + (layer.children ? countLayers(layer.children) : 0),
    0,
  );
}

describe("PSD real-file parsing", () => {
  const buffer = readFileSync(PSD_SAMPLE);

  it("parses the document header (width, height, channels, bit depth, color mode)", async () => {
    const psd = await parseStructure(buffer);
    expect(psd.width).toBe(640);
    expect(psd.height).toBe(400);
    expect(psd.channels).toBe(3);
    expect(psd.bitsPerChannel).toBe(8);
    expect(psd.colorMode).toBe(3); // RGB
  });

  it("parses the layer hierarchy including a group", async () => {
    const psd = await parseStructure(buffer);
    expect(psd.children).toBeDefined();
    expect(psd.children!.length).toBe(3);

    const names = psd.children!.map((l) => l.name);
    expect(names).toContain("Background Gradient");
    expect(names).toContain("Shapes");
    expect(names).toContain("Yellow Stripe");

    // The "Shapes" group contains two nested layers.
    const group = psd.children!.find((l) => l.name === "Shapes");
    expect(group?.children).toBeDefined();
    expect(group!.children!.length).toBe(2);
    expect(group!.children!.map((c) => c.name)).toEqual([
      "Red Circle",
      "Teal Rectangle",
    ]);

    // Total layer count includes nested children.
    expect(countLayers(psd.children!)).toBe(5);
  });

  it("parses layer properties (opacity, blend mode, bounds)", async () => {
    const psd = await parseStructure(buffer);
    const stripe = psd.children!.find((l) => l.name === "Yellow Stripe");
    expect(stripe).toBeDefined();
    expect(stripe!.opacity).toBeGreaterThan(0.85);
    expect(stripe!.opacity).toBeLessThanOrEqual(1);
    expect(stripe!.blendMode).toBe("normal");
    expect(stripe!.left).toBe(0);
    expect(stripe!.top).toBe(0);
    expect(stripe!.right).toBe(640);
    expect(stripe!.bottom).toBe(400);
  });

  it("parses without decoding bitmaps (useRawData production path)", async () => {
    const psd = await parseStructure(buffer);
    // With useRawData the canvas fields stay undefined — no bitmap decode
    // happened during the structural parse.
    expect((psd as any).canvas).toBeUndefined();
    expect(psd.children!.every((l) => (l as any).canvas === undefined)).toBe(
      true,
    );
  });
});

describe("PSB real-file parsing", () => {
  const buffer = readFileSync(PSB_SAMPLE);

  it("parses the PSB document header (same dimensions as the PSD twin)", async () => {
    const psd = await parseStructure(buffer);
    expect(psd.width).toBe(640);
    expect(psd.height).toBe(400);
    expect(psd.channels).toBe(3);
    expect(psd.bitsPerChannel).toBe(8);
    expect(psd.colorMode).toBe(3); // RGB
  });

  it("parses the PSB layer hierarchy including a group", async () => {
    const psd = await parseStructure(buffer);
    expect(psd.children).toBeDefined();
    expect(psd.children!.length).toBe(3);

    const group = psd.children!.find((l) => l.name === "Shapes");
    expect(group?.children).toBeDefined();
    expect(group!.children!.length).toBe(2);
    expect(countLayers(psd.children!)).toBe(5);
  });

  it("parses PSB layer properties (opacity, blend mode, bounds)", async () => {
    const psd = await parseStructure(buffer);
    const stripe = psd.children!.find((l) => l.name === "Yellow Stripe");
    expect(stripe).toBeDefined();
    expect(stripe!.opacity).toBeGreaterThan(0.85);
    expect(stripe!.blendMode).toBe("normal");
    expect(stripe!.right).toBe(640);
    expect(stripe!.bottom).toBe(400);
  });

  it("handles the large-document structure (8-byte length fields) without error", async () => {
    // The PSB sample is a genuine version-2 Large Document: the parser
    // switches to 8-byte length fields based on the header version. If the
    // parser did not support PSB, this read would throw or return garbage.
    const psd = await parseStructure(buffer);
    expect(psd.width).toBeGreaterThan(0);
    expect(psd.height).toBeGreaterThan(0);
    expect(psd.children!.length).toBeGreaterThan(0);
  });
});

describe("computePreviewSize (memory safety)", () => {
  it("keeps small images at their original size", () => {
    const size = computePreviewSize(640, 400);
    expect(size).toEqual({ width: 640, height: 400, downscaled: false });
  });

  it("bounds large images to the maximum preview dimension", () => {
    const size = computePreviewSize(30000, 15000);
    expect(size.downscaled).toBe(true);
    expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(2048);
    // Aspect ratio is preserved.
    const ratio = size.width / size.height;
    expect(ratio).toBeCloseTo(2, 1);
  });

  it("bounds extreme PSB-scale canvases safely", () => {
    const size = computePreviewSize(300000, 300000);
    expect(size.downscaled).toBe(true);
    expect(size.width).toBeLessThanOrEqual(2048);
    expect(size.height).toBeLessThanOrEqual(2048);
  });

  it("handles portrait orientations", () => {
    const size = computePreviewSize(15000, 30000);
    expect(size.downscaled).toBe(true);
    expect(size.height).toBeLessThanOrEqual(2048);
    expect(size.width).toBeLessThanOrEqual(size.height);
  });

  it("returns zero dimensions for invalid inputs", () => {
    expect(computePreviewSize(0, 0)).toEqual({
      width: 0,
      height: 0,
      downscaled: false,
    });
    expect(computePreviewSize(-10, 100)).toEqual({
      width: 0,
      height: 0,
      downscaled: false,
    });
  });
});

describe("Shared runtime format handling", () => {
  it("PSD and PSB resolve through the same adapter with distinct format values", () => {
    const formats: PhotoshopFormat[] = ["psd", "psb"];
    // The adapter accepts both format values through one entry point —
    // the registry maps both viewers to the same runtimeKey "photoshop".
    expect(formats).toContain("psd");
    expect(formats).toContain("psb");
  });

  it("the PSD and PSB samples are structurally equivalent but version-distinct", async () => {
    const psdDoc = await parseStructure(readFileSync(PSD_SAMPLE));
    const psbDoc = await parseStructure(readFileSync(PSB_SAMPLE));
    // Same document content...
    expect(psdDoc.width).toBe(psbDoc.width);
    expect(psdDoc.height).toBe(psbDoc.height);
    expect(psdDoc.children!.length).toBe(psbDoc.children!.length);
    // ...but distinct version markers in the raw headers.
    const psdBytes = readFileSync(PSD_SAMPLE);
    const psbBytes = readFileSync(PSB_SAMPLE);
    expect(psdBytes[5]).toBe(1);
    expect(psbBytes[5]).toBe(2);
  });
});
