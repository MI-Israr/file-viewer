"use client";

import { useState } from "react";
import Link from "next/link";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import CategoryFilterPill from "@/components/shared/CategoryFilterPill";
import SearchBar from "@/components/shared/SearchBar";
import {
  getLiveViewers,
  getLiveCategories,
  getCategoryById,
  getCategoryViewerCount,
  searchViewers,
  VIEWER_ICONS,
} from "@/config/viewerRegistry";
import {
  MdFindInPage,
  MdChevronRight,
} from "react-icons/md";

export default function CategoriesPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const liveViewers = getLiveViewers();
  const categoryHubs = getLiveCategories().map((cat) => ({
    label: cat.label,
    path: cat.href || "/categories",
    count: getCategoryViewerCount(cat.id),
  }));

  const filteredViewers = searchViewers(searchQuery);

  return (
    <>
      <TopNavBar />

      <main className="grow bg-background text-on-surface font-sans">
        {/* Google CollectionPage JSON-LD Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": "https://fileviewerhub.com/#organization",
                  name: "FileViewerHub",
                  url: "https://fileviewerhub.com/",
                  logo: "https://fileviewerhub.com/icon.svg",
                  description:
                    "FileViewerHub provides privacy-first browser-based file viewers for supported email, contact, archive, database, spreadsheet, code, finance, image, document and map files.",
                },
                {
                  "@type": "WebSite",
                  "@id": "https://fileviewerhub.com/#website",
                  name: "FileViewerHub",
                  alternateName: "File Viewer Hub",
                  url: "https://fileviewerhub.com/",
                  description:
                    "FileViewerHub is a private online file viewer for supported file formats with zero server uploads.",
                  publisher: {
                    "@id": "https://fileviewerhub.com/#organization",
                  },
                },
                {
                  "@type": "CollectionPage",
                  "@id": "https://fileviewerhub.com/categories#webpage",
                  url: "https://fileviewerhub.com/categories",
                  name: "File Viewer Categories – Email, Data, Images & More | FileViewerHub",
                  description:
                    "Explore FileViewerHub tools for supported email, contact, database, spreadsheet, developer, finance, image, document and map files. Open supported files privately in your browser.",
                  isPartOf: {
                    "@id": "https://fileviewerhub.com/#website",
                  },
                  mainEntity: {
                    "@type": "ItemList",
                    "@id": "https://fileviewerhub.com/categories#itemlist",
                    name: "File Viewers List",
                    numberOfItems: liveViewers.length,
                    itemListElement: liveViewers.map((item, index) => ({
                      "@type": "ListItem",
                      position: index + 1,
                      name: item.name,
                      url: `https://fileviewerhub.com${item.slug}`,
                    })),
                  },
                },
              ],
            }),
          }}
        />

        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-outline-variant/20 bg-surface-container-low pb-16 md:pb-24">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#3c4a4512_1px,transparent_1px),linear-gradient(to_bottom,#3c4a4512_1px,transparent_1px)] bg-size-[24px_24px] pointer-events-none" />
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-150 h-75 bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

          {/* Breadcrumb List */}
          <div className="max-w-280 mx-auto px-3 md:px-8 pt-6 relative z-10">
            <div className="flex items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none">
              <Link
                href="/"
                className="hover:text-primary transition-colors no-underline"
              >
                Home
              </Link>
              <MdChevronRight className="text-[14px] text-on-surface-variant/40 select-none" />
              <span className="text-on-surface-variant font-medium">
                Categories
              </span>
            </div>
          </div>

          <div className="max-w-280 mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
                File Viewer Categories
              </h1>
              <p className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans">
                Explore free browser-based viewers for email messages, mail
                archives, contact files, databases, spreadsheets, data files,
                financial statements, and images. Open supported files privately
                in your browser without installing additional software.
              </p>
            </div>

            {/* Search Bar */}
            <div className="w-full max-w-3xl relative mt-4 md:mt-8">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search formats (e.g., CSV, HEIC, SQLITE)..."
                ariaLabel="Search formats"
              />
            </div>
          </div>
        </section>

        <section className="w-full flex flex-col items-center max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-16">
          {/* Main Content Layout */}
          <div className="w-full flex flex-col md:flex-row gap-8">
            {/* Sidebar Navigation (Desktop) */}
            <aside className="w-full md:w-70 shrink-0 sticky top-24 self-start max-h-[calc(100vh-120px)] overflow-y-auto custom-scrollbar bg-surface-container-low rounded-2xl border border-outline-variant/30 p-6 hidden md:block">
              <h2 className="font-label-mono text-label-mono text-on-surface-variant mb-6 uppercase tracking-wider">
                Categories
              </h2>
              <nav className="flex flex-col gap-2">
                {categoryHubs.map((cat) => (
                  <Link
                    key={cat.path}
                    href={cat.path}
                    className="px-4 py-2 rounded-lg font-body-md text-body-md flex items-center justify-between group cursor-pointer transition-all duration-200 text-left text-on-surface border border-transparent hover:bg-primary/10 hover:text-primary no-underline"
                  >
                    <span>{cat.label}</span>
                    <span className="px-2 py-0.5 rounded text-xs bg-surface-container-highest/50 text-on-surface-variant transition-colors group-hover:bg-primary/20 group-hover:text-primary">
                      {cat.count}
                    </span>
                  </Link>
                ))}
              </nav>
            </aside>

            {/* Mobile Category Scroll */}
            <div className="w-full flex md:hidden overflow-x-auto gap-2 pb-4 border-b border-outline-variant custom-scrollbar shrink-0">
              {categoryHubs.map((cat) => (
                <CategoryFilterPill
                  key={cat.path}
                  href={cat.path}
                  label={cat.label}
                  count={cat.count}
                  className="shrink-0"
                />
              ))}
            </div>

            {/* Format Grid */}
            <div className="grow">
              {filteredViewers.length === 0 ? (
                /* Beautiful Empty State */
                <div className="flex flex-col items-center justify-center text-center p-12 bg-surface-container rounded-2xl border border-outline-variant min-h-75">
                  <MdFindInPage className="text-6xl text-outline mb-4" />
                  <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">
                    No formats found
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant max-w-md mb-6">
                    We couldn't find any file formats matching "{searchQuery}".
                  </p>
                  <button
                    onClick={() => setSearchQuery("")}
                    className="bg-primary text-background font-body-sm text-body-sm font-bold px-6 py-2 rounded-lg hover:bg-primary/95 hover:scale-[1.02] active:scale-95 transition-all"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                /* Active Cards Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredViewers.map((item) => (
                    <div
                      key={item.slug}
                      className="bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] rounded-2xl p-6 md:p-8 flex flex-col hover:border-primary/40 [html.light_&]:hover:border-primary/30 hover:shadow-[0_8px_24px_-8px_rgba(68,229,194,0.15)] [html.light_&]:hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group min-h-62.5"
                    >
                      {/* File extension badge positioned absolutely in top right */}
                      <span className="absolute top-6 right-6 md:top-8 md:right-8 text-[10px] font-mono font-semibold px-2 py-0.5 bg-primary/10 text-primary rounded-full select-none">
                        {item.extensions.map((e) => e.toUpperCase()).join(" / ")}
                      </span>

                      {/* Icon container */}
                      <div className="bg-surface-container-high [html.light_&]:bg-[#f1f5f9] text-primary w-12 h-12 rounded-xl flex items-center justify-center mb-5 shrink-0 [&>svg]:w-6 [&>svg]:h-6">
                        {VIEWER_ICONS[item.iconKey] || VIEWER_ICONS.eml}
                      </div>

                      {/* Content */}
                      <div className="space-y-2 mb-6 grow">
                        <h3 className="text-lg md:text-xl font-bold text-on-surface font-sans">
                          {item.name}
                        </h3>
                        <p className="text-on-surface-variant/80 text-sm leading-relaxed">
                          {item.description || item.purpose || item.short}
                        </p>
                      </div>

                      {/* Action link */}
                      <div className="mt-auto">
                        <Link
                          href={item.slug}
                          className="inline-flex items-center gap-1 text-primary text-sm font-semibold hover:text-primary-container transition-colors group/link"
                        >
                          <span>Open {item.name}</span>
                          <span className="translate-y-[-0.5px] transition-transform group-hover/link:translate-x-0.5">
                            &gt;
                          </span>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
