import { describe, it, expect } from "vitest";
import {
  clampExtension,
  clampInt,
  clampRoute,
  clampString,
  normalizeEvent,
  parseUserAgent,
} from "./ingest";

describe("parseUserAgent", () => {
  // The ordering traps: Edge and Opera claim to be Chrome, Chrome claims to
  // be Safari. Getting this wrong makes the browser breakdown useless.
  it.each([
    [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36 Edg/120",
      "Edge",
      "Windows",
      "desktop",
    ],
    [
      "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36 OPR/106",
      "Opera",
      "Windows",
      "desktop",
    ],
    [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
      "Chrome",
      "Windows",
      "desktop",
    ],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15",
      "Safari",
      "macOS",
      "desktop",
    ],
    [
      "Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0",
      "Firefox",
      "Linux",
      "desktop",
    ],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",
      "Safari",
      "iOS",
      "mobile",
    ],
    [
      "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
      "Safari",
      "iOS",
      "tablet",
    ],
    [
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
      "Chrome",
      "Android",
      "mobile",
    ],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) FxiOS/121.0 Mobile/15E148 Safari/605.1.15",
      "Firefox",
      "iOS",
      "mobile",
    ],
  ])("classifies %s", (ua, browser, os, device) => {
    const parsed = parseUserAgent(ua);
    expect(parsed.browser).toBe(browser);
    expect(parsed.os).toBe(os);
    expect(parsed.device).toBe(device);
  });

  it("never throws on junk", () => {
    expect(parseUserAgent("")).toEqual({
      browser: "Other",
      os: "Other",
      device: "desktop",
    });
    expect(parseUserAgent("!!!").browser).toBe("Other");
  });
});

describe("clampString", () => {
  it("keeps ordinary text, including spaces and punctuation", () => {
    // The bug this guards: an over-broad sanitiser once stripped spaces and
    // hyphens, which would have mangled every search term.
    expect(clampString("open my csv file", 80)).toBe("open my csv file");
    expect(clampString("mdb / accdb viewer", 80)).toBe("mdb / accdb viewer");
    expect(clampString("e-mail attachment", 80)).toBe("e-mail attachment");
  });

  it("keeps non-ASCII text", () => {
    expect(clampString("tabla de datos", 80)).toBe("tabla de datos");
    expect(clampString("Fichier CSV — accents", 80)).toBe(
      "Fichier CSV — accents",
    );
  });

  it("strips control characters but keeps the rest", () => {
    expect(clampString("csv\u0000viewer", 80)).toBe("csvviewer");
    expect(clampString("a\u001fb\u007fc", 80)).toBe("abc");
  });

  it("trims and bounds the length", () => {
    expect(clampString("   spaced   ", 80)).toBe("spaced");
    expect(clampString("x".repeat(200), 10)).toBe("x".repeat(10));
  });

  it("returns null for anything that is not usable text", () => {
    expect(clampString("", 10)).toBeNull();
    expect(clampString("   ", 10)).toBeNull();
    expect(clampString(undefined, 10)).toBeNull();
    expect(clampString(42, 10)).toBeNull();
    expect(clampString("\u0000\u0001", 10)).toBeNull();
  });
});

describe("clampRoute", () => {
  it("keeps the pathname", () => {
    expect(clampRoute("/csv-viewer")).toBe("/csv-viewer");
  });

  // A query string can carry anything, including a filename someone pasted.
  it("drops query strings and hashes", () => {
    expect(clampRoute("/csv-viewer?file=payroll.csv")).toBe("/csv-viewer");
    expect(clampRoute("/blog/post#section")).toBe("/blog/post");
  });
});

describe("clampExtension", () => {
  it("normalises what people actually send", () => {
    expect(clampExtension(".CSV")).toBe("csv");
    expect(clampExtension("csv")).toBe("csv");
    expect(clampExtension("sqlite3")).toBe("sqlite3");
  });

  it("rejects anything that is not an extension", () => {
    expect(clampExtension("../../etc/passwd")).toBe("etcpasswd");
    expect(clampExtension("")).toBeNull();
    expect(clampExtension(null)).toBeNull();
  });
});

describe("clampInt", () => {
  it("clamps into range and truncates", () => {
    expect(clampInt(5.7, 0, 10)).toBe(5);
    expect(clampInt(-5, 0, 10)).toBe(0);
    expect(clampInt(9999, 0, 10)).toBe(10);
  });

  it("returns null for non-numbers", () => {
    expect(clampInt("abc", 0, 10)).toBeNull();
    expect(clampInt(undefined, 0, 10)).toBeNull();
    expect(clampInt(NaN, 0, 10)).toBeNull();
    // Infinity is not finite, so it is rejected rather than clamped.
    expect(clampInt(Infinity, 0, 10)).toBeNull();
  });
});

describe("normalizeEvent", () => {
  it("accepts a well-formed event", () => {
    const row = normalizeEvent({
      name: "parse_error",
      viewerId: "CSV",
      extension: ".CSV",
      errorCode: "VIEWER_PARSER_FAILED",
      phase: "parsing",
      durationMs: 1234,
      source: "home",
      sizeBucket: "1-10MB",
    });
    expect(row).toMatchObject({
      name: "parse_error",
      viewer_id: "csv",
      extension: "csv",
      error_code: "VIEWER_PARSER_FAILED",
      phase: "parsing",
      duration_ms: 1234,
      source: "home",
    });
  });

  // The allowlist is what stops the table becoming a dumping ground.
  it.each([
    "made_up_event",
    "drop table events",
    "",
    "VIEWER_OPEN",
  ])("drops the unknown event name: %s", (name) => {
    expect(normalizeEvent({ name })).toBeNull();
  });

  it("drops non-objects", () => {
    expect(normalizeEvent(null)).toBeNull();
    expect(normalizeEvent("viewer_open")).toBeNull();
    expect(normalizeEvent(7)).toBeNull();
  });

  it("nulls an unrecognised source rather than storing it", () => {
    const row = normalizeEvent({ name: "viewer_click", source: "somewhere" });
    expect(row?.source).toBeNull();
  });

  it("lowercases and bounds a search label", () => {
    const row = normalizeEvent({
      name: "search",
      label: "  HOW TO OPEN A PSD  ",
      value: 0,
    });
    expect(row?.label).toBe("how to open a psd");
    expect(row?.value).toBe(0);
  });

  it("never carries a field it was not given", () => {
    const row = normalizeEvent({ name: "viewer_open" });
    expect(row).toEqual({
      name: "viewer_open",
      viewer_id: null,
      extension: null,
      size_bucket: null,
      error_code: null,
      phase: null,
      duration_ms: null,
      source: null,
      label: null,
      value: null,
    });
  });
});
