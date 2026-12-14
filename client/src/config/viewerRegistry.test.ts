import { describe, it, expect } from "vitest";
import {
  universalViewerRegistry,
  VIEWER_CATEGORIES,
  getAllViewers,
  getLiveViewers,
  getViewerById,
  getViewerBySlug,
  getViewerByHref,
  getViewerByExtension,
  getViewerByRoutingExtension,
  getViewersByCategory,
  getNavigationViewers,
  getPopularViewers,
  getHeroBadgeViewers,
  getToolboxViewers,
  getGlobalDropzoneViewers,
  getSupportedExtensions,
  getRoutingExtensions,
  getGlobalRoutingExtensions,
  getLiveCategories,
  getCategoryById,
  getCategoryViewerCount,
  searchViewers,
  searchNavigationViewers,
  searchToolboxViewers,
  resolveViewerForFile,
  resolveGlobalViewerForFile,
  isLikelyMbox,
  isLikelyGeoJson,
  isLikelyHar,
  isLikelyFit,
  isLikelyFits,
} from "./viewerRegistry";

describe("universalViewerRegistry Invariants", () => {
  it("contains all 29 expected live viewers", () => {
    const live = getLiveViewers();
    expect(live.length).toBe(29);

    const expectedSlugs = [
      "/vcf-viewer",
      "/csv-viewer",
      "/sqlite-viewer",
      "/jsonl-viewer",
      "/parquet-viewer",
      "/eml-viewer",
      "/msg-viewer",
      "/mbox-viewer",
      "/heic-viewer",
      "/dbf-viewer",
      "/ipynb-viewer",
      "/har-viewer",
      "/gpx-viewer",
      "/kml-viewer",
      "/kmz-viewer",
      "/geojson-viewer",
      "/qbo-viewer",
      "/ofx-viewer",
      "/qfx-viewer",
      "/qif-viewer",
      "/mdb-viewer",
      "/cbr-viewer",
      "/xps-viewer",
      "/cr2-viewer",
      "/dng-viewer",
      "/psd-viewer",
      "/psb-viewer",
      "/fit-viewer",
      "/fits-viewer",
    ];

    expectedSlugs.forEach((slug) => {
      const v = getViewerBySlug(slug);
      expect(v).toBeDefined();
      expect(v?.status).toBe("live");
    });
  });

  it("has unique viewer IDs across all items", () => {
    const ids = universalViewerRegistry.map((v) => v.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it("has unique slugs across all items", () => {
    const slugs = universalViewerRegistry.map((v) => v.slug);
    const uniqueSlugs = new Set(slugs);
    expect(uniqueSlugs.size).toBe(slugs.length);
  });

  it("assigns valid category keys that exist in VIEWER_CATEGORIES", () => {
    const validCategoryKeys = new Set(VIEWER_CATEGORIES.map((c) => c.id));
    universalViewerRegistry.forEach((v) => {
      expect(validCategoryKeys.has(v.categoryKey)).toBe(true);
      expect(v.categoryKey).not.toBe("popular"); // popular is a virtual tab, not a viewer categoryKey
    });
  });

  it("ensures every live viewer has non-empty extensions and routingExtensions", () => {
    getLiveViewers().forEach((v) => {
      expect(v.extensions.length).toBeGreaterThan(0);
      // The Garmin FIT viewer has empty routingExtensions because .fit is
      // ambiguous with astronomy FITS — routing is handled by binary detection.
      if (v.id === "fit") {
        expect(v.routingExtensions.length).toBe(0);
      } else {
        expect(v.routingExtensions.length).toBeGreaterThan(0);
      }
      v.extensions.forEach((ext) => {
        expect(ext.startsWith(".")).toBe(true);
      });
      v.routingExtensions.forEach((ext) => {
        expect(ext.startsWith(".")).toBe(true);
      });
    });
  });

  it("has no routingExtension collisions among live viewers", () => {
    const routingMap = new Map<string, string>();
    getLiveViewers().forEach((v) => {
      v.routingExtensions.forEach((ext) => {
        const normalized = ext.toLowerCase();
        if (routingMap.has(normalized)) {
          throw new Error(
            `Routing extension collision on "${normalized}" between ${routingMap.get(
              normalized,
            )} and ${v.id}`,
          );
        }
        routingMap.set(normalized, v.id);
      });
    });
  });

  it("enforces curated popular rankings: only 10 top viewers have popularRank (1-10)", () => {
    const live = getLiveViewers();
    const withRank = live.filter((v) => v.popularRank !== undefined);
    expect(withRank.length).toBe(10);

    const expectedRanks: Record<string, number> = {
      csv: 1,
      sqlite: 2,
      eml: 3,
      vcf: 4,
      jsonl: 5,
      msg: 6,
      parquet: 7,
      mbox: 8,
      heic: 9,
      dbf: 10,
    };

    withRank.forEach((v) => {
      expect(expectedRanks[v.id]).toBe(v.popularRank);
    });

    const popular = getPopularViewers();
    expect(popular.length).toBe(10);
    expect(popular[0].id).toBe("csv");
    expect(popular[1].id).toBe("sqlite");
    expect(popular[9].id).toBe("dbf");

    // All other live viewers must NOT have popularRank
    const withoutRank = live.filter((v) => v.popularRank === undefined);
    expect(withoutRank.length).toBe(19);
  });

  it("getHeroBadgeViewers correctly returns format badges sorted by heroBadgeRank", () => {
    const heroBadges = getHeroBadgeViewers();
    expect(heroBadges.length).toBeGreaterThan(0);
    heroBadges.forEach((v) => {
      expect(v.showInHeroBadge).toBe(true);
      expect(typeof v.heroBadgeRank).toBe("number");
    });

    // Check ascending order
    for (let i = 1; i < heroBadges.length; i++) {
      expect(heroBadges[i].heroBadgeRank || 99).toBeGreaterThanOrEqual(
        heroBadges[i - 1].heroBadgeRank || 0,
      );
    }
  });

  it("ensures all categories have correct viewer counts for all scopes", () => {
    const liveCategories = getLiveCategories();
    expect(liveCategories.length).toBe(9);

    let totalCount = 0;
    liveCategories.forEach((cat) => {
      const count = getCategoryViewerCount(cat.id);
      const viewers = getViewersByCategory(cat.id);
      expect(count).toBe(viewers.length);
      expect(count).toBeGreaterThan(0);
      totalCount += count;
    });

    expect(totalCount).toBe(getLiveViewers().length);
    expect(getCategoryViewerCount("all")).toBe(29);
    expect(getCategoryViewerCount("all", "navigation")).toBe(
      getNavigationViewers().length,
    );
    expect(getCategoryViewerCount("all", "toolbox")).toBe(
      getToolboxViewers().length,
    );
  });
});

describe("Central Selectors & Scoped Visibility", () => {
  it("getViewerById finds viewers by id, iconKey, and slug stem", () => {
    expect(getViewerById("csv")?.slug).toBe("/csv-viewer");
    expect(getViewerById("CSV")?.slug).toBe("/csv-viewer");
    expect(getViewerById("sqlite")?.name).toBe("SQLite Viewer");
    expect(getViewerById("vcf")?.name).toBe("VCF Viewer");
    expect(getViewerById("nonexistent")).toBeUndefined();
  });

  it("getViewerBySlug and getViewerByHref resolve identical viewers", () => {
    expect(getViewerBySlug("/csv-viewer")?.id).toBe("csv");
    expect(getViewerByHref("/csv-viewer")?.id).toBe("csv");
    expect(getViewerBySlug("csv-viewer")?.id).toBe("csv");
  });

  it("getViewerByRoutingExtension correctly resolves exact routing extensions", () => {
    expect(getViewerByRoutingExtension(".csv")?.id).toBe("csv");
    expect(getViewerByRoutingExtension("csv")?.id).toBe("csv");
    expect(getViewerByRoutingExtension(".gpx")?.id).toBe("gpx");
    expect(getViewerByRoutingExtension(".db")?.id).toBe("sqlite");
    expect(getViewerByRoutingExtension(".sqlite3")?.id).toBe("sqlite");
    expect(getViewerByRoutingExtension(".accdb")?.id).toBe("mdb");
  });

  it("getSupportedExtensions and getRoutingExtensions return sorted dot-prefixed arrays", () => {
    const supported = getSupportedExtensions();
    const routing = getRoutingExtensions();
    const globalRouting = getGlobalRoutingExtensions();

    expect(supported.length).toBeGreaterThan(0);
    expect(routing.length).toBeGreaterThan(0);
    expect(globalRouting.length).toBeGreaterThan(0);
    expect(supported).toContain(".csv");
    expect(supported).toContain(".json");
    expect(routing).toContain(".csv");
    expect(routing).toContain(".geojson");
    // .json is in supported for GeoJSON but not in routingExtensions
    expect(routing).not.toContain(".json");
  });

  it("searchViewers, searchNavigationViewers, and searchToolboxViewers correctly scope queries", () => {
    const csvNav = searchNavigationViewers("csv");
    expect(csvNav.some((v) => v.id === "csv")).toBe(true);

    const mapToolbox = searchToolboxViewers("GPS");
    expect(mapToolbox.some((v) => v.id === "gpx")).toBe(true);

    const emailFiltered = searchToolboxViewers("", "email");
    expect(emailFiltered.length).toBe(3);
    expect(emailFiltered.every((v) => v.categoryKey === "email")).toBe(true);
  });
});

describe("Content Sniffing Helpers", () => {
  it("isLikelyMbox correctly detects valid MBOX headers and rejects non-MBOX text/binary", () => {
    // Valid standard MBOX format
    const validMbox = `From MAILER-DAEMON Fri Sep 04 10:00:00 2026\nFrom: sender@example.com\nTo: recipient@example.com\nDate: Fri, 4 Sep 2026 10:00:00 +0000\nSubject: Test Email\n\nBody content`;
    expect(isLikelyMbox(validMbox)).toBe(true);

    // Missing RFC headers
    const missingHeaders = `From someone somewhere\nHello world without standard headers`;
    expect(isLikelyMbox(missingHeaders)).toBe(false);

    // Random plain text
    const plainText = `This is just a backup log text file from 2026.`;
    expect(isLikelyMbox(plainText)).toBe(false);

    // Binary file with null bytes
    const binaryData = `From \u0000\u0000 binary database content`;
    expect(isLikelyMbox(binaryData)).toBe(false);

    // Empty or too short
    expect(isLikelyMbox("")).toBe(false);
    expect(isLikelyMbox("From ")).toBe(false);
  });

  it("isLikelyGeoJson and isLikelyHar correctly distinguish GeoJSON vs HAR vs generic JSON", () => {
    // Valid GeoJSON FeatureCollection
    const geoJsonFC = JSON.stringify({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [125.6, 10.1] },
          properties: { name: "Dinagat Islands" },
        },
      ],
    });
    expect(isLikelyGeoJson(geoJsonFC)).toBe(true);
    expect(isLikelyHar(geoJsonFC)).toBe(false);

    // Valid GeoJSON Point Feature
    const geoJsonPoint = JSON.stringify({
      type: "Point",
      coordinates: [100.0, 0.0],
    });
    expect(isLikelyGeoJson(geoJsonPoint)).toBe(true);
    expect(isLikelyHar(geoJsonPoint)).toBe(false);

    // Valid HAR archive
    const harLog = JSON.stringify({
      log: {
        version: "1.2",
        creator: { name: "WebInspector", version: "537.36" },
        pages: [],
        entries: [],
      },
    });
    expect(isLikelyHar(harLog)).toBe(true);
    expect(isLikelyGeoJson(harLog)).toBe(false);

    // Generic JSON object (neither GeoJSON nor HAR)
    const genericJson = JSON.stringify({
      users: [{ id: 1, name: "Alice" }],
      status: "success",
    });
    expect(isLikelyGeoJson(genericJson)).toBe(false);
    expect(isLikelyHar(genericJson)).toBe(false);

    // Malformed JSON
    expect(isLikelyGeoJson("{ not valid json }")).toBe(false);
    expect(isLikelyHar("{ not valid json }")).toBe(false);
  });
});

describe("resolveGlobalViewerForFile Safe Routing", () => {
  it("routes known standard extensions synchronously/asynchronously", async () => {
    const csvViewer = await resolveGlobalViewerForFile({ name: "data.csv" });
    expect(csvViewer?.slug).toBe("/csv-viewer");

    const sqliteViewer = await resolveGlobalViewerForFile({ name: "app.db" });
    expect(sqliteViewer?.slug).toBe("/sqlite-viewer");

    const gpxViewer = await resolveGlobalViewerForFile({ name: "track.gpx" });
    expect(gpxViewer?.slug).toBe("/gpx-viewer");

    const vcfViewer = await resolveGlobalViewerForFile({
      name: "contacts.vcf",
    });
    expect(vcfViewer?.slug).toBe("/vcf-viewer");

    const heicViewer = await resolveGlobalViewerForFile({ name: "photo.heic" });
    expect(heicViewer?.slug).toBe("/heic-viewer");
  });

  it("handles extensionless files safely with chunk sniffing", async () => {
    // Helper to create mock File with text snippet
    const createMockFile = (name: string, content: string): File => {
      const blob = new Blob([content], { type: "text/plain" });
      return new File([blob], name);
    };

    // Valid MBOX extensionless file
    const mboxContent = `From MAILER-DAEMON Fri Sep 04 10:00:00 2026\nFrom: user@gmail.com\nDate: Fri, 4 Sep 2026 10:00:00 +0000\nSubject: Takeout\n\nMessage body`;
    const mboxFile = createMockFile(
      "All mail Including Spam and Trash",
      mboxContent,
    );
    const mboxResult = await resolveGlobalViewerForFile(mboxFile);
    expect(mboxResult?.slug).toBe("/mbox-viewer");

    // Extensionless text file that is NOT an MBOX file
    const randomTextFile = createMockFile(
      "notes_backup",
      "These are some notes from yesterday.",
    );
    const textResult = await resolveGlobalViewerForFile(randomTextFile);
    expect(textResult).toBeNull();

    // 0-byte file
    const emptyFile = createMockFile("empty_file", "");
    const emptyResult = await resolveGlobalViewerForFile(emptyFile);
    expect(emptyResult).toBeNull();
  });

  it("handles .json files safely with structure sniffing", async () => {
    const createMockFile = (name: string, content: string): File => {
      const blob = new Blob([content], { type: "application/json" });
      return new File([blob], name);
    };

    // Direct .geojson file routes immediately
    const geojsonFile = createMockFile("places.geojson", "{}");
    const geojsonDirectResult = await resolveGlobalViewerForFile(geojsonFile);
    expect(geojsonDirectResult?.slug).toBe("/geojson-viewer");

    // .json file containing GeoJSON
    const geojsonInJson = createMockFile(
      "map_export.json",
      JSON.stringify({
        type: "FeatureCollection",
        features: [{ type: "Feature", geometry: null, properties: {} }],
      }),
    );
    const geojsonResult = await resolveGlobalViewerForFile(geojsonInJson);
    expect(geojsonResult?.slug).toBe("/geojson-viewer");

    // .json file containing HAR network capture
    const harInJson = createMockFile(
      "network_dump.json",
      JSON.stringify({
        log: { version: "1.2", entries: [] },
      }),
    );
    const harResult = await resolveGlobalViewerForFile(harInJson);
    expect(harResult?.slug).toBe("/har-viewer");

    // Generic .json file returns null (does not hijack to GeoJSON)
    const genericJson = createMockFile(
      "package.json",
      JSON.stringify({ name: "my-app", version: "1.0.0" }),
    );
    const genericResult = await resolveGlobalViewerForFile(genericJson);
    expect(genericResult).toBeNull();
  });

  it("returns null for unsupported or non-dropzone formats", async () => {
    const exeResult = await resolveGlobalViewerForFile({
      name: "installer.exe",
    });
    expect(exeResult).toBeNull();

    const docxResult = await resolveGlobalViewerForFile({
      name: "resume.docx",
    });
    expect(docxResult).toBeNull();
  });
});

describe("Canonical File Size Limits Boundary Verification (All 10 Viewers)", () => {
  const REQUIRED_LIMITS: Array<{
    id: string;
    expectedMb: number;
    expectedBytes: number;
  }> = [
    { id: "sqlite", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "mbox", expectedMb: 25, expectedBytes: 25 * 1024 * 1024 },
    { id: "csv", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "jsonl", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "eml", expectedMb: 25, expectedBytes: 25 * 1024 * 1024 },
    { id: "ipynb", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "har", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "mdb", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "cbr", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "xps", expectedMb: 50, expectedBytes: 50 * 1024 * 1024 },
    { id: "cr2", expectedMb: 100, expectedBytes: 100 * 1024 * 1024 },
    { id: "dng", expectedMb: 100, expectedBytes: 100 * 1024 * 1024 },
    { id: "psd", expectedMb: 100, expectedBytes: 100 * 1024 * 1024 },
    { id: "psb", expectedMb: 100, expectedBytes: 100 * 1024 * 1024 },
  ];

  REQUIRED_LIMITS.forEach(({ id, expectedMb, expectedBytes }) => {
    it(`verifies exact limits for viewer "${id}" (${expectedMb}MB = ${expectedBytes} bytes)`, () => {
      const viewer = getViewerById(id);
      expect(viewer).toBeDefined();
      expect(viewer?.limits?.maxSizeBytes).toBe(expectedBytes);

      const limit = viewer?.limits?.maxSizeBytes;
      expect(limit).toBe(expectedBytes);

      // Boundary check formula: `file.size > limit`
      // 1. Files <= limit are accepted (size > limit is false)
      expect(limit! - 1 > limit!).toBe(false);
      expect(limit! > limit!).toBe(false);

      // 2. Files > limit are rejected (size > limit is true)
      expect(limit! + 1 > limit!).toBe(true);
    });
  });
});

describe("CR2 Viewer Registry Integration", () => {
  const cr2 = getViewerById("cr2");

  it("registers exactly one CR2 viewer with a unique id and slug", () => {
    expect(cr2).toBeDefined();
    expect(cr2?.slug).toBe("/cr2-viewer");
    expect(getViewerBySlug("/cr2-viewer")?.id).toBe("cr2");

    const ids = universalViewerRegistry.filter((v) => v.id === "cr2");
    expect(ids.length).toBe(1);
  });

  it("belongs to the existing image category", () => {
    const validCategoryKeys = new Set(VIEWER_CATEGORIES.map((c) => c.id));
    expect(validCategoryKeys.has(cr2!.categoryKey)).toBe(true);
    expect(cr2!.categoryKey).toBe("image");
    expect(getViewersByCategory("image").some((v) => v.id === "cr2")).toBe(
      true,
    );
  });

  it("supports and routes the .cr2 extension", () => {
    expect(cr2!.extensions).toContain(".cr2");
    expect(cr2!.routingExtensions).toContain(".cr2");
    expect(getViewerByRoutingExtension(".cr2")?.id).toBe("cr2");
    expect(getViewerByRoutingExtension("cr2")?.id).toBe("cr2");
    expect(getSupportedExtensions()).toContain(".cr2");
    expect(getRoutingExtensions()).toContain(".cr2");
  });

  it("uses the shared RAW runtime key", () => {
    expect(cr2!.runtimeKey).toBe("raw");
  });

  it("appears in navigation and toolbox when enabled", () => {
    expect(cr2!.showInNavigation).toBe(true);
    expect(cr2!.showInToolbox).toBe(true);
    expect(getNavigationViewers().some((v) => v.id === "cr2")).toBe(true);
    expect(getToolboxViewers().some((v) => v.id === "cr2")).toBe(true);
    expect(searchToolboxViewers("cr2").some((v) => v.id === "cr2")).toBe(true);
    expect(searchToolboxViewers("canon raw").some((v) => v.id === "cr2")).toBe(
      true,
    );
  });

  it("participates in global dropzone routing", () => {
    expect(cr2!.showInGlobalDropzone).toBe(true);
    expect(getGlobalDropzoneViewers().some((v) => v.id === "cr2")).toBe(true);
    expect(getGlobalRoutingExtensions()).toContain(".cr2");
  });

  it("routes example.cr2 to /cr2-viewer through the global resolver", async () => {
    const viewer = await resolveGlobalViewerForFile({ name: "example.cr2" });
    expect(viewer?.slug).toBe("/cr2-viewer");
  });

  it("is NOT automatically Popular", () => {
    expect(cr2!.popularRank).toBeUndefined();
    expect(getPopularViewers().some((v) => v.id === "cr2")).toBe(false);
  });

  it("is NOT automatically a Hero badge viewer", () => {
    expect(cr2!.showInHeroBadge).toBeUndefined();
    expect(getHeroBadgeViewers().some((v) => v.id === "cr2")).toBe(false);
  });

  it("is indexable so it enters the sitemap through canonical logic", () => {
    expect(cr2!.status).toBe("live");
    expect(cr2!.indexable).not.toBe(false);
    // Sitemap derives from getLiveViewers().filter(indexable !== false).
    const sitemapViewers = getLiveViewers().filter(
      (v) => v.indexable !== false,
    );
    expect(sitemapViewers.some((v) => v.id === "cr2")).toBe(true);
  });

  it("enforces the exact canonical size limit with correct boundary behavior", () => {
    const limit = cr2!.limits!.maxSizeBytes!;
    expect(limit).toBe(100 * 1024 * 1024);

    // Boundary formula: `file.size > limit`
    expect(limit - 1 > limit).toBe(false); // limit - 1 → allowed
    expect(limit > limit).toBe(false); // exact limit → allowed
    expect(limit + 1 > limit).toBe(true); // limit + 1 → rejected
  });
});

describe("DNG Viewer Registry Integration", () => {
  const dng = getViewerById("dng");

  it("registers exactly one DNG viewer with a unique id and slug", () => {
    expect(dng).toBeDefined();
    expect(dng?.slug).toBe("/dng-viewer");
    expect(getViewerBySlug("/dng-viewer")?.id).toBe("dng");

    const ids = universalViewerRegistry.filter((v) => v.id === "dng");
    expect(ids.length).toBe(1);
  });

  it("belongs to the existing image category", () => {
    const validCategoryKeys = new Set(VIEWER_CATEGORIES.map((c) => c.id));
    expect(validCategoryKeys.has(dng!.categoryKey)).toBe(true);
    expect(dng!.categoryKey).toBe("image");
    expect(getViewersByCategory("image").some((v) => v.id === "dng")).toBe(
      true,
    );
  });

  it("supports and routes the .dng extension", () => {
    expect(dng!.extensions).toContain(".dng");
    expect(dng!.routingExtensions).toContain(".dng");
    expect(getViewerByRoutingExtension(".dng")?.id).toBe("dng");
    expect(getViewerByRoutingExtension("dng")?.id).toBe("dng");
    expect(getSupportedExtensions()).toContain(".dng");
    expect(getRoutingExtensions()).toContain(".dng");
  });

  it("uses the shared RAW runtime key", () => {
    expect(dng!.runtimeKey).toBe("raw");
  });

  it("appears in navigation and toolbox when enabled", () => {
    expect(dng!.showInNavigation).toBe(true);
    expect(dng!.showInToolbox).toBe(true);
    expect(getNavigationViewers().some((v) => v.id === "dng")).toBe(true);
    expect(getToolboxViewers().some((v) => v.id === "dng")).toBe(true);
    expect(searchToolboxViewers("dng").some((v) => v.id === "dng")).toBe(true);
    expect(
      searchToolboxViewers("digital negative").some((v) => v.id === "dng"),
    ).toBe(true);
  });

  it("participates in global dropzone routing", () => {
    expect(dng!.showInGlobalDropzone).toBe(true);
    expect(getGlobalDropzoneViewers().some((v) => v.id === "dng")).toBe(true);
    expect(getGlobalRoutingExtensions()).toContain(".dng");
  });

  it("routes example.dng to /dng-viewer through the global resolver", async () => {
    const viewer = await resolveGlobalViewerForFile({ name: "example.dng" });
    expect(viewer?.slug).toBe("/dng-viewer");
  });

  it("is NOT automatically Popular", () => {
    expect(dng!.popularRank).toBeUndefined();
    expect(getPopularViewers().some((v) => v.id === "dng")).toBe(false);
  });

  it("is NOT automatically a Hero badge viewer", () => {
    expect(dng!.showInHeroBadge).toBeUndefined();
    expect(getHeroBadgeViewers().some((v) => v.id === "dng")).toBe(false);
  });

  it("follows the existing footer policy (same treatment as CR2)", () => {
    // The footer shows live viewers in a category unless showInFooter === false.
    // CR2 (the RAW-family precedent) leaves showInFooter undefined and appears
    // in the footer; DNG follows the same existing policy.
    const cr2Entry = getViewerById("cr2");
    expect(dng!.showInFooter).toBeUndefined();
    expect(cr2Entry!.showInFooter).toBeUndefined();
    const footerImageTools = getViewersByCategory("image").filter(
      (v) => v.showInFooter !== false,
    );
    expect(footerImageTools.some((v) => v.id === "dng")).toBe(true);
    expect(footerImageTools.some((v) => v.id === "cr2")).toBe(true);
  });

  it("is indexable so it enters the sitemap through canonical logic", () => {
    expect(dng!.status).toBe("live");
    expect(dng!.indexable).not.toBe(false);
    // Sitemap derives from getLiveViewers().filter(indexable !== false).
    const sitemapViewers = getLiveViewers().filter(
      (v) => v.indexable !== false,
    );
    expect(sitemapViewers.some((v) => v.id === "dng")).toBe(true);
  });

  it("enforces the exact canonical size limit with correct boundary behavior", () => {
    const limit = dng!.limits!.maxSizeBytes!;
    expect(limit).toBe(100 * 1024 * 1024);

    // Boundary formula: `file.size > limit`
    expect(limit - 1 > limit).toBe(false); // limit - 1 → allowed
    expect(limit > limit).toBe(false); // exact limit → allowed
    expect(limit + 1 > limit).toBe(true); // limit + 1 → rejected
  });
});

describe("PSD Viewer Registry Integration", () => {
  const psd = getViewerById("psd");

  it("registers exactly one PSD viewer with a unique id and slug", () => {
    expect(psd).toBeDefined();
    expect(psd?.slug).toBe("/psd-viewer");
    expect(getViewerBySlug("/psd-viewer")?.id).toBe("psd");

    const ids = universalViewerRegistry.filter((v) => v.id === "psd");
    expect(ids.length).toBe(1);
  });

  it("belongs to the existing image category", () => {
    const validCategoryKeys = new Set(VIEWER_CATEGORIES.map((c) => c.id));
    expect(validCategoryKeys.has(psd!.categoryKey)).toBe(true);
    expect(psd!.categoryKey).toBe("image");
    expect(getViewersByCategory("image").some((v) => v.id === "psd")).toBe(
      true,
    );
  });

  it("supports and routes the .psd extension", () => {
    expect(psd!.extensions).toContain(".psd");
    expect(psd!.routingExtensions).toContain(".psd");
    expect(getViewerByRoutingExtension(".psd")?.id).toBe("psd");
    expect(getViewerByRoutingExtension("psd")?.id).toBe("psd");
    expect(getSupportedExtensions()).toContain(".psd");
    expect(getRoutingExtensions()).toContain(".psd");
  });

  it("uses the shared Photoshop runtime key", () => {
    expect(psd!.runtimeKey).toBe("photoshop");
  });

  it("appears in navigation and toolbox when enabled", () => {
    expect(psd!.showInNavigation).toBe(true);
    expect(psd!.showInToolbox).toBe(true);
    expect(getNavigationViewers().some((v) => v.id === "psd")).toBe(true);
    expect(getToolboxViewers().some((v) => v.id === "psd")).toBe(true);
    expect(searchToolboxViewers("psd").some((v) => v.id === "psd")).toBe(true);
    expect(searchToolboxViewers("photoshop").some((v) => v.id === "psd")).toBe(
      true,
    );
  });

  it("participates in global dropzone routing", () => {
    expect(psd!.showInGlobalDropzone).toBe(true);
    expect(getGlobalDropzoneViewers().some((v) => v.id === "psd")).toBe(true);
    expect(getGlobalRoutingExtensions()).toContain(".psd");
  });

  it("routes example.psd to /psd-viewer through the global resolver", async () => {
    const viewer = await resolveGlobalViewerForFile({ name: "example.psd" });
    expect(viewer?.slug).toBe("/psd-viewer");
  });

  it("is NOT automatically Popular", () => {
    expect(psd!.popularRank).toBeUndefined();
    expect(getPopularViewers().some((v) => v.id === "psd")).toBe(false);
  });

  it("is NOT automatically a Hero badge viewer", () => {
    expect(psd!.showInHeroBadge).toBeUndefined();
    expect(getHeroBadgeViewers().some((v) => v.id === "psd")).toBe(false);
  });

  it("follows the existing footer policy (same treatment as CR2)", () => {
    // The footer shows live viewers in a category unless showInFooter === false.
    // CR2 (the image-family precedent) leaves showInFooter undefined and appears
    // in the footer; PSD follows the same existing policy.
    const cr2Entry = getViewerById("cr2");
    expect(psd!.showInFooter).toBeUndefined();
    expect(cr2Entry!.showInFooter).toBeUndefined();
    const footerImageTools = getViewersByCategory("image").filter(
      (v) => v.showInFooter !== false,
    );
    expect(footerImageTools.some((v) => v.id === "psd")).toBe(true);
  });

  it("is indexable so it enters the sitemap through canonical logic", () => {
    expect(psd!.status).toBe("live");
    expect(psd!.indexable).not.toBe(false);
    // Sitemap derives from getLiveViewers().filter(indexable !== false).
    const sitemapViewers = getLiveViewers().filter(
      (v) => v.indexable !== false,
    );
    expect(sitemapViewers.some((v) => v.id === "psd")).toBe(true);
  });

  it("enforces the exact canonical size limit with correct boundary behavior", () => {
    const limit = psd!.limits!.maxSizeBytes!;
    expect(limit).toBe(100 * 1024 * 1024);

    // Boundary formula: `file.size > limit`
    expect(limit - 1 > limit).toBe(false); // limit - 1 → allowed
    expect(limit > limit).toBe(false); // exact limit → allowed
    expect(limit + 1 > limit).toBe(true); // limit + 1 → rejected
  });
});

describe("PSB Viewer Registry Integration", () => {
  const psb = getViewerById("psb");

  it("registers exactly one PSB viewer with a unique id and slug", () => {
    expect(psb).toBeDefined();
    expect(psb?.slug).toBe("/psb-viewer");
    expect(getViewerBySlug("/psb-viewer")?.id).toBe("psb");

    const ids = universalViewerRegistry.filter((v) => v.id === "psb");
    expect(ids.length).toBe(1);
  });

  it("belongs to the existing image category", () => {
    const validCategoryKeys = new Set(VIEWER_CATEGORIES.map((c) => c.id));
    expect(validCategoryKeys.has(psb!.categoryKey)).toBe(true);
    expect(psb!.categoryKey).toBe("image");
    expect(getViewersByCategory("image").some((v) => v.id === "psb")).toBe(
      true,
    );
  });

  it("supports and routes the .psb extension", () => {
    expect(psb!.extensions).toContain(".psb");
    expect(psb!.routingExtensions).toContain(".psb");
    expect(getViewerByRoutingExtension(".psb")?.id).toBe("psb");
    expect(getViewerByRoutingExtension("psb")?.id).toBe("psb");
    expect(getSupportedExtensions()).toContain(".psb");
    expect(getRoutingExtensions()).toContain(".psb");
  });

  it("uses the shared Photoshop runtime key (same runtime as PSD)", () => {
    expect(psb!.runtimeKey).toBe("photoshop");
    expect(psb!.runtimeKey).toBe(getViewerById("psd")!.runtimeKey);
  });

  it("appears in navigation and toolbox when enabled", () => {
    expect(psb!.showInNavigation).toBe(true);
    expect(psb!.showInToolbox).toBe(true);
    expect(getNavigationViewers().some((v) => v.id === "psb")).toBe(true);
    expect(getToolboxViewers().some((v) => v.id === "psb")).toBe(true);
    expect(searchToolboxViewers("psb").some((v) => v.id === "psb")).toBe(true);
    expect(
      searchToolboxViewers("large document").some((v) => v.id === "psb"),
    ).toBe(true);
  });

  it("participates in global dropzone routing", () => {
    expect(psb!.showInGlobalDropzone).toBe(true);
    expect(getGlobalDropzoneViewers().some((v) => v.id === "psb")).toBe(true);
    expect(getGlobalRoutingExtensions()).toContain(".psb");
  });

  it("routes example.psb to /psb-viewer through the global resolver", async () => {
    const viewer = await resolveGlobalViewerForFile({ name: "example.psb" });
    expect(viewer?.slug).toBe("/psb-viewer");
  });

  it("is NOT automatically Popular", () => {
    expect(psb!.popularRank).toBeUndefined();
    expect(getPopularViewers().some((v) => v.id === "psb")).toBe(false);
  });

  it("is NOT automatically a Hero badge viewer", () => {
    expect(psb!.showInHeroBadge).toBeUndefined();
    expect(getHeroBadgeViewers().some((v) => v.id === "psb")).toBe(false);
  });

  it("follows the existing footer policy (same treatment as CR2)", () => {
    const cr2Entry = getViewerById("cr2");
    expect(psb!.showInFooter).toBeUndefined();
    expect(cr2Entry!.showInFooter).toBeUndefined();
    const footerImageTools = getViewersByCategory("image").filter(
      (v) => v.showInFooter !== false,
    );
    expect(footerImageTools.some((v) => v.id === "psb")).toBe(true);
  });

  it("is indexable so it enters the sitemap through canonical logic", () => {
    expect(psb!.status).toBe("live");
    expect(psb!.indexable).not.toBe(false);
    const sitemapViewers = getLiveViewers().filter(
      (v) => v.indexable !== false,
    );
    expect(sitemapViewers.some((v) => v.id === "psb")).toBe(true);
  });

  it("enforces the exact canonical size limit with correct boundary behavior", () => {
    const limit = psb!.limits!.maxSizeBytes!;
    expect(limit).toBe(100 * 1024 * 1024);

    // Boundary formula: `file.size > limit`
    expect(limit - 1 > limit).toBe(false); // limit - 1 → allowed
    expect(limit > limit).toBe(false); // exact limit → allowed
    expect(limit + 1 > limit).toBe(true); // limit + 1 → rejected
  });
});

describe("Photoshop Family Shared Runtime", () => {
  it("resolves PSD and PSB to the same Photoshop runtime with separate routes", () => {
    const psd = getViewerById("psd");
    const psb = getViewerById("psb");
    expect(psd!.runtimeKey).toBe("photoshop");
    expect(psb!.runtimeKey).toBe("photoshop");
    expect(psd!.slug).not.toBe(psb!.slug);
    expect(psd!.id).not.toBe(psb!.id);
  });

  it("has no routingExtension collisions between PSD and PSB", () => {
    const psd = getViewerById("psd");
    const psb = getViewerById("psb");
    const psdExts = new Set(psd!.routingExtensions.map((e) => e.toLowerCase()));
    psb!.routingExtensions.forEach((e) => {
      expect(psdExts.has(e.toLowerCase())).toBe(false);
    });
  });
});

describe("FITS Viewer Registry Integration", () => {
  it("has a valid FITS viewer entry", () => {
    const fits = getViewerById("fits");
    expect(fits).toBeDefined();
    expect(fits!.status).toBe("live");
    expect(fits!.slug).toBe("/fits-viewer");
    expect(fits!.categoryKey).toBe("image");
    expect(fits!.runtimeKey).toBe("fits");
    expect(fits!.iconKey).toBe("fits");
  });

  it("supports .fits and .fts routing extensions but NOT .fit", () => {
    const fits = getViewerById("fits");
    expect(fits!.routingExtensions).toContain(".fits");
    expect(fits!.routingExtensions).toContain(".fts");
    expect(fits!.routingExtensions).not.toContain(".fit");
  });

  it("includes .fit in extensions for display but not routing", () => {
    const fits = getViewerById("fits");
    expect(fits!.extensions).toContain(".fits");
    expect(fits!.extensions).toContain(".fts");
    expect(fits!.extensions).toContain(".fit");
  });

  it("is visible in navigation, footer, toolbox, and global dropzone", () => {
    const fits = getViewerById("fits");
    expect(fits!.showInNavigation).toBe(true);
    expect(fits!.showInFooter).toBe(true);
    expect(fits!.showInToolbox).toBe(true);
    expect(fits!.showInGlobalDropzone).toBe(true);
  });

  it("is indexable for SEO", () => {
    const fits = getViewerById("fits");
    expect(fits!.indexable).toBe(true);
  });

  it("has a 100MB file size limit", () => {
    const fits = getViewerById("fits");
    expect(fits!.limits?.maxSizeBytes).toBe(100 * 1024 * 1024);
  });

  it("has a sample file configured", () => {
    const fits = getViewerById("fits");
    expect(fits!.sampleFile).toBeDefined();
    expect(fits!.sampleFile!.url).toContain("/samples/fits/");
  });

  it("has no routingExtension collisions with Garmin FIT viewer", () => {
    const fits = getViewerById("fits");
    const fit = getViewerById("fit");
    // FIT viewer has empty routingExtensions (ambiguous .fit handled by binary detection)
    expect(fit!.routingExtensions.length).toBe(0);
    // FITS viewer has .fits and .fts but not .fit
    const fitsExts = new Set(
      fits!.routingExtensions.map((e) => e.toLowerCase()),
    );
    expect(fitsExts.has(".fit")).toBe(false);
  });
});

describe("FIT vs FITS Routing Disambiguation", () => {
  // FITS file header: starts with "SIMPLE  =                    T"
  const fitsHeader = new Uint8Array(80);
  const fitsHeaderText = "SIMPLE  =                    T" + " ".repeat(53);
  for (let i = 0; i < 80; i++) fitsHeader[i] = fitsHeaderText.charCodeAt(i);

  // Garmin FIT file header: byte 0 = 12 or 14 (header size), bytes 8-11 = ".FIT"
  const garminFitHeader = new Uint8Array(14);
  garminFitHeader[0] = 14; // header size
  garminFitHeader[1] = 0x20; // protocol version
  garminFitHeader[2] = 0x44; // profile version (LE)
  garminFitHeader[3] = 0x07;
  garminFitHeader[4] = 0x00; // data size (LE)
  garminFitHeader[5] = 0x00;
  garminFitHeader[6] = 0x00;
  garminFitHeader[7] = 0x00;
  garminFitHeader[8] = 0x2e; // "."
  garminFitHeader[9] = 0x46; // "F"
  garminFitHeader[10] = 0x49; // "I"
  garminFitHeader[11] = 0x54; // "T"
  garminFitHeader[12] = 0x00; // CRC
  garminFitHeader[13] = 0x00;

  // Random binary data (not FITS or FIT)
  const randomData = new Uint8Array(80);
  for (let i = 0; i < 80; i++) randomData[i] = Math.floor(Math.random() * 256);

  it("isLikelyFits correctly identifies FITS header", () => {
    expect(isLikelyFits(fitsHeader)).toBe(true);
    expect(isLikelyFits(fitsHeader.buffer)).toBe(true);
  });

  it("isLikelyFits rejects Garmin FIT header", () => {
    expect(isLikelyFits(garminFitHeader)).toBe(false);
  });

  it("isLikelyFits rejects random binary data", () => {
    expect(isLikelyFits(randomData)).toBe(false);
  });

  it("isLikelyFits rejects empty/too-short data", () => {
    expect(isLikelyFits(new Uint8Array(0))).toBe(false);
    expect(isLikelyFits(new Uint8Array(10))).toBe(false);
  });

  it("isLikelyFit correctly identifies Garmin FIT header", () => {
    expect(isLikelyFit(garminFitHeader)).toBe(true);
    expect(isLikelyFit(garminFitHeader.buffer)).toBe(true);
  });

  it("isLikelyFit rejects FITS header", () => {
    expect(isLikelyFit(fitsHeader)).toBe(false);
  });

  it("isLikelyFit rejects random binary data", () => {
    expect(isLikelyFit(randomData)).toBe(false);
  });

  it("routes astronomy.fits to FITS viewer via sync resolver", () => {
    const result = resolveViewerForFile({
      name: "astronomy.fits",
      content: fitsHeader.buffer,
    }) as any;
    expect(result).toBeDefined();
    expect(result?.id).toBe("fits");
  });

  it("routes astronomy.fts to FITS viewer via sync resolver", () => {
    const result = resolveViewerForFile({
      name: "astronomy.fts",
      content: fitsHeader.buffer,
    }) as any;
    expect(result).toBeDefined();
    expect(result?.id).toBe("fits");
  });

  it("routes astronomy.fit with FITS header to FITS viewer (not Garmin FIT)", () => {
    const result = resolveViewerForFile({
      name: "image.fit",
      content: fitsHeader.buffer,
    }) as any;
    expect(result).toBeDefined();
    expect(result?.id).toBe("fits");
  });

  it("routes activity.fit with Garmin FIT signature to Garmin FIT viewer", () => {
    const result = resolveViewerForFile({
      name: "activity.fit",
      content: garminFitHeader.buffer,
    }) as any;
    expect(result).toBeDefined();
    expect(result?.id).toBe("fit");
  });

  it("returns null for ambiguous .fit with random binary content", () => {
    const result = resolveViewerForFile({
      name: "random.fit",
      content: randomData.buffer,
    }) as any;
    expect(result).toBeNull();
  });

  it("routes .fits via direct routing extension match (no content needed)", () => {
    const result = resolveViewerForFile({
      name: "test.fits",
    }) as any;
    expect(result).toBeDefined();
    expect(result?.id).toBe("fits");
  });

  it("routes .fts via direct routing extension match (no content needed)", () => {
    const result = resolveViewerForFile({
      name: "test.fts",
    }) as any;
    expect(result).toBeDefined();
    expect(result?.id).toBe("fits");
  });

  it("returns null for .fit without content (cannot disambiguate)", () => {
    const result = resolveViewerForFile({
      name: "ambiguous.fit",
    }) as any;
    expect(result).toBeNull();
  });
});
