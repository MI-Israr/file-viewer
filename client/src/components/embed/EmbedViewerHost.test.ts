import { describe, it, expect, vi } from "vitest";
import { getLiveViewers } from "@/config/viewerRegistry";

/**
 * Every live viewer must be embeddable.
 *
 * The embed route is registry-driven, but EmbedViewerHost's component map is
 * written by hand (the bundler needs literal import paths to code-split). So
 * a new viewer gets an /embed/<slug> page automatically while the map quietly
 * lacks it — the build passes and the page renders "cannot be embedded yet".
 *
 * That shipped once already, when the FIT and FITS viewers were added. This
 * test turns that silent failure into a loud one.
 */

// next/dynamic needs a React runtime to wrap components; the map's contents
// are irrelevant here, only its keys.
vi.mock("next/dynamic", () => ({ default: () => () => null }));

const { EMBEDDABLE_VIEWER_IDS } = await import("./EmbedViewerHost");

describe("EmbedViewerHost coverage", () => {
  it("has a component for every live viewer", () => {
    const embeddable = new Set(EMBEDDABLE_VIEWER_IDS);
    const missing = getLiveViewers()
      .map((viewer) => viewer.id)
      .filter((id) => !embeddable.has(id));

    // An informative failure: name the viewers, not just the count.
    expect(
      missing,
      `Add these to VIEWER_COMPONENTS in EmbedViewerHost.tsx: ${missing.join(", ")}`,
    ).toEqual([]);
  });

  it("does not list viewers that are not live", () => {
    // Stale entries are harmless at runtime but mean the map has drifted.
    const live = new Set(getLiveViewers().map((viewer) => viewer.id));
    const stale = EMBEDDABLE_VIEWER_IDS.filter((id) => !live.has(id));
    expect(stale).toEqual([]);
  });
});
