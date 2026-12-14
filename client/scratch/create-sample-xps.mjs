/**
 * Script to generate copyright-safe sample XPS and OXPS files.
 * Creates valid ZIP-based OPC packages with FixedPage markup, text, and shapes.
 *
 * Run: node scratch/create-sample-xps.mjs
 * Output:
 *   public/samples/xps/sample-document.xps
 *   public/samples/xps/sample-openxps.oxps
 */

import JSZip from "jszip";
import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";

// ─── XPS Namespace ───────────────────────────────────────────────────────────
const XPS_NS = "http://schemas.microsoft.com/xps/2005/06";
const OXPS_NS = "http://schemas.openxps.org/oxps/v1.0";

// ─── Content Types XML ───────────────────────────────────────────────────────
function contentTypesXml(isOpenXps) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="fpage" ContentType="${isOpenXps ? "application/oxps.fixedpage" : "application/vnd.ms-xps.fixedpage"}"/>
  <Default Extension="fdoc" ContentType="${isOpenXps ? "application/oxps.document" : "application/vnd.ms-xps.document"}"/>
  <Default Extension="fds" ContentType="${isOpenXps ? "application/oxps.documentsequence" : "application/vnd.ms-xps.documentsequence"}"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/FixedDocumentSequence.fdseq" ContentType="${isOpenXps ? "application/oxps.documentsequence" : "application/vnd.ms-xps.documentsequence"}"/>
  <Override PartName="/FixedDocument.fdoc" ContentType="${isOpenXps ? "application/oxps.document" : "application/vnd.ms-xps.document"}"/>
  <Override PartName="/FixedPage1.fpage" ContentType="${isOpenXps ? "application/oxps.fixedpage" : "application/vnd.ms-xps.fixedpage"}"/>
  <Override PartName="/FixedPage2.fpage" ContentType="${isOpenXps ? "application/oxps.fixedpage" : "application/vnd.ms-xps.fixedpage"}"/>
  <Override PartName="/FixedPage3.fpage" ContentType="${isOpenXps ? "application/oxps.fixedpage" : "application/vnd.ms-xps.fixedpage"}"/>
  <Override PartName="/FixedPage4.fpage" ContentType="${isOpenXps ? "application/oxps.fixedpage" : "application/vnd.ms-xps.fixedpage"}"/>
  <Override PartName="/FixedPage5.fpage" ContentType="${isOpenXps ? "application/oxps.fixedpage" : "application/vnd.ms-xps.fixedpage"}"/>
</Types>`;
}

// ─── Root Relationships ──────────────────────────────────────────────────────
function rootRelsXml(isOpenXps) {
  const fdsRelType = isOpenXps
    ? "http://schemas.openxps.org/oxps/v1.0/fixedrepresentation"
    : "http://schemas.microsoft.com/xps/2005/06/fixedrepresentation";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="R1" Type="${fdsRelType}" Target="/FixedDocumentSequence.fdseq"/>
</Relationships>`;
}

// ─── FixedDocumentSequence ──────────────────────────────────────────────────
function fixedDocumentSequenceXml(isOpenXps) {
  const ns = isOpenXps ? OXPS_NS : XPS_NS;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<FixedDocumentSequence xmlns="${ns}">
  <DocumentReference Source="/FixedDocument.fdoc"/>
</FixedDocumentSequence>`;
}

// ─── FixedDocument ───────────────────────────────────────────────────────────
function fixedDocumentXml(isOpenXps) {
  const ns = isOpenXps ? OXPS_NS : XPS_NS;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<FixedDocument xmlns="${ns}">
  <PageReference Source="/FixedPage1.fpage"/>
  <PageReference Source="/FixedPage2.fpage"/>
  <PageReference Source="/FixedPage3.fpage"/>
  <PageReference Source="/FixedPage4.fpage"/>
  <PageReference Source="/FixedPage5.fpage"/>
</FixedDocument>`;
}

// ─── FixedPage ───────────────────────────────────────────────────────────────
function fixedPageXml(isOpenXps, pageNum, width, height, content) {
  const ns = isOpenXps ? OXPS_NS : XPS_NS;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<FixedPage xmlns="${ns}" Width="${width}" Height="${height}" xml:lang="en-US">
${content}
</FixedPage>`;
}

// ─── Page Content Generators ─────────────────────────────────────────────────

function page1Content() {
  // Title page — portrait
  return `  <Glyphs UnicodeString="FileViewerHub Sample XPS" OriginX="80" OriginY="100" FontRenderingEmSize="36" Fill="#1a237e" Indices=""/>
  <Glyphs UnicodeString="Page 1 — Title Page" OriginX="80" OriginY="160" FontRenderingEmSize="18" Fill="#333333" Indices=""/>
  <Path Data="M 80,200 L 736,200" Stroke="#1a237e" StrokeThickness="2" Fill="transparent"/>
  <Glyphs UnicodeString="This is a copyright-safe sample document for testing the XPS viewer." OriginX="80" OriginY="260" FontRenderingEmSize="14" Fill="#555555" Indices=""/>
  <Glyphs UnicodeString="It contains text, vector shapes, and multiple page sizes." OriginX="80" OriginY="290" FontRenderingEmSize="14" Fill="#555555" Indices=""/>
  <Path Data="M 80,350 L 200,350 L 200,450 L 80,450 Z" Stroke="#e91e63" StrokeThickness="3" Fill="#fce4ec"/>
  <Path Data="M 300,350 C 300,300 400,300 400,350 C 400,400 300,400 300,350 Z" Stroke="#4caf50" StrokeThickness="2" Fill="#e8f5e9"/>
  <Path Data="M 500,350 L 600,400 L 500,450 L 400,400 Z" Stroke="#ff9800" StrokeThickness="2" Fill="#fff3e0"/>`;
}

function page2Content() {
  // Text page — portrait
  return `  <Glyphs UnicodeString="Page 2 — Text Content" OriginX="80" OriginY="80" FontRenderingEmSize="24" Fill="#1a237e" Indices=""/>
  <Path Data="M 80,100 L 736,100" Stroke="#cccccc" StrokeThickness="1" Fill="transparent"/>
  <Glyphs UnicodeString="Lorem ipsum dolor sit amet, consectetur adipiscing elit." OriginX="80" OriginY="150" FontRenderingEmSize="12" Fill="#333333" Indices=""/>
  <Glyphs UnicodeString="Sed do eiusmod tempor incididunt ut labore et dolore magna." OriginX="80" OriginY="180" FontRenderingEmSize="12" Fill="#333333" Indices=""/>
  <Glyphs UnicodeString="Ut enim ad minim veniam, quis nostrud exercitation ullamco." OriginX="80" OriginY="210" FontRenderingEmSize="12" Fill="#333333" Indices=""/>
  <Glyphs UnicodeString="Duis aute irure dolor in reprehenderit in voluptate velit." OriginX="80" OriginY="240" FontRenderingEmSize="12" Fill="#333333" Indices=""/>
  <Glyphs UnicodeString="Excepteur sint occaecat cupidatat non proident sunt in culpa." OriginX="80" OriginY="270" FontRenderingEmSize="12" Fill="#333333" Indices=""/>
  <Glyphs UnicodeString="Search test: invoice number 88321" OriginX="80" OriginY="350" FontRenderingEmSize="14" Fill="#e91e63" Indices=""/>
  <Glyphs UnicodeString="Another search term: quarterly report" OriginX="80" OriginY="380" FontRenderingEmSize="14" Fill="#e91e63" Indices=""/>`;
}

function page3Content() {
  // Landscape page
  return `  <Glyphs UnicodeString="Page 3 — Landscape Page" OriginX="80" OriginY="80" FontRenderingEmSize="24" Fill="#1a237e" Indices=""/>
  <Path Data="M 80,120 L 1000,120" Stroke="#1a237e" StrokeThickness="2" Fill="transparent"/>
  <Path Data="M 100,200 L 300,200 L 300,400 L 100,400 Z" Stroke="#2196f3" StrokeThickness="2" Fill="#e3f2fd"/>
  <Path Data="M 400,200 C 400,150 600,150 600,200 C 600,250 400,250 400,200 Z" Stroke="#4caf50" StrokeThickness="2" Fill="#e8f5e9"/>
  <Path Data="M 700,200 L 800,300 L 700,400 L 600,300 Z" Stroke="#ff9800" StrokeThickness="2" Fill="#fff3e0"/>
  <Glyphs UnicodeString="This page is in landscape orientation (1056 x 816 units)." OriginX="80" OriginY="500" FontRenderingEmSize="14" Fill="#555555" Indices=""/>`;
}

function page4Content() {
  // Mixed content
  return `  <Glyphs UnicodeString="Page 4 — Mixed Content" OriginX="80" OriginY="80" FontRenderingEmSize="24" Fill="#1a237e" Indices=""/>
  <Path Data="M 80,100 L 736,100" Stroke="#cccccc" StrokeThickness="1" Fill="transparent"/>
  <Glyphs UnicodeString="Vector shapes and text on the same page." OriginX="80" OriginY="150" FontRenderingEmSize="14" Fill="#333333" Indices=""/>
  <Path Data="M 80,200 L 200,200 L 200,300 L 80,300 Z" Stroke="#9c27b0" StrokeThickness="2" Fill="#f3e5f5"/>
  <Path Data="M 300,200 C 300,170 400,170 400,200 C 400,230 300,230 300,200 Z" Stroke="#00bcd4" StrokeThickness="2" Fill="#e0f7fa"/>
  <Glyphs UnicodeString="Search test: payment due date" OriginX="80" OriginY="400" FontRenderingEmSize="14" Fill="#e91e63" Indices=""/>
  <Glyphs UnicodeString="Another search term: contract agreement" OriginX="80" OriginY="430" FontRenderingEmSize="14" Fill="#e91e63" Indices=""/>`;
}

function page5Content() {
  // Final page
  return `  <Glyphs UnicodeString="Page 5 — Final Page" OriginX="80" OriginY="80" FontRenderingEmSize="24" Fill="#1a237e" Indices=""/>
  <Path Data="M 80,100 L 736,100" Stroke="#1a237e" StrokeThickness="2" Fill="transparent"/>
  <Glyphs UnicodeString="This is the last page of the sample document." OriginX="80" OriginY="150" FontRenderingEmSize="14" Fill="#333333" Indices=""/>
  <Glyphs UnicodeString="Thank you for testing the FileViewerHub XPS viewer." OriginX="80" OriginY="180" FontRenderingEmSize="14" Fill="#333333" Indices=""/>
  <Path Data="M 80,250 L 736,250" Stroke="#cccccc" StrokeThickness="1" Fill="transparent"/>
  <Glyphs UnicodeString="FileViewerHub — Free Online File Viewers" OriginX="80" OriginY="300" FontRenderingEmSize="12" Fill="#888888" Indices=""/>`;
}

// ─── Create a minimal PNG image (1x1 blue pixel) ─────────────────────────────
function createMinimalPng() {
  // 1x1 blue pixel PNG
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  const ihdrType = Buffer.from("IHDR");
  const ihdrCrc = Buffer.from([0x90, 0x77, 0x53, 0xde]);
  const ihdr = Buffer.concat([Buffer.from([0, 0, 0, 13]), ihdrType, ihdrData, ihdrCrc]);

  // IDAT — minimal compressed data for 1 blue pixel
  const idatData = Buffer.from([0x78, 0x9c, 0x62, 0x00, 0x02, 0x00, 0x00, 0x05, 0x00, 0x01]);
  const idatType = Buffer.from("IDAT");
  const idatCrc = Buffer.from([0xbd, 0x0d, 0x5b, 0x4f]);
  const idatLen = Buffer.alloc(4);
  idatLen.writeUInt32BE(idatData.length, 0);
  const idat = Buffer.concat([idatLen, idatType, idatData, idatCrc]);

  const iendType = Buffer.from("IEND");
  const iendCrc = Buffer.from([0xae, 0x42, 0x60, 0x82]);
  const iend = Buffer.concat([Buffer.from([0, 0, 0, 0]), iendType, iendCrc]);

  return Buffer.concat([signature, ihdr, idat, iend]);
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function createSample(isOpenXps, outputPath) {
  const zip = new JSZip();

  // [Content_Types].xml
  zip.file("[Content_Types].xml", contentTypesXml(isOpenXps));

  // Root relationships
  zip.folder("_rels").file(".rels", rootRelsXml(isOpenXps));

  // FixedDocumentSequence
  zip.file("FixedDocumentSequence.fdseq", fixedDocumentSequenceXml(isOpenXps));

  // FixedDocument
  zip.file("FixedDocument.fdoc", fixedDocumentXml(isOpenXps));

  // Pages — portrait (816x1056) and landscape (1056x816)
  zip.file("FixedPage1.fpage", fixedPageXml(isOpenXps, 1, 816, 1056, page1Content()));
  zip.file("FixedPage2.fpage", fixedPageXml(isOpenXps, 2, 816, 1056, page2Content()));
  zip.file("FixedPage3.fpage", fixedPageXml(isOpenXps, 3, 1056, 816, page3Content()));
  zip.file("FixedPage4.fpage", fixedPageXml(isOpenXps, 4, 816, 1056, page4Content()));
  zip.file("FixedPage5.fpage", fixedPageXml(isOpenXps, 5, 816, 1056, page5Content()));

  // Add a minimal image resource
  zip.folder("resources").file("sample.png", createMinimalPng());

  const buffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, buffer);
  console.log(`Sample ${isOpenXps ? "OXPS" : "XPS"} created: ${outputPath} (${buffer.length} bytes)`);
}

async function main() {
  await createSample(false, "public/samples/xps/sample-document.xps");
  await createSample(true, "public/samples/xps/sample-openxps.oxps");
  console.log("Done!");
}

main().catch(console.error);