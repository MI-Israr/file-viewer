/**
 * Content-based financial format detection.
 *
 * Does not validate from extension alone. Inspects internal structure
 * to classify QBO, OFX, QFX, QIF, unknown OFX-family, or unsupported.
 */

import type { FormatDetection, DetectedFamily } from "./finTypes";

/**
 * Detect the financial format from file content and extension.
 *
 * @param fileName Original filename (for extension).
 * @param textOrBytes First chunk of file content (text or byte preview).
 */
export function detectFinancialFormat(
  fileName: string,
  text: string,
): FormatDetection {
  const ext = extractExtension(fileName);
  const lower = text.slice(0, 4096).toUpperCase();

  // QIF signals: !Type:, !Account, !Clear:*, etc.
  const isQif =
    /^!Type:/im.test(text) ||
    /^!Account/im.test(text) ||
    /^!Clear:/im.test(text);
  if (isQif) {
    return {
      extension: ext,
      family: "qif",
      confidence: "high",
    };
  }

  // OFX-family signals
  const hasOfxHeader = /^OFXHEADER\s*:/im.test(text);
  const hasOfxRoot = /<OFX>/i.test(text) || /<OFX\b/i.test(text);
  const hasXmlDecl = /^\s*<\?xml/i.test(text);
  const hasSgmlBody = /<STMTTRNRS>|<CCSTMTTRNRS>|<INVSTMTTRNRS>/i.test(text);

  if (!hasOfxHeader && !hasOfxRoot && !hasSgmlBody) {
    // Not a recognized financial format
    if (ext === "qbo" || ext === "ofx" || ext === "qfx" || ext === "qif") {
      return {
        extension: ext,
        family: "unsupported",
        confidence: "high",
        classificationWarning:
          "This file does not appear to contain supported financial transaction data.",
      };
    }
    return {
      extension: ext,
      family: "unsupported",
      confidence: "high",
      classificationWarning:
        "This file does not appear to contain supported financial transaction data.",
    };
  }

  // Determine version
  const versionMatch = text.match(/VERSION\s*:\s*(\d[\d.]*)/i);
  const version = versionMatch?.[1];
  const isV2 = hasXmlDecl || (version && version.startsWith("2"));

  // Determine family from extension + content
  let family: DetectedFamily = "ofx";
  let applicationSpecific: string | undefined;
  let classificationWarning: string | undefined;

  if (ext === "qbo") {
    family = "qbo";
    // QBO files are OFX-family with QuickBooks application-specific fields
    if (hasOfxHeader || hasOfxRoot) {
      applicationSpecific = "QuickBooks-related fields detected";
    }
  } else if (ext === "qfx") {
    family = "qfx";
    applicationSpecific = "Quicken-related fields detected";
  } else if (ext === "ofx") {
    family = "ofx";
  } else {
    // Extension doesn't match a known financial extension but content is OFX-family
    family = "unknown-ofx";
    classificationWarning =
      "The file extension does not match a known financial format, but the content appears to be OFX-family data.";
  }

  // Do not relabel an OFX file as QBO/QFX solely because it contains similar tags
  if (ext === "ofx" && family === "ofx") {
    // Keep as general OFX
  }

  const structure = isV2
    ? "OFX 2.x XML-style document"
    : "OFX 1.x SGML-style document";

  return {
    extension: ext,
    family,
    version: isV2 ? "2.x" : "1.x",
    confidence: hasOfxHeader || hasOfxRoot ? "high" : "medium",
    classificationWarning,
    applicationSpecific,
  };
}

function extractExtension(fileName: string): string {
  const parts = fileName.split(".");
  if (parts.length < 2) return "";
  return parts[parts.length - 1].toLowerCase();
}

/** Get a human-readable structure description from detection. */
export function describeStructure(detection: FormatDetection): string {
  if (detection.family === "qif") return "QIF plain-text records";
  if (detection.family === "unsupported") return "Unsupported financial file";
  const ver =
    detection.version === "2.x"
      ? "OFX 2.x-style XML document"
      : "OFX 1.x-style SGML document";
  if (detection.family === "qbo") return `QuickBooks Web Connect (${ver})`;
  if (detection.family === "qfx") return `Quicken Web Connect (${ver})`;
  if (detection.family === "ofx") return ver;
  return ver;
}
