import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";

import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";
import ArticleByline from "@/components/blog/ArticleByline";
import ArticleSources from "@/components/blog/ArticleSources";
import RelatedArticles from "@/components/blog/RelatedArticles";
import ArticleShareAndTags from "@/components/blog/ArticleShareAndTags";
import TableOfContents, {
  type TocItem,
} from "@/components/blog/TableOfContents";

import {
  getArticleContent,
  getPublishedPostBySlug,
  getPublishedPosts,
} from "@/lib/blog/blogLoader";
import { getRelatedPosts, resolveCategoryHub } from "@/lib/blog/blogRelationships";
import {
  buildArticleBreadcrumbSchema,
  buildBlogPostingSchema,
  buildFaqSchema,
} from "@/lib/blog/blogStructuredData";
import { buildArticleMetadata } from "@/lib/blog/blogMetadata";
import { resolvePrimaryViewer } from "@/lib/blog/blogViewerResolver";
import { articleTypeLabel } from "@/lib/blog/blogHelpers";
import { MdChevronRight } from "react-icons/md";

/** Pre-render every published article at build time. */
export function generateStaticParams() {
  return getPublishedPosts().map((a) => ({ slug: a.slug }));
}

/** Per-article metadata. */
export function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  return params.then((p) => {
    const article = getPublishedPostBySlug(p.slug);
    if (!article) return {};
    return buildArticleMetadata(article);
  });
}

/** Extracts H2 headings from raw MDX for the table of contents. */
function extractTocItems(content: string): TocItem[] {
  const items: TocItem[] = [];
  const seen = new Set<string>();
  const lines = content.split("\n");
  let inFence = false;
  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const text = match[1].replace(/[*`]/g, "").trim();
    if (!text) continue;
    // Slugify (matches rehype-slug behaviour closely).
    let id = text
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-");
    if (seen.has(id)) {
      let n = 2;
      while (seen.has(`${id}-${n}`)) n++;
      id = `${id}-${n}`;
    }
    seen.add(id);
    items.push({ id, text });
  }
  return items;
}

import PageEvent from "@/components/analytics/PageEvent";

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const summary = getPublishedPostBySlug(slug);
  if (!summary) notFound();

  const article = getArticleContent(slug);
  if (!article) notFound();

  const allPublished = getPublishedPosts();
  const related = getRelatedPosts(summary, allPublished, 3);
  const tocItems = extractTocItems(article.content);
  const viewer = resolvePrimaryViewer(summary.viewerIds);
  const categoryHub = resolveCategoryHub(summary.category, summary.viewerIds[0]);

  return (
    <>
      <PageEvent name="blog_read" label={slug} />
      <TopNavBar />

      <main className="flex-grow bg-background text-on-surface font-sans">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-outline-variant/20 bg-surface-container-low pb-12 md:pb-20">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#3c4a4512_1px,transparent_1px),linear-gradient(to_bottom,#3c4a4512_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

          {/* Improved dynamic glow effects */}
          <div className="absolute top-0 left-1/4 w-[800px] h-[400px] bg-primary/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2" />
          <div className="absolute bottom-0 right-1/4 w-[600px] h-[300px] bg-primary/5 rounded-full blur-[100px] pointer-events-none translate-y-1/2" />

          <div className="max-w-[1120px] mx-auto px-3 md:px-8 relative z-10 flex flex-col">
            {/* Breadcrumb List */}
            <div className="pt-6 pb-8 md:pb-12">
              <div className="flex flex-wrap items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none">
                <Link href="/" className="hover:text-primary transition-colors no-underline">Home</Link>
                <MdChevronRight className="text-[14px] text-on-surface-variant/40 shrink-0" />
                <Link href="/blog" className="hover:text-primary transition-colors no-underline">Blog</Link>
                <MdChevronRight className="text-[14px] text-on-surface-variant/40 shrink-0" />
                <Link href={categoryHub.href} className="hover:text-primary transition-colors no-underline font-medium">
                  {summary.category}
                </Link>
                <MdChevronRight className="text-[14px] text-on-surface-variant/40 shrink-0" />
                <span className="text-on-surface-variant font-medium truncate max-w-[200px] md:max-w-[400px]" title={summary.title}>{summary.title}</span>
              </div>
            </div>

            {/* Title & Metadata (left aligned to match breadcrumb) */}
            <div className="flex flex-col items-start space-y-6 md:space-y-8 max-w-[840px]">
              <div className="flex items-center gap-3 text-sm">
                <span className="inline-flex items-center px-3 py-1.5 rounded-md bg-primary/10 border border-primary/20 text-primary font-bold uppercase tracking-wider text-xs shadow-sm">
                  {articleTypeLabel(summary.articleType)}
                </span>
                <Link
                  href={categoryHub.href}
                  className="flex items-center gap-2 text-on-surface-variant font-medium hover:text-primary transition-colors no-underline"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-outline-variant/60"></span>
                  {summary.category}
                </Link>
              </div>

              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-[1.15] text-balance">
                {summary.title}
              </h1>

              <p className="text-lg md:text-xl text-on-surface-variant leading-relaxed font-sans max-w-2xl text-pretty">
                {summary.description}
              </p>

              <div className="pt-6 mt-2 border-t border-outline-variant/30 w-full max-w-lg">
                <ArticleByline article={summary} />
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-[1120px] mx-auto px-3 md:px-8 py-8 md:py-12 flex flex-col lg:flex-row gap-8 lg:gap-16 items-start">
          <article className="flex-1 min-w-0 w-full max-w-3xl mx-auto lg:mx-0">
            {/* Mobile table of contents */}
            <div className="lg:hidden">
              {tocItems.length > 0 && <TableOfContents items={tocItems} />}
            </div>

            {/* MDX article body (server-rendered) */}
            <div className="prose prose-lg max-w-none mt-8 prose-headings:scroll-mt-20 prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-img:rounded-xl">
              <MDXRemote
                source={article.content}
                options={{
                  mdxOptions: {
                    remarkPlugins: [remarkGfm],
                    rehypePlugins: [
                      rehypeSlug,
                      [rehypeAutolinkHeadings, { behavior: "wrap" }],
                    ],
                  },
                }}
              />
            </div>

            {/* Share and Tags */}
            <ArticleShareAndTags
              title={summary.title}
              slug={summary.slug}
              viewerIds={summary.viewerIds}
            />

          </article>

          {/* Desktop table of contents sidebar */}
          {tocItems.length > 0 && (
            <aside className="hidden lg:block w-[240px] shrink-0 sticky top-24 pt-6">
              <TableOfContents items={tocItems} />
            </aside>
          )}
        </div>

        <div className="max-w-[1120px] mx-auto px-3 md:px-8 pb-8 md:pb-12 flex flex-col gap-12">
          {/* Sources */}
          <ArticleSources sources={summary.sources} />

          {/* Optional FAQ */}
          {summary.faq.length > 0 && (
            <section className="not-prose pt-6 border-t border-outline-variant/30">
              <h2 className="text-xl font-bold text-on-surface mb-4">
                Frequently asked questions
              </h2>
              <div className="space-y-4">
                {summary.faq.map((q, i) => (
                  <details
                    key={i}
                    className="group rounded-xl border border-outline-variant/30 bg-surface-container [html.light_&]:bg-white p-4"
                  >
                    <summary className="cursor-pointer font-medium text-on-surface list-none flex justify-between items-center">
                      {q.question}
                      <span className="text-on-surface-variant transition-transform group-open:rotate-180">
                        ▾
                      </span>
                    </summary>
                    <p className="mt-3 text-sm text-on-surface-variant leading-relaxed">
                      {q.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Related guides */}
          <RelatedArticles articles={related} />
        </div>



        {/* Bottom CTA Section */}
        <section className="max-w-[1120px] mx-auto px-3 md:px-8 py-[36px] md:py-12">
          <div className="bg-gradient-to-br from-[#00c9a7] to-[#009179] rounded-3xl md:rounded-2xl py-10 px-6 md:p-2xl text-center space-y-6 md:space-y-lg relative overflow-hidden">
            <h2 className="font-display-lg text-[32px] md:text-display-lg font-bold relative z-10 max-w-[280px] md:max-w-none mx-auto leading-[1.1] md:leading-tight text-on-primary-container [html.light_&]:text-[#f5f7f6]">
              {viewer ? `Open your ${viewer.extension ? viewer.extension.replace(".", "").toUpperCase() : viewer.name} file` : "Open your file in seconds."}
            </h2>
            <p className="font-sans md:font-headline-sm text-sm md:text-headline-sm font-medium md:font-normal text-on-primary-container/90 md:opacity-90 leading-relaxed md:leading-normal max-w-[290px] md:max-w-none mx-auto relative z-10 [html.light_&]:text-[#f5f7f6]/90">
              {viewer ? `${viewer.description} Inspect supported ${viewer.extension} content directly in your browser.` : "Browse FileViewerHub viewers for supported file formats."}
            </p>
            <Link
              href={viewer ? viewer.route : "/categories"}
              className="inline-flex items-center justify-center gap-1 bg-on-primary-container hover:bg-[#00382d]/90 text-primary-container py-3 px-6 md:py-3.5 md:px-8 rounded-xl font-button-text text-sm md:text-lg font-bold active:scale-[0.98] md:active:scale-95 transition-all relative z-10 shadow-lg md:shadow-2xl border-none [html.light_&]:bg-[#f5f7f6] [html.light_&]:hover:bg-[#f5f7f6]/95 [html.light_&]:text-[#004e40] focus:outline-none focus:ring-2 focus:ring-on-primary-container"
            >
              {viewer ? `Open ${viewer.name}` : "Browse All Viewers"} &rsaquo;
            </Link>
          </div>
        </section>
      </main>

      <Footer />

      <JsonLd schema={buildBlogPostingSchema(summary)} />
      <JsonLd schema={buildArticleBreadcrumbSchema(summary)} />
      {summary.faq.length > 0 && buildFaqSchema(summary) && (
        <JsonLd schema={buildFaqSchema(summary)!} />
      )}
    </>
  );
}
