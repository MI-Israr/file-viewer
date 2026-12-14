import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { DOMParser as XMLDOMParser } from "@xmldom/xmldom";
import {
  XPS_RELATIONSHIP_TYPES,
  detectFormatFromXml,
  classifyPart,
  normalisePartName,
  isUnsafePartName,
  hasDangerousXmlConstructs,
  getOrientation,
  xpsColorToSvg,
  xmlEscape,
} from "./xpsUtils";

describe("xpsUtils", () => {
  it("defines standard Microsoft XPS and OpenXPS relationship types", () => {
    expect(XPS_RELATIONSHIP_TYPES.fixedRepresentation).toBe(
      "http://schemas.microsoft.com/xps/2005/06/fixedrepresentation",
    );
    expect(XPS_RELATIONSHIP_TYPES.openXpsFixedRepresentation).toBe(
      "http://schemas.openxps.org/oxps/v1.0/fixedrepresentation",
    );
    expect(XPS_RELATIONSHIP_TYPES.fixedDocumentSequence).toBe(
      "http://schemas.microsoft.com/xps/2005/06/fixeddocumentsequence",
    );
    expect(XPS_RELATIONSHIP_TYPES.openXpsFixedDocumentSequence).toBe(
      "http://schemas.openxps.org/oxps/v1.0/fixeddocumentsequence",
    );
  });

  it("normalises part names correctly", () => {
    expect(normalisePartName("FixedDocumentSequence.fdseq")).toBe(
      "/FixedDocumentSequence.fdseq",
    );
    expect(normalisePartName("/_rels/.rels")).toBe("/_rels/.rels");
    expect(normalisePartName("\\_rels\\.rels")).toBe("/_rels/.rels");
  });

  it("detects unsafe part names", () => {
    expect(isUnsafePartName("/path/../secret.txt")).toBe(true);
    expect(isUnsafePartName("C:/Windows/system32")).toBe(true);
    expect(isUnsafePartName("/FixedDocumentSequence.fdseq")).toBe(false);
  });

  it("detects dangerous XML constructs", () => {
    expect(hasDangerousXmlConstructs("<!DOCTYPE foo [ <!ENTITY xxe ...> ]>")).toBe(true);
    expect(hasDangerousXmlConstructs("<FixedPage Width='816' Height='1056'/>")).toBe(false);
  });

  it("detects XPS and OpenXPS formats from XML", () => {
    const xpsXml = `<FixedDocumentSequence xmlns="http://schemas.microsoft.com/xps/2005/06"/>`;
    const oxpsXml = `<FixedDocumentSequence xmlns="http://schemas.openxps.org/oxps/v1.0"/>`;
    expect(detectFormatFromXml(xpsXml)).toBe("xps");
    expect(detectFormatFromXml(oxpsXml)).toBe("oxps");
  });

  it("correctly classifies parts", () => {
    expect(classifyPart("/[Content_Types].xml")).toBe("content-types");
    expect(classifyPart("/_rels/.rels")).toBe("relationship");
    expect(classifyPart("/FixedDocumentSequence.fdseq")).toBe("fixed-document-sequence");
    expect(classifyPart("/FixedDocument.fdoc")).toBe("fixed-document");
    expect(classifyPart("/FixedPage1.fpage")).toBe("fixed-page");
  });

  it("successfully parses sample XPS and OpenXPS packages with xmldom", async () => {
    const xpsPath = path.resolve(process.cwd(), "public/samples/xps/sample-document.xps");
    const oxpsPath = path.resolve(process.cwd(), "public/samples/xps/sample-openxps.oxps");

    for (const filePath of [xpsPath, oxpsPath]) {
      expect(fs.existsSync(filePath)).toBe(true);
      const buffer = fs.readFileSync(filePath);
      const zip = await JSZip.loadAsync(buffer);

      const relsText = await zip.file("_rels/.rels")?.async("text");
      expect(relsText).toBeDefined();

      const parser = new XMLDOMParser({ onError: () => {} });
      const relsDoc = parser.parseFromString(relsText!, "text/xml");
      const relElements = relsDoc.getElementsByTagName("Relationship");
      expect(relElements.length).toBeGreaterThan(0);

      const relType = relElements[0].getAttribute("Type") || "";
      const isSeqRel =
        relType.includes("fixedrepresentation") ||
        relType.includes("fixeddocumentsequence") ||
        relType.includes("documentsequence");
      expect(isSeqRel).toBe(true);

      const target = relElements[0].getAttribute("Target") || "";
      const targetPart = target.replace(/^\//, "");
      const fdsText = await zip.file(targetPart)?.async("text");
      expect(fdsText).toBeDefined();

      const fdsDoc = parser.parseFromString(fdsText!, "text/xml");
      const docRefs = fdsDoc.getElementsByTagName("DocumentReference");
      expect(docRefs.length).toBeGreaterThan(0);
    }
  });
});
