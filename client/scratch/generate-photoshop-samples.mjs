/**
 * Scratch script: generate real PSD and PSB sample files using ag-psd's
 * writer, then read them back to verify the reader handles both formats.
 *
 * Run: node scratch/generate-photoshop-samples.mjs
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { writePsd, readPsd, initializeCanvas } from "ag-psd";

// Node has no canvas; provide a minimal canvas shim backed by our own
// ImageData handling so the writer can generate thumbnails.
class FakeContext {
  constructor(canvas) {
    this.canvas = canvas;
  }
  getImageData(x, y, w, h) {
    return this.canvas._imageData;
  }
  putImageData() {}
  scale() {}
  drawImage() {}
  clearRect() {}
  fillRect() {}
  createImageData(width, height) {
    return { width, height, data: new Uint8ClampedArray(width * height * 4) };
  }
}
class FakeCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this._imageData = {
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    };
  }
  getContext() {
    return new FakeContext(this);
  }
}
initializeCanvas((width, height) => new FakeCanvas(width, height));

const outDir = path.join(process.cwd(), "public", "samples");
const psdDir = path.join(outDir, "psd");
const psbDir = path.join(outDir, "psb");
fs.mkdirSync(psdDir, { recursive: true });
fs.mkdirSync(psbDir, { recursive: true });

/** Build a simple RGBA pixel buffer with a gradient + shapes. */
function makeImageData(width, height, painter) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b, a] = painter(x, y);
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = a;
    }
  }
  return { width, height, data };
}

const W = 640;
const H = 400;

// Layer 1: gradient background (full canvas)
const background = makeImageData(W, H, (x, y) => {
  const r = Math.round(30 + (x / W) * 40);
  const g = Math.round(34 + (y / H) * 30);
  const b = Math.round(46 + (x / W) * 60);
  return [r, g, b, 255];
});

// Layer 2: a red circle band
const circle = makeImageData(W, H, (x, y) => {
  const dx = x - 220;
  const dy = y - 200;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= 90) return [229, 57, 53, 255];
  return [0, 0, 0, 0];
});

// Layer 3: a teal rectangle
const rect = makeImageData(W, H, (x, y) => {
  if (x >= 360 && x <= 560 && y >= 80 && y <= 240) return [0, 151, 167, 255];
  return [0, 0, 0, 0];
});

// Layer 4: a yellow diagonal stripe
const stripe = makeImageData(W, H, (x, y) => {
  if (Math.abs(x - y) < 24) return [255, 193, 7, 255];
  return [0, 0, 0, 0];
});

const psd = {
  width: W,
  height: H,
  children: [
    {
      name: "Background Gradient",
      left: 0,
      top: 0,
      right: W,
      bottom: H,
      opacity: 1,
      hidden: false,
      imageData: background,
    },
    {
      name: "Shapes",
      left: 0,
      top: 0,
      right: W,
      bottom: H,
      opacity: 1,
      hidden: false,
      children: [
        {
          name: "Red Circle",
          left: 0,
          top: 0,
          right: W,
          bottom: H,
          opacity: 1,
          hidden: false,
          imageData: circle,
        },
        {
          name: "Teal Rectangle",
          left: 0,
          top: 0,
          right: W,
          bottom: H,
          opacity: 1,
          hidden: false,
          imageData: rect,
        },
      ],
    },
    {
      name: "Yellow Stripe",
      left: 0,
      top: 0,
      right: W,
      bottom: H,
      opacity: 0.9,
      hidden: false,
      blendMode: "normal",
      imageData: stripe,
    },
  ],
  canvasImageData: makeImageData(W, H, (x, y) => {
    // composite approximation for the merged preview
    const bg = background.data;
    const ci = (y * W + x) * 4;
    let r = bg[ci];
    let g = bg[ci + 1];
    let b = bg[ci + 2];
    const apply = (layer, alpha) => {
      const li = (y * W + x) * 4;
      const a = (layer.data[li + 3] / 255) * alpha;
      if (a > 0) {
        r = Math.round(layer.data[li] * a + r * (1 - a));
        g = Math.round(layer.data[li + 1] * a + g * (1 - a));
        b = Math.round(layer.data[li + 2] * a + b * (1 - a));
      }
    };
    apply(circle, 1);
    apply(rect, 1);
    apply(stripe, 0.9);
    return [r, g, b, 255];
  }),
};

// Write PSD
const psdBuffer = writePsd(psd, { generateThumbnail: true });
fs.writeFileSync(
  path.join(psdDir, "sample-photoshop-document.psd"),
  Buffer.from(psdBuffer),
);
console.log(`PSD written: ${psdBuffer.byteLength} bytes`);

// Write PSB (same document, Large Document Format)
const psbBuffer = writePsd(psd, { psb: true, generateThumbnail: true });
fs.writeFileSync(
  path.join(psbDir, "sample-photoshop-large-document.psb"),
  Buffer.from(psbBuffer),
);
console.log(`PSB written: ${psbBuffer.byteLength} bytes`);

// ---- Verification: read both back ----
const psdRead = readPsd(psdBuffer, {
  skipLayerImageData: true,
  skipThumbnail: true,
});
console.log("\nPSD read-back:", {
  width: psdRead.width,
  height: psdRead.height,
  channels: psdRead.channels,
  bitsPerChannel: psdRead.bitsPerChannel,
  colorMode: psdRead.colorMode,
  layerCount: psdRead.children?.length,
});

const psbRead = readPsd(psbBuffer, {
  skipLayerImageData: true,
  skipThumbnail: true,
});
console.log("\nPSB read-back:", {
  width: psbRead.width,
  height: psbRead.height,
  channels: psbRead.channels,
  bitsPerChannel: psbRead.bitsPerChannel,
  colorMode: psbRead.colorMode,
  layerCount: psbRead.children?.length,
});

// Verify PSB header: 8BPS + version 2
const head = new Uint8Array(psbBuffer, 0, 6);
const sig = String.fromCharCode(head[0], head[1], head[2], head[3]);
const version = (head[4] << 8) | head[5];
console.log(
  `\nPSB header signature: ${sig}, version: ${version} (expect 8BPS / 2)`,
);

const psdHead = new Uint8Array(psdBuffer, 0, 6);
const psdSig = String.fromCharCode(
  psdHead[0],
  psdHead[1],
  psdHead[2],
  psdHead[3],
);
const psdVersion = (psdHead[4] << 8) | psdHead[5];
console.log(
  `PSD header signature: ${psdSig}, version: ${psdVersion} (expect 8BPS / 1)`,
);

// Verify layer tree structure on PSB
const dump = (layers, depth = 0) => {
  for (const l of layers ?? []) {
    console.log(
      `${"  ".repeat(depth)}- ${l.name} [${l.children ? "group" : "layer"}] hidden=${!!l.hidden} opacity=${l.opacity}`,
    );
    if (l.children) dump(l.children, depth + 1);
  }
};
console.log("\nPSB layer tree:");
dump(psbRead.children);
