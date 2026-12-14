"use client";

const ogTitle =
  "Document File Viewers – Open XPS & OXPS Documents Online | FileViewerHub";
const ogDescription =
  "Open supported document and fixed-layout files online to preview pages, inspect metadata, search text, and export to PDF directly in your browser.";
const ogUrl = "https://fileviewerhub.com/document-file-viewers";
const ogImage =
  "https://fileviewerhub.com/default-social-preview-dark.webp";

import { useState } from "react";
import {
  MdSearch,
  MdClose,
  MdFindInPage,
  MdChevronRight,
  MdDescription,
  MdHourglassEmpty,
  MdArrowForward,
} from "react-icons/md";
import Link from "next/link";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import CategoryFaqSection from "@/components/shared/CategoryFaqSection";

import {
  getCategoryFormatCards,
  getOtherCategoryHubs,
} from "@/config/viewerRegistry";

const formatCards = [
  ...getCategoryFormatCards("document").map((item) => ({ ...item, isAvailable: true })),
  {
    ext: ".DJVU",
    slug: "djvu-viewer",
    title: "DjVu Document Viewer",
    path: "#",
    isAvailable: false,
    icon: <MdHourglassEmpty className="text-on-surface-variant text-2xl select-none" />,
    description:
      "Open and read scanned DjVu documents, books, and high-resolution digital manuscripts. Coming soon to FileViewerHub.",
  },
  {
    ext: ".EPUB",
    slug: "epub-viewer",
    title: "EPUB Document Reader",
    path: "#",
    isAvailable: false,
    icon: <MdHourglassEmpty className="text-on-surface-variant text-2xl select-none" />,
    description:
      "Open and read EPUB electronic publications and digital eBooks directly in your web browser. Coming soon to FileViewerHub.",
  },
];

const categoryFaqs = [
  {
    question: "What is a fixed-layout document format?",
    answer:
      "Fixed-layout document formats like XPS and OXPS preserve exact typography, vector graphics, image placement, and page dimensions across different devices and printers, ensuring documents render identically everywhere.",
  },
  {
    question:
      "Can I open XPS and OXPS documents without installing Microsoft XPS Viewer?",
    answer:
      "Yes. FileViewerHub decodes XML Paper Specification documents directly in your web browser with zero server uploads, providing an install-free solution on Windows, macOS, Linux, and mobile devices.",
  },
  {
    question: "Can I convert or export XPS documents to PDF?",
    answer:
      "Yes. FileViewerHub includes a built-in client-side PDF exporter that converts multi-page XPS and OXPS files directly to standard PDF documents locally in your browser memory.",
  },
];

const otherHubs = getOtherCategoryHubs("/document-file-viewers");

export default function DocumentFileViewersPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFormats = formatCards.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.ext.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": `${ogUrl}#webpage`,
                url: ogUrl,
                name: ogTitle,
                description: ogDescription,
                breadcrumb: {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    {
                      "@type": "ListItem",
                      position: 1,
                      name: "Home",
                      item: "https://fileviewerhub.com/",
                    },
                    {
                      "@type": "ListItem",
                      position: 2,
                      name: "Categories",
                      item: "https://fileviewerhub.com/categories",
                    },
                    {
                      "@type": "ListItem",
                      position: 3,
                      name: "Document File Viewers",
                      item: ogUrl,
                    },
                  ],
                },
              },
              {
                "@type": "FAQPage",
                "@id": `${ogUrl}#faq`,
                mainEntity: categoryFaqs.map((faq) => ({
                  "@type": "Question",
                  name: faq.question,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: faq.answer,
                  },
                })),
              },
            ],
          }),
        }}
      />

      <TopNavBar />

      <main className="flex-grow flex flex-col relative w-full bg-background">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-outline-variant/20 bg-surface-container-low pb-16 md:pb-24">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#3c4a4512_1px,transparent_1px),linear-gradient(to_bottom,#3c4a4512_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

          {/* Breadcrumb List */}
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 pt-6 relative z-10">
            <div className="flex items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none">
              <Link
                href="/"
                className="hover:text-primary transition-colors no-underline"
              >
                Home
              </Link>
              <MdChevronRight className="text-[14px] text-on-surface-variant/40" />
              <Link
                href="/categories"
                className="hover:text-primary transition-colors no-underline"
              >
                Categories
              </Link>
              <MdChevronRight className="text-[14px] text-on-surface-variant/40" />
              <span className="text-on-surface-variant font-medium">
                Document File Viewers
              </span>
            </div>
          </div>

          <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
                Document File Viewers
              </h1>
              <div className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans flex flex-col gap-4">
                <p>
                  Open supported document formats such as XPS and OXPS directly in
                  your browser. Read paginated pages, search text, inspect
                  embedded resources, and export to PDF without installing desktop
                  software.
                </p>
              </div>

              {/* Search Bar */}
              <div className="w-full max-w-3xl relative mt-4 md:mt-8">
                <MdSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-on-surface-variant text-xl" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search document formats..."
                  className="w-full bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] text-on-surface font-sans text-base rounded-2xl py-4 pl-12 pr-12 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors cursor-pointer border-0 bg-transparent flex"
                    title="Clear search"
                  >
                    <MdClose className="text-xl" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="w-full flex flex-col items-center max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-16">
          {/* Viewer Cards Grid */}
          <section className="w-full max-w-5xl mb-16">
            <h2 className="text-xl font-bold text-on-surface mb-6">
              Available &amp; Upcoming Document Viewers
            </h2>

            {filteredFormats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-surface-container-low border border-outline-variant/30 rounded-2xl mb-12">
                <MdFindInPage className="text-6xl text-outline mb-4" />
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">
                  No formats found
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-md mb-6">
                  We couldn&apos;t find any file formats matching &quot;{searchQuery}&quot;.
                </p>
                <button
                  onClick={() => setSearchQuery("")}
                  className="bg-primary text-background font-body-sm text-body-sm font-bold px-6 py-2 rounded-lg hover:bg-primary/95 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 justify-center">
                {filteredFormats.map((item) => (
                  <div
                    key={item.slug}
                    className={`rounded-2xl p-6 md:p-8 flex flex-col relative overflow-hidden transition-all duration-300 min-h-[260px] ${
                      item.isAvailable
                        ? "bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] hover:border-primary/50 hover:shadow-[0_4px_20px_rgba(68,229,194,0.08)] hover:-translate-y-1"
                        : "bg-surface-container-low/50 border border-outline-variant/20 opacity-75"
                    }`}
                  >
                    <span
                      className={`absolute top-6 right-6 md:top-8 md:right-8 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full select-none ${
                        item.isAvailable
                          ? "bg-primary/10 text-primary"
                          : "bg-surface-container-highest text-on-surface-variant/70"
                      }`}
                    >
                      {item.ext}
                    </span>

                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 shrink-0 ${
                        item.isAvailable
                          ? "bg-surface-container-high [html.light_&]:bg-[#f1f5f9]"
                          : "bg-surface-container-highest/40"
                      }`}
                    >
                      {item.isAvailable ? (
                        <MdDescription className="text-primary text-2xl select-none" />
                      ) : (
                        <MdHourglassEmpty className="text-on-surface-variant/50 text-2xl select-none" />
                      )}
                    </div>

                    <div className="space-y-2 mb-6 flex-grow">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg md:text-xl font-bold text-on-surface font-sans">
                          {item.title}
                        </h3>
                        {!item.isAvailable && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container-highest text-on-surface-variant/80">
                            Coming Soon
                          </span>
                        )}
                      </div>
                      <p className="text-on-surface-variant/80 text-sm leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-auto">
                      {item.isAvailable ? (
                        <Link
                          href={item.path}
                          className="inline-flex items-center gap-1 text-primary text-sm font-semibold hover:text-primary-container transition-colors group/link"
                        >
                          <span>Open {item.title}</span>
                          <span className="translate-y-[-0.5px] transition-transform group-hover/link:translate-x-0.5">
                            &gt;
                          </span>
                        </Link>
                      ) : (
                        <span className="text-xs font-medium text-on-surface-variant/60">
                          In Development
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Detailed Format Explanations */}
          <section className="w-full max-w-5xl mb-16 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-6 md:p-8">
            <h2 className="text-xl font-bold text-on-surface mb-6">
              About Document File Viewers
            </h2>
            <div className="text-base text-on-surface-variant leading-relaxed space-y-4 font-sans">
              <p>
                Document and fixed-layout file formats such as XML Paper
                Specification (.xps) and OpenXPS (.oxps) are designed to preserve
                exact page presentation, typographic styles, vector paths, and
                embedded imagery across all computer platforms and print devices.
              </p>
              <p>
                Because modern operating systems may lack built-in desktop
                software for opening legacy fixed-layout files, FileViewerHub
                provides instant in-browser decoding. You can inspect multi-page
                documents, search text, extract embedded images, and export clean
                PDF files directly on your local machine without uploading your
                confidential documents to external servers.
              </p>
            </div>
          </section>

          {/* Category FAQ Section */}
          <CategoryFaqSection
            faqs={categoryFaqs}
            title="Document File FAQ"
          />

          {/* Cross-Link Hub Strip */}
          <section className="w-full max-w-5xl pt-8 border-t border-outline-variant/30">
            <h2 className="text-lg font-bold text-on-surface mb-6">
              Browse Other Categories
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {otherHubs.map((hub) => (
                <Link
                  key={hub.path}
                  href={hub.path}
                  className="bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] hover:border-primary/50 hover:shadow-[0_4px_20px_rgba(68,229,194,0.08)] hover:-translate-y-1 rounded-xl p-4 flex flex-col justify-between transition-all no-underline group duration-300"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                        {hub.title}
                      </span>
                      <MdArrowForward className="text-on-surface-variant/40 group-hover:text-primary group-hover:translate-x-1 transition-all text-base" />
                    </div>
                    <p className="text-xs text-on-surface-variant/80 m-0 font-mono">
                      {hub.desc}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-primary mt-3 inline-block">
                    {hub.count}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </section>
      </main>

      <Footer />
    </>
  );
}
