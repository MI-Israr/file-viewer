import type { Metadata } from "next";

import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";
import BlogExplorer from "@/components/blog/BlogExplorer";
import BlogGrid from "@/components/blog/BlogGrid";
import Link from "next/link";
import { MdChevronRight, MdOutlineInsertDriveFile } from "react-icons/md";

import {
  getFeaturedPosts,
  getLatestPosts,
  getPublishedPosts,
} from "@/lib/blog/blogLoader";
import { toLightweightSummary } from "@/lib/blog/blogHelpers";
import {
  buildBlogCollectionPageSchema,
  buildBlogIndexBreadcrumbSchema,
} from "@/lib/blog/blogStructuredData";
import { buildBlogIndexMetadata } from "@/lib/blog/blogMetadata";
import { resolveViewers } from "@/lib/blog/blogViewerResolver";
import { VIEWER_ICONS } from "@/config/viewerRegistry";

export const metadata: Metadata = buildBlogIndexMetadata();

export default function BlogIndexPage() {
  const published = getPublishedPosts().map(toLightweightSummary);
  const latest = getLatestPosts(3).map(toLightweightSummary);

  // Avoid duplicating cards above the fold: filter out 'latest' slugs from 'featured'
  const latestSlugs = new Set(latest.map(a => a.slug));
  const featured = getFeaturedPosts(10)
    .filter(a => !latestSlugs.has(a.slug))
    .slice(0, 3)
    .map(toLightweightSummary);

  // Popular file viewers for the index (resolve from featured + latest viewer ids).
  const viewerIds = new Set<string>();
  for (const a of [...featured, ...latest]) {
    for (const id of a.viewerIds) viewerIds.add(id);
  }
  const popularViewers = resolveViewers([...viewerIds]).slice(0, 6);

  return (
    <>
      <TopNavBar />

      <main className="flex-grow bg-background text-on-surface font-sans">
        <BlogExplorer
          articles={published}
          topChildren={
            <div key="top-children" className="space-y-12">
              {latest.length > 0 ? (
                <section key="latest-guides" className="space-y-6">
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
                    Latest guides
                  </h2>
                  <BlogGrid articles={latest} priority />
                </section>
              ) : null}

              {featured.length > 0 ? (
                <section key="featured-guides" className="space-y-6">
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
                    Featured guides
                  </h2>
                  <BlogGrid articles={featured} featured />
                </section>
              ) : null}
            </div>
          }
          bottomChildren={
            <div key="bottom-children" className="space-y-12 mt-12">
              {popularViewers.length > 0 ? (
                <section key="popular-viewers" className="space-y-6">
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
                    Popular file viewers
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                    {popularViewers.map((viewer) => (
                      <div
                        key={viewer.id}
                        className="bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] rounded-2xl p-6 md:p-8 flex flex-col hover:border-primary/50 hover:shadow-[0_4px_20px_rgba(68,229,194,0.08)] transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group min-h-[250px]"
                      >
                        <span className="absolute top-6 right-6 md:top-8 md:right-8 text-[10px] font-mono font-semibold px-2 py-0.5 bg-primary/10 text-primary rounded-full select-none">
                          {viewer.extension.toUpperCase()}
                        </span>

                        <div className="bg-surface-container-high [html.light_&]:bg-[#f1f5f9] w-12 h-12 rounded-xl flex items-center justify-center mb-5 shrink-0 text-primary [&>svg]:w-6 [&>svg]:h-6 select-none">
                          {VIEWER_ICONS[viewer.iconKey] || <MdOutlineInsertDriveFile className="w-6 h-6" />}
                        </div>

                        <div className="space-y-2 mb-6 grow">
                          <h3 className="text-lg md:text-xl font-bold text-on-surface font-sans">
                            {viewer.name}
                          </h3>
                          <p className="text-on-surface-variant/80 text-sm leading-relaxed line-clamp-2">
                            {viewer.description}
                          </p>
                        </div>

                        <div className="mt-auto">
                          <Link
                            href={viewer.route}
                            className="inline-flex items-center gap-1 text-primary text-sm font-semibold hover:text-primary-container transition-colors group/link no-underline"
                          >
                            <span>Open {viewer.name}</span>
                            <span className="translate-y-[-0.5px] transition-transform group-hover/link:translate-x-0.5">
                              &gt;
                            </span>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          }
        />

        <section className="max-w-[1120px] mx-auto px-3 md:px-8 py-[36px] md:py-12">
          <div className="bg-gradient-to-br from-[#00c9a7] to-[#009179] rounded-3xl md:rounded-2xl py-10 px-6 md:p-2xl text-center space-y-6 md:space-y-lg relative overflow-hidden">
            <h2 className="font-display-lg text-[32px] md:text-display-lg font-bold relative z-10 max-w-[280px] md:max-w-none mx-auto leading-[1.1] md:leading-tight text-on-primary-container [html.light_&]:text-[#f5f7f6]">
              Open your file in seconds.
            </h2>
            <p className="font-sans md:font-headline-sm text-sm md:text-headline-sm font-medium md:font-normal text-on-primary-container/90 md:opacity-90 leading-relaxed md:leading-normal max-w-[290px] md:max-w-none mx-auto relative z-10 [html.light_&]:text-[#f5f7f6]/90">
              Browse FileViewerHub viewers for supported file formats.
            </p>
            <Link
              href="/categories"
              className="inline-flex items-center justify-center bg-on-primary-container hover:bg-[#00382d]/90 text-primary-container py-3 px-6 md:py-3.5 md:px-8 rounded-xl font-button-text text-sm md:text-lg font-bold active:scale-[0.98] md:active:scale-95 transition-all relative z-10 shadow-lg md:shadow-2xl border-none [html.light_&]:bg-[#f5f7f6] [html.light_&]:hover:bg-[#f5f7f6]/95 [html.light_&]:text-[#004e40] focus:outline-none focus:ring-2 focus:ring-on-primary-container"
            >
              Browse All Viewers
            </Link>
          </div>
        </section>
      </main>
      <Footer />

      <JsonLd schema={buildBlogCollectionPageSchema()} />
      <JsonLd schema={buildBlogIndexBreadcrumbSchema()} />
    </>
  );
}
