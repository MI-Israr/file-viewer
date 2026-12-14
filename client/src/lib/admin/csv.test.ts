import { describe, it, expect } from "vitest";
import { csvField, toCsv } from "./csv";

describe("csvField", () => {
  it("passes ordinary values through untouched", () => {
    expect(csvField("csv")).toBe("csv");
    expect(csvField(42)).toBe("42");
    expect(csvField(0)).toBe("0");
    expect(csvField(true)).toBe("true");
  });

  it("renders null and undefined as empty", () => {
    expect(csvField(null)).toBe("");
    expect(csvField(undefined)).toBe("");
  });

  describe("CSV quoting", () => {
    it("quotes a value containing a comma", () => {
      expect(csvField("csv, tsv")).toBe('"csv, tsv"');
    });

    it("doubles inner quotes", () => {
      expect(csvField('say "hello"')).toBe('"say ""hello"""');
    });

    it("quotes values containing newlines", () => {
      expect(csvField("line one\nline two")).toBe('"line one\nline two"');
      expect(csvField("line one\r\nline two")).toBe('"line one\r\nline two"');
    });
  });

  /*
   * The part that actually matters for safety.
   *
   * Excel and Google Sheets execute a cell starting with =, +, - or @ when
   * the file is opened. Search terms in these exports are typed by visitors,
   * so without a guard a crafted term becomes a payload in whoever opens the
   * spreadsheet — including someone forwarding it to a CEO.
   */
  describe("formula injection", () => {
    it.each([
      ["=1+1", "'=1+1"],
      // No comma, quote or newline, so only the apostrophe guard applies —
      // CSV quoting would be redundant here.
      ["=cmd|'/c calc'!A1", "'=cmd|'/c calc'!A1"],
      ["+1234567890", "'+1234567890"],
      ["-1+1", "'-1+1"],
      ["@SUM(A1:A9)", "'@SUM(A1:A9)"],
      ["\tSUM(A1)", "'\tSUM(A1)"],
      ["\r=1+1", `"'\r=1+1"`],
    ])("neutralises %s", (input, expected) => {
      expect(csvField(input)).toBe(expected);
    });

    it("does not mangle values that merely contain those characters", () => {
      // A minus inside a word is not a formula, and prefixing it would
      // corrupt real data such as a viewer id or a date.
      expect(csvField("mdb-viewer")).toBe("mdb-viewer");
      expect(csvField("2026-09-12")).toBe("2026-09-12");
      expect(csvField("a=b")).toBe("a=b");
      expect(csvField("me@example.com")).toBe("me@example.com");
    });

    it("quotes and escapes a hostile value that also contains a comma", () => {
      expect(csvField('=HYPERLINK("http://x","click")')).toBe(
        `"'=HYPERLINK(""http://x"",""click"")"`,
      );
    });
  });
});

describe("toCsv", () => {
  it("returns empty for no rows", () => {
    expect(toCsv([])).toBe("");
  });

  it("writes a header from the first row's keys, in order", () => {
    const csv = toCsv([
      { viewer_id: "csv", opens: 10 },
      { viewer_id: "psd", opens: 3 },
    ]);
    const lines = csv.replace(/^﻿/, "").split("\r\n");
    expect(lines[0]).toBe("viewer_id,opens");
    expect(lines[1]).toBe("csv,10");
    expect(lines[2]).toBe("psd,3");
  });

  // Both are for Excel on Windows, which is where these files get opened.
  it("starts with a byte-order mark and uses CRLF", () => {
    const csv = toCsv([{ a: 1 }]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(csv).toContain("\r\n");
  });

  it("keeps column alignment when a later row is missing a key", () => {
    const csv = toCsv([
      { a: 1, b: 2 },
      { a: 3 } as Record<string, unknown>,
    ]);
    const lines = csv.replace(/^﻿/, "").trimEnd().split("\r\n");
    expect(lines[0]).toBe("a,b");
    // The missing value becomes empty rather than shifting the row left.
    expect(lines[2]).toBe("3,");
  });

  it("escapes a hostile search term inside a full document", () => {
    const csv = toCsv([{ term: "=1+1", searches: 4 }]);
    expect(csv).toContain("'=1+1");
    expect(csv).not.toContain(",=1+1");
  });
});
