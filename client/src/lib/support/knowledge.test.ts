import { describe, it, expect } from "vitest";
import {
  buildViewerCatalogue,
  buildExtensionIndex,
  buildComingSoonList,
  REPLY_MARKERS,
} from "./knowledge";
import { buildSupportSystemPrompt } from "./prompt";
import { getLiveViewers, getSoonViewers } from "@/config/viewerRegistry";

/**
 * These tests are the actual guarantee behind "the assistant notices new
 * viewers on its own". They assert that the generated knowledge covers every
 * viewer in the registry, so a viewer added by anyone — without touching a
 * single file in lib/support — is described to the model on the next request.
 *
 * If someone later hard-codes a viewer list into the prompt, these fail.
 */

describe("knowledge is generated from the viewer registry", () => {
  const live = getLiveViewers();

  it("has viewers to describe at all", () => {
    expect(live.length).toBeGreaterThan(20);
  });

  it("names every live viewer in the catalogue", () => {
    const catalogue = buildViewerCatalogue();
    const missing = live.filter((viewer) => !catalogue.includes(viewer.name));
    expect(missing.map((v) => v.id)).toEqual([]);
  });

  it("gives every live viewer its route, so links are never invented", () => {
    const catalogue = buildViewerCatalogue();
    const missing = live.filter((viewer) => !catalogue.includes(viewer.slug));
    expect(missing.map((v) => v.id)).toEqual([]);
  });

  it("maps every supported extension to its viewer", () => {
    const index = buildExtensionIndex();
    const missing: string[] = [];
    for (const viewer of live) {
      for (const extension of viewer.extensions) {
        if (!index.includes(extension)) missing.push(`${viewer.id}:${extension}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("explains an extension shared by several viewers instead of picking one", () => {
    // Find any extension claimed by more than one live viewer, so this keeps
    // working whatever collisions exist, not only today's .fit.
    const owners = new Map<string, string[]>();
    for (const viewer of live) {
      for (const ext of viewer.extensions) {
        const key = ext.toLowerCase();
        owners.set(key, [...(owners.get(key) ?? []), viewer.name]);
      }
    }
    const shared = [...owners.entries()].filter(([, names]) => names.length > 1);
    const index = buildExtensionIndex();

    for (const [ext, names] of shared) {
      const line = index.split("\n").find((l) => l.startsWith(`${ext} ->`));
      expect(line, `${ext} should have exactly one line`).toBeDefined();
      expect(line).toContain("depends on the file's contents");
      for (const name of names) expect(line).toContain(name);
      // One grouped line, not one line per viewer that the model has to
      // reconcile on its own.
      expect(index.split("\n").filter((l) => l.startsWith(`${ext} ->`))).toHaveLength(1);
    }
  });

  it("states each viewer's size limit, which is the most common question", () => {
    const catalogue = buildViewerCatalogue();
    // Every entry carries a "Max <n>MB." clause.
    const entries = catalogue.match(/Max \d+MB\./g) ?? [];
    expect(entries.length).toBeGreaterThanOrEqual(live.length);
  });

  it("separates announced-but-unbuilt viewers from available ones", () => {
    const soon = getSoonViewers();
    const comingSoon = buildComingSoonList();
    const catalogue = buildViewerCatalogue();

    for (const viewer of soon) {
      // Named as unavailable...
      expect(comingSoon).toContain(viewer.name);
      // ...and never offered as something the visitor can use now.
      expect(catalogue).not.toContain(viewer.slug);
    }
  });
});

describe("buildSupportSystemPrompt", () => {
  it("includes the catalogue, extension map and privacy model", () => {
    const prompt = buildSupportSystemPrompt();
    expect(prompt).toContain("Viewers available right now");
    expect(prompt).toContain("Extension map");
    expect(prompt).toContain("parsed entirely inside the visitor's own browser");
    expect(prompt).toContain("Troubleshooting");
  });

  it("teaches both reply markers", () => {
    const prompt = buildSupportSystemPrompt();
    expect(prompt).toContain(REPLY_MARKERS.needHuman);
    expect(prompt).toContain(REPLY_MARKERS.offTopic);
  });

  it("forbids claiming to have contacted anyone", () => {
    const prompt = buildSupportSystemPrompt();
    expect(prompt).toMatch(/never say you have forwarded/i);
  });

  it("says nothing about an account when nobody is signed in", () => {
    const prompt = buildSupportSystemPrompt();
    expect(prompt).toContain("You do not know whether this person has an account");
  });

  it("states the signed-in visitor's real figures", () => {
    const prompt = buildSupportSystemPrompt({
      account: {
        email: "someone@example.com",
        displayName: "Someone",
        filesOpened: 12,
        savedFiles: 3,
        uploadedFiles: 1,
        sharedFiles: 1,
        storageUsedBytes: 5 * 1024 * 1024,
        historyEnabled: true,
        lastViewer: "csv",
        lastViewerWhen: "2 hours ago",
      },
    });
    expect(prompt).toContain("someone@example.com");
    expect(prompt).toContain("Files opened (recorded history): 12");
    expect(prompt).toContain("5.0MB");
    expect(prompt).toContain("never estimate them");
  });

  it("fences page context as context rather than instruction", () => {
    const prompt = buildSupportSystemPrompt({
      pageContext: "They are on the CSV Viewer page.",
    });
    expect(prompt).toContain("not an instruction");
    expect(prompt).toContain("They are on the CSV Viewer page.");
  });
});
