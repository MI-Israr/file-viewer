/**
 * Script to generate a copyright-safe sample CBZ file.
 * Creates 8 simple synthetic comic page images using basic shapes/patterns
 * and bundles them with a ComicInfo.xml into a ZIP archive.
 *
 * Run: node scratch/create-sample-comic.mjs
 * Output: public/samples/comic/sample-comic.cbz
 */

import JSZip from "jszip";
import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";

// ─── Generate simple SVG pages and convert to PNG-like content ──────────────
// Since we don't have a canvas library, we'll create simple PNG files
// using minimal binary PNG encoding with solid colors and text.

function createPngFromSvg(svgContent, width = 800, height = 1200) {
  // Create a minimal PNG with a solid background color
  // This is a simplified approach — we'll use SVG files renamed to .png
  // Actually, let's create real PNGs using a simple approach
  // For simplicity, we'll generate SVG content and save as .svg
  // But the viewer needs raster images...

  // Let's create simple JPEG files using a minimal approach
  // Actually, the simplest approach is to create PNG files with basic patterns
  return svgContent;
}

// Generate a simple PNG file with a solid color
import { deflateSync } from "zlib";

function createSimplePng(width, height, r, g, b) {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type (RGB)
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const ihdr = createChunk("IHDR", ihdrData);

  // IDAT chunk - raw pixel data with filter bytes
  const rowSize = width * 3 + 1; // filter byte + RGB pixels
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    rawData[y * rowSize] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const offset = y * rowSize + 1 + x * 3;
      // Create a gradient pattern
      const variation = Math.sin(x * 0.01) * 20 + Math.cos(y * 0.01) * 20;
      rawData[offset] = Math.max(0, Math.min(255, r + variation));
      rawData[offset + 1] = Math.max(0, Math.min(255, g + variation));
      rawData[offset + 2] = Math.max(0, Math.min(255, b + variation));
    }
  }

  // Compress with deflate
  const compressed = deflateSync(rawData);
  const idat = createChunk("IDAT", compressed);

  // IEND chunk
  const iend = createChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeBuffer = Buffer.from(type, "ascii");
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc >>> 0, 0);

  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

// CRC32 implementation for PNG
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) {
        c = 0xedb88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return crc ^ 0xffffffff;
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const zip = new JSZip();

  // Page colors (varied for visual distinction)
  const pageColors = [
    [70, 130, 180],   // steel blue
    [220, 80, 80],    // red
    [80, 180, 80],    // green
    [180, 80, 180],   // purple
    [255, 165, 0],    // orange
    [0, 191, 255],    // deep sky blue
    [128, 128, 128],  // gray
    [210, 180, 140],  // tan
  ];

  for (let i = 0; i < 8; i++) {
    const [r, g, b] = pageColors[i];
    const png = createSimplePng(800, 1200, r, g, b);
    zip.file(`${String(i + 1).padStart(2, "0")}.png`, png);
  }

  // ComicInfo.xml
  const comicInfo = `<?xml version="1.0" encoding="UTF-8"?>
<ComicInfo>
  <Title>FileViewerHub Sample Comic</Title>
  <Series>FileViewerHub Samples</Series>
  <Number>1</Number>
  <PageCount>8</PageCount>
  <Manga>No</Manga>
  <Publisher>FileViewerHub</Publisher>
  <Summary>A small copyright-safe comic archive for testing the reader controls.</Summary>
</ComicInfo>`;
  zip.file("ComicInfo.xml", comicInfo);

  const cbzBuffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const outputPath = "public/samples/comic/sample-comic.cbz";
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, cbzBuffer);
  console.log(`Sample CBZ created: ${outputPath} (${cbzBuffer.length} bytes)`);
}

main().catch(console.error);