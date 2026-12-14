import { describe, it, expect } from "vitest";
import { validateRawHeader, hasRawExtension } from "./rawValidation";

/**
 * Build a minimal structurally-valid CR2 header matching real Canon files:
 * "II" + TIFF magic 42 + IFD offset + "CR" signature at offset 8 + version.
 */
function makeCr2Header(size = 64, version = 0x0002): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes[0] = 0x49; // 'I'
  bytes[1] = 0x49; // 'I'
  bytes[2] = 0x2a; // TIFF magic 42, low byte
  bytes[3] = 0x00; // TIFF magic 42, high byte
  bytes[4] = 0x10; // IFD offset (arbitrary)
  bytes[5] = 0x00;
  bytes[6] = 0x00;
  bytes[7] = 0x00;
  bytes[8] = 0x43; // 'C'
  bytes[9] = 0x52; // 'R'
  bytes[10] = version & 0xff; // CR2 version low byte (varies by camera)
  bytes[11] = (version >> 8) & 0xff; // CR2 version high byte
  return bytes;
}

/** Minimal JPEG with SOI marker. */
function makeJpeg(size = 64): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  bytes[3] = 0xe0;
  return bytes;
}

/** Generic TIFF: "II" + magic 42. */
function makeTiff(size = 64): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes[0] = 0x49; // 'I'
  bytes[1] = 0x49; // 'I'
  bytes[2] = 0x2a; // 42 low byte
  bytes[3] = 0x00; // 42 high byte
  bytes[4] = 0x08;
  return bytes;
}

describe("CR2 header validation", () => {
  it("accepts a structurally valid CR2 header", () => {
    const result = validateRawHeader(makeCr2Header(), "cr2");
    expect(result.ok).toBe(true);
    expect(result.format).toBe("cr2");
  });

  it("accepts a big-endian CR2 header (MM + magic 42 + CR)", () => {
    const bytes = makeCr2Header();
    bytes[0] = 0x4d; // 'M'
    bytes[1] = 0x4d; // 'M'
    bytes[2] = 0x00;
    bytes[3] = 0x2a; // big-endian magic 42
    const result = validateRawHeader(bytes, "cr2");
    expect(result.ok).toBe(true);
  });

  it("accepts CR2 headers with any version bytes at offset 10 (camera-dependent)", () => {
    for (const version of [0x0001, 0x0002, 0x0003]) {
      const result = validateRawHeader(makeCr2Header(64, version), "cr2");
      expect(result.ok).toBe(true);
    }
  });

  it("rejects a TIFF header without the CR signature at offset 8", () => {
    const bytes = makeTiff();
    const result = validateRawHeader(bytes, "cr2");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("TIFF");
  });

  it("rejects a JPEG renamed to .cr2", () => {
    const result = validateRawHeader(makeJpeg(), "cr2");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("JPEG");
  });

  it("rejects a generic TIFF renamed to .cr2", () => {
    const result = validateRawHeader(makeTiff(), "cr2");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("TIFF");
  });

  it("rejects random binary data renamed to .cr2", () => {
    const bytes = new Uint8Array(64);
    for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 7) % 256;
    const result = validateRawHeader(bytes, "cr2");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("valid CR2");
  });

  it("rejects a zero-byte file", () => {
    const result = validateRawHeader(new Uint8Array(0), "cr2");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("empty");
  });

  it("rejects a truncated header (fewer than 16 bytes)", () => {
    const result = validateRawHeader(makeCr2Header(8), "cr2");
    expect(result.ok).toBe(false);
  });

  it("rejects unsupported RAW formats", () => {
    const result = validateRawHeader(makeCr2Header(), "rw2" as never);
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("Unsupported RAW format");
  });
});

describe("CR2 extension validation", () => {
  it("accepts .cr2 filenames (case-insensitive)", () => {
    expect(hasRawExtension("photo.cr2", "cr2")).toBe(true);
    expect(hasRawExtension("PHOTO.CR2", "cr2")).toBe(true);
    expect(hasRawExtension("IMG_1234.cr2", "cr2")).toBe(true);
  });

  it("rejects non-cr2 extensions", () => {
    expect(hasRawExtension("photo.jpg", "cr2")).toBe(false);
    expect(hasRawExtension("photo.tiff", "cr2")).toBe(false);
    expect(hasRawExtension("photo", "cr2")).toBe(false);
    expect(hasRawExtension("photo.dng", "cr2")).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/*  DNG validation                                                     */
/* ------------------------------------------------------------------ */

/**
 * Build a minimal structurally-valid DNG header: TIFF byte-order mark +
 * magic 42 + IFD0 containing the DNGVersion tag (0xC612 / 50706).
 * Real DNG files carry more tags; this fixture carries exactly the ones
 * the lightweight validator inspects.
 */
function makeDngHeader(size = 256, bigEndian = false): Uint8Array {
  const bytes = new Uint8Array(size);
  if (bigEndian) {
    bytes[0] = 0x4d; // 'M'
    bytes[1] = 0x4d; // 'M'
    bytes[2] = 0x00;
    bytes[3] = 0x2a; // big-endian magic 42
  } else {
    bytes[0] = 0x49; // 'I'
    bytes[1] = 0x49; // 'I'
    bytes[2] = 0x2a; // little-endian magic 42
    bytes[3] = 0x00;
  }
  const le = !bigEndian;
  const w16 = (offset: number, value: number) => {
    if (le) {
      bytes[offset] = value & 0xff;
      bytes[offset + 1] = (value >> 8) & 0xff;
    } else {
      bytes[offset] = (value >> 8) & 0xff;
      bytes[offset + 1] = value & 0xff;
    }
  };
  const w32 = (offset: number, value: number) => {
    if (le) {
      bytes[offset] = value & 0xff;
      bytes[offset + 1] = (value >> 8) & 0xff;
      bytes[offset + 2] = (value >> 16) & 0xff;
      bytes[offset + 3] = (value >> 24) & 0xff;
    } else {
      bytes[offset] = (value >>> 24) & 0xff;
      bytes[offset + 1] = (value >> 16) & 0xff;
      bytes[offset + 2] = (value >> 8) & 0xff;
      bytes[offset + 3] = value & 0xff;
    }
  };

  // IFD0 at offset 8.
  w32(4, 8);
  // Two IFD entries: DNGVersion (0xC612) + a filler tag.
  w16(8, 2);
  // Entry 0: DNGVersion, type BYTE (1), count 4, value 1.4.0.0 inline.
  w16(10, 0xc612);
  w16(12, 1); // BYTE
  w32(14, 4); // count 4
  bytes[18] = 1; // major
  bytes[19] = 4; // minor
  // Entry 1: filler tag (e.g. Make, 0x010F), type ASCII (2), count 1.
  w16(22, 0x010f);
  w16(24, 2);
  w32(26, 1);
  bytes[30] = 0x41; // 'A'
  // Next IFD offset = 0 (none).
  w32(34, 0);
  return bytes;
}

/** Generic TIFF without the DNGVersion tag. */
function makePlainTiff(size = 256): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes[0] = 0x49; // 'I'
  bytes[1] = 0x49; // 'I'
  bytes[2] = 0x2a; // 42
  bytes[3] = 0x00;
  bytes[4] = 0x08; // IFD0 at offset 8
  bytes[8] = 0x01; // one entry
  bytes[10] = 0x00; // ImageWidth tag 0x0100 (low byte)
  bytes[11] = 0x01; // high byte
  return bytes;
}

/** PNG signature. */
function makePng(size = 64): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes[0] = 0x89;
  bytes[1] = 0x50; // 'P'
  bytes[2] = 0x4e; // 'N'
  bytes[3] = 0x47; // 'G'
  bytes[4] = 0x0d;
  bytes[5] = 0x0a;
  bytes[6] = 0x1a;
  bytes[7] = 0x0a;
  return bytes;
}

describe("DNG header validation", () => {
  it("accepts a structurally valid DNG header (little-endian)", () => {
    const result = validateRawHeader(makeDngHeader(), "dng");
    expect(result.ok).toBe(true);
    expect(result.format).toBe("dng");
  });

  it("accepts a big-endian DNG header (MM + magic 42 + DNGVersion)", () => {
    const result = validateRawHeader(makeDngHeader(256, true), "dng");
    expect(result.ok).toBe(true);
    expect(result.format).toBe("dng");
  });

  it("rejects a JPEG renamed to .dng", () => {
    const result = validateRawHeader(makeJpeg(), "dng");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("JPEG");
  });

  it("rejects a PNG renamed to .dng", () => {
    const result = validateRawHeader(makePng(), "dng");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("PNG");
  });

  it("rejects a generic TIFF renamed to .dng (no DNGVersion tag)", () => {
    const result = validateRawHeader(makePlainTiff(), "dng");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("generic TIFF");
  });

  it("rejects random binary data renamed to .dng", () => {
    const bytes = new Uint8Array(64);
    for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 13) % 256;
    const result = validateRawHeader(bytes, "dng");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("valid DNG");
  });

  it("rejects a zero-byte file", () => {
    const result = validateRawHeader(new Uint8Array(0), "dng");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("empty");
  });

  it("rejects a truncated DNG (IFD offset beyond the buffer)", () => {
    // Valid TIFF magic but the IFD points past the end of a tiny buffer.
    const bytes = new Uint8Array(8);
    bytes[0] = 0x49;
    bytes[1] = 0x49;
    bytes[2] = 0x2a;
    bytes[3] = 0x00;
    bytes[4] = 0xff; // IFD offset = 0xFFFFFF — far beyond 8 bytes
    bytes[5] = 0xff;
    bytes[6] = 0xff;
    bytes[7] = 0x00;
    const result = validateRawHeader(bytes, "dng");
    expect(result.ok).toBe(false);
  });

  it("rejects a truncated DNG (fewer than 8 bytes)", () => {
    const result = validateRawHeader(makeDngHeader(6), "dng");
    expect(result.ok).toBe(false);
  });

  it("does NOT accept a CR2 header as DNG (no DNGVersion tag)", () => {
    const result = validateRawHeader(makeCr2Header(), "dng");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("generic TIFF");
  });
});

describe("DNG extension validation", () => {
  it("accepts .dng filenames (case-insensitive)", () => {
    expect(hasRawExtension("photo.dng", "dng")).toBe(true);
    expect(hasRawExtension("PHOTO.DNG", "dng")).toBe(true);
    expect(hasRawExtension("IMG_1234.dng", "dng")).toBe(true);
  });

  it("rejects non-dng extensions", () => {
    expect(hasRawExtension("photo.jpg", "dng")).toBe(false);
    expect(hasRawExtension("photo.tiff", "dng")).toBe(false);
    expect(hasRawExtension("photo", "dng")).toBe(false);
    expect(hasRawExtension("photo.cr2", "dng")).toBe(false);
  });
});
