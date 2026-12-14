import { describe, it, expect, vi, beforeEach } from "vitest";
import type { BlogArticle } from "./blogTypes";

/**
 * Negative coverage for the blog validator.
 *
 * Two rules were relaxed so real, intentional content could pass: "what-is"
 * became a valid article type, and viewerIds may now be empty for guides
 * about formats with no viewer. Relaxing a validator is exactly the change
 * that can quietly make it accept anything, and there were no tests that
 * would have noticed. These pin down that it still rejects what it should.
 *
 * Each test takes a real shipped article and mutates one field, so every
 * other field stays valid and only the rule under test can fire.
 */

vi.mock("./blogLoader", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./blogLoader")>();
  return { ...actual, loadAllArticles: vi.fn(actual.loadAllArticles) };
});

const loader = await import("./blogLoader");
const { validateBlog } = await import("./blogValidation");

/** A real published article with a usable viewer, to mutate. */
function baseArticle(): BlogArticle {
  const actual = (loader.loadAllArticles as unknown as {
    getMockImplementation: () => () => BlogArticle[];
  }).getMockImplementation()();
  const article = actual.find(
    (a) =>
      a.frontmatter.status === "published" &&
      a.frontmatter.viewerIds.length > 0,
  );
  if (!article) throw new Error("No published article with a viewer to test against");
  return article;
}

function withFrontmatter(
  article: BlogArticle,
  patch: Record<string, unknown>,
): BlogArticle {
  return {
    ...article,
    frontmatter: { ...article.frontmatter, ...patch } as BlogArticle["frontmatter"],
    // Clear related slugs so cross-article checks cannot add unrelated noise.
  };
}

function run(article: BlogArticle) {
  const isolated = withFrontmatter(article, { relatedPostSlugs: [] });
  vi.mocked(loader.loadAllArticles).mockReturnValue([isolated]);
  return validateBlog();
}

beforeEach(() => {
  vi.mocked(loader.loadAllArticles).mockReset();
});

describe("articleType", () => {
  it("accepts what-is, which seven shipped explainers use", () => {
    const result = run(withFrontmatter(baseArticle(), { articleType: "what-is" }));
    expect(result.errors.some((e) => e.includes('"articleType"'))).toBe(false);
  });

  it.each(["how-to", "troubleshooting", "conversion", "comparison"])(
    "still accepts %s",
    (type) => {
      const result = run(withFrontmatter(baseArticle(), { articleType: type }));
      expect(result.errors.some((e) => e.includes('"articleType"'))).toBe(false);
    },
  );

  it.each(["what_is", "whatis", "tutorial", "", "HOW-TO"])(
    "still rejects %s",
    (type) => {
      const result = run(withFrontmatter(baseArticle(), { articleType: type }));
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('"articleType" must be one of'))).toBe(
        true,
      );
    },
  );
});

describe("viewerIds", () => {
  it("accepts an empty list, for guides about formats with no viewer", () => {
    const result = run(withFrontmatter(baseArticle(), { viewerIds: [] }));
    expect(result.errors.some((e) => e.includes('"viewerIds"'))).toBe(false);
  });

  // The check that actually catches typos, and must survive the relaxation.
  it("still rejects an id that is not a live viewer", () => {
    const result = run(
      withFrontmatter(baseArticle(), { viewerIds: ["csvv"] }),
    );
    expect(result.valid).toBe(false);
    expect(
      result.errors.some((e) => e.includes('viewerId "csvv" is not a live viewer')),
    ).toBe(true);
  });

  it("still rejects one bad id hidden among good ones", () => {
    const result = run(
      withFrontmatter(baseArticle(), { viewerIds: ["csv", "not-a-viewer"] }),
    );
    expect(result.valid).toBe(false);
  });

  it.each([
    ["a string instead of a list", "csv"],
    ["a list containing a number", ["csv", 42]],
    ["null", null],
  ])("still rejects %s", (_label, value) => {
    const result = run(withFrontmatter(baseArticle(), { viewerIds: value }));
    expect(result.valid).toBe(false);
  });
});
