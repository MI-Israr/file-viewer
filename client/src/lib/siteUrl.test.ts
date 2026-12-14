import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getRequestOrigin, getConfiguredSiteUrl } from "@/lib/siteUrl";

const mk = (headers: Record<string, string>, url = "http://0.0.0.0:3000/auth/callback") =>
  new Request(url, { headers });

describe("getRequestOrigin", () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;
  beforeEach(() => { delete process.env.NEXT_PUBLIC_SITE_URL; });
  afterEach(() => { process.env.NEXT_PUBLIC_SITE_URL = original; });

  it("rewrites the 0.0.0.0 bind address to a browsable host", () => {
    expect(getRequestOrigin(mk({ host: "0.0.0.0:3000" }))).toBe("http://localhost:3000");
  });

  it("keeps a normal localhost dev origin", () => {
    expect(getRequestOrigin(mk({ host: "localhost:3000" }))).toBe("http://localhost:3000");
  });

  it("uses the forwarded host and scheme behind a reverse proxy", () => {
    expect(getRequestOrigin(mk({
      host: "localhost:3000",
      "x-forwarded-host": "fileviewerhub.com",
      "x-forwarded-proto": "https",
    }))).toBe("https://fileviewerhub.com");
  });

  it("takes the first scheme from a proxy chain", () => {
    expect(getRequestOrigin(mk({
      host: "localhost:3000",
      "x-forwarded-host": "fileviewerhub.com",
      "x-forwarded-proto": "https, http",
    }))).toBe("https://fileviewerhub.com");
  });

  it("assumes https for a public host with no forwarded scheme", () => {
    expect(getRequestOrigin(mk({ host: "fileviewerhub.com" }))).toBe("https://fileviewerhub.com");
  });

  it("prefers the configured site url over any header", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://fileviewerhub.com/";
    expect(getRequestOrigin(mk({ host: "0.0.0.0:3000" }))).toBe("https://fileviewerhub.com");
    expect(getConfiguredSiteUrl()).toBe("https://fileviewerhub.com");
  });

  it("always yields a URL the browser can parse", () => {
    for (const h of [{ host: "0.0.0.0:3000" }, { host: "localhost:3000" }, { host: "fileviewerhub.com" }]) {
      const origin = getRequestOrigin(mk(h));
      expect(() => new URL("/login", origin)).not.toThrow();
      expect(origin).toMatch(/^https?:\/\/[^/]+$/);
    }
  });
});
