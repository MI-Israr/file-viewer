"use client";

const ogTitle =
  "Developer & Diagnostics File Viewers – Open HAR & IPYNB Files Online | FileViewerHub";
const ogDescription =
  "Open, inspect, and analyze developer and diagnostic files online. Preview Jupyter Notebooks and sanitize HTTP network logs locally in your browser.";
const ogUrl = "https://fileviewerhub.com/developer-file-viewers";

import { useState } from "react";
import { MdSearch, MdClose, MdFindInPage, MdChevronRight, MdCode, MdArrowForward } from "react-icons/md";
import Link from "next/link";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import CategoryFaqSection from "@/components/shared/CategoryFaqSection";

import {
  getCategoryFormatCards,
  getOtherCategoryHubs,
} from "@/config/viewerRegistry";

const formatCards = getCategoryFormatCards("dev").map((item) => ({
  ...item,
  isAvailable: true,
}));

const categoryFaqs = [
  {
    question: "Can I view Jupyter Notebooks (.ipynb) without installing Python or Jupyter?",
    answer:
      "Yes. FileViewerHub renders Markdown cells, syntax-highlighted code, and saved output artifacts directly in your browser without requiring a Python runtime, Conda environment, or local Jupyter server.",
  },
  {
    question: "Is my HAR file data sent to a remote server for inspection?",
    answer:
      "No. All HTTP Archive (HAR) files are parsed and rendered locally in your browser memory. Your network requests, payloads, headers, and cookies never leave your device.",
  },
  {
    question: "Can I sanitize sensitive tokens or cookies before sharing a HAR file?",
    answer:
      "Yes. The HAR Viewer includes built-in redaction controls to remove Authorization headers, session cookies, bearer tokens, and API keys client-side before exporting a sanitized HAR file.",
  },
  {
    question: "Is it safe to open notebooks or HAR files from untrusted sources?",
    answer:
      "Yes. FileViewerHub parses notebook structures purely as read-only data without executing any embedded Python scripts or triggering active network requests from logged HAR entries.",
  },
];

const comparisonData = [
  {
    format: "IPYNB",
    structure: "JSON (Notebook Cells)",
    primaryUse: "Data science, code sharing, documentation, computational research",
    keyCapability: "Rich Markdown rendering, code inspection, saved visual outputs",
  },
  {
    format: "HAR",
    structure: "JSON (HTTP Archive Log)",
    primaryUse: "Web debugging, performance analysis, API troubleshooting",
    keyCapability: "Request waterfall, payload inspection, client-side secret redaction",
  },
];

const otherHubs = getOtherCategoryHubs("/developer-file-viewers");

export default function DeveloperFileViewersPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFormats = formatCards.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.ext.toLowerCase().includes(searchQuery.toLowerCase())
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
                      name: "Developer & Diagnostics",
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
              <Link href="/" className="hover:text-primary transition-colors no-underline">
                Home
              </Link>
              <MdChevronRight className="text-[14px] text-on-surface-variant/40" />
              <Link href="/categories" className="hover:text-primary transition-colors no-underline">
                Categories
              </Link>
              <MdChevronRight className="text-[14px] text-on-surface-variant/40" />
              <span className="text-on-surface-variant font-medium">Developer & Diagnostics</span>
            </div>
          </div>

          <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
                Developer & Diagnostics File Viewers
              </h1>
              <div className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans flex flex-col gap-4">
                <p>
                  Open, inspect, and analyze developer and diagnostic files online. Preview Jupyter Notebooks safely without Python and sanitize HTTP network logs locally in your browser.
                </p>
              </div>

              {/* Search Bar */}
              <div className="w-full max-w-3xl relative mt-4 md:mt-8">
                <MdSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-on-surface-variant text-xl" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search developer formats..."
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
              Available Developer Viewers
            </h2>

            {filteredFormats.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-12 bg-surface-container rounded-[16px] border border-outline-variant min-h-[300px]">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
                {filteredFormats.map((item) => (
                  <div
                    key={item.slug}
                    className="rounded-2xl p-6 md:p-8 flex flex-col relative overflow-hidden transition-all duration-300 min-h-[260px] bg-surface-container [html.light_&]:bg-white border border-outline-variant/30 [html.light_&]:border-[#e6eaf0] hover:border-primary/50 hover:shadow-[0_4px_20px_rgba(68,229,194,0.08)] hover:-translate-y-1"
                  >
                    <span className="absolute top-6 right-6 md:top-8 md:right-8 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full select-none bg-primary/10 text-primary">
                      {item.ext}
                    </span>

                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 shrink-0 bg-surface-container-high [html.light_&]:bg-[#f1f5f9]">
                      {item.icon}
                    </div>

                    <div className="space-y-2 mb-6 flex-grow">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg md:text-xl font-bold text-on-surface font-sans">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-on-surface-variant/80 text-sm leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-auto">
                      <Link
                        href={item.path}
                        className="inline-flex items-center gap-1 text-primary text-sm font-semibold hover:text-primary-container transition-colors group/link"
                      >
                        <span>Open {item.title}</span>
                        <span className="translate-y-[-0.5px] transition-transform group-hover/link:translate-x-0.5">
                          &gt;
                        </span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Detailed Format Explanations */}
          <section className="w-full max-w-5xl mb-16 bg-surface-container-low border border-outline-variant/30 rounded-2xl p-6 md:p-8">
            <h2 className="text-xl font-bold text-on-surface mb-6">
              About Developer & Diagnostics Viewers
            </h2>
            <div className="text-base text-on-surface-variant leading-relaxed space-y-4 font-sans">
              <p>
                Modern software engineering and data science workflows produce diagnostic files, network traces, and interactive notebooks that are difficult to inspect without heavyweight desktop tooling. HTTP Archives (`.har`) capture comprehensive browser network sessions, while Jupyter Notebooks (`.ipynb`) blend Markdown documentation, executable code, and interactive visual outputs.
              </p>
              <p>
                FileViewerHub provides dedicated developer utilities running entirely inside your browser sandbox. Inspect request headers, timing waterfalls, and notebook cells safely on macOS, Windows, Linux, or mobile devices with zero server uploads and full client-side privacy.
              </p>
            </div>
          </section>

          {/* Format Overview Table */}
          <section className="w-full max-w-5xl mb-16">
            <h2 className="text-xl font-bold text-on-surface mb-6">
              Developer & Diagnostics Overview
            </h2>
            <div className="overflow-x-auto rounded-xl border border-outline-variant/30 bg-surface-container [html.light_&]:bg-white">
              <table className="w-full text-left text-sm text-on-surface border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/30 bg-surface-container-high/50">
                    <th className="p-4 font-bold">Format</th>
                    <th className="p-4 font-bold">Structure</th>
                    <th className="p-4 font-bold">Primary Use Case</th>
                    <th className="p-4 font-bold">Key Capabilities</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {comparisonData.map((row) => (
                    <tr
                      key={row.format}
                      className="hover:bg-surface-container-high/20 transition-colors"
                    >
                      <td className="p-4 font-mono font-bold text-primary">
                        {row.format}
                      </td>
                      <td className="p-4 text-on-surface-variant">
                        {row.structure}
                      </td>
                      <td className="p-4 text-on-surface-variant">
                        {row.primaryUse}
                      </td>
                      <td className="p-4 font-medium text-on-surface">
                        {row.keyCapability}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Category FAQ Section */}
          <CategoryFaqSection faqs={categoryFaqs} title="Developer & Diagnostics FAQ" />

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
