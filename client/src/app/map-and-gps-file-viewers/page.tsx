"use client";

const ogTitle =
  "Maps & GPS File Viewers – GPX, KML & GeoJSON | FileViewerHub";
const ogDescription =
  "Explore free online Maps & GPS file viewers. Open GPX tracks, KML/KMZ Google Earth files, and GeoJSON data directly on an interactive map in your browser.";
const ogUrl = "https://fileviewerhub.com/map-and-gps-file-viewers";
const ogImage =
  "https://fileviewerhub.com/gpx-viewer-online-browser-preview-dark.webp";


import { useState } from "react";
import { MdSearch, MdClose, MdFindInPage } from "react-icons/md";
import Link from "next/link";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import CategoryFaqSection from "@/components/shared/CategoryFaqSection";
import {
  MdChevronRight,
  MdArrowForward,
} from "react-icons/md";




const categoryFaqs = [
  {
    question: "Is my location data uploaded to a server?",
    answer:
      "No. FileViewerHub processes all map and GPS data locally in your web browser. Your GPX, KML, and GeoJSON files are never uploaded to any server, ensuring complete privacy for your location data.",
  },
  {
    question: "Can I view elevation profiles and distances for GPX tracks?",
    answer:
      "Yes. Our GPX viewer automatically calculates distance and renders elevation profiles for tracks and routes contained in your file.",
  },
  {
    question: "Do you support compressed KMZ files?",
    answer:
      "Yes, our KMZ Viewer extracts and processes the compressed archive directly in your browser, rendering the KML and associated assets (like images) without requiring manual extraction.",
  },
];

const comparisonData = [
  {
    format: "GPX",
    structure: "XML-based",
    features: "Waypoints, Routes, Tracks",
    ecosystem: "GPS Devices, Fitness Apps",
    useCase: "Fitness tracking, hiking, geocaching",
  },
  {
    format: "KML / KMZ",
    structure: "XML-based / Zipped XML",
    features: "Placemarks, Polygons, Overlays",
    ecosystem: "Google Earth, GIS Software",
    useCase: "Visual map annotation, 3D viewing",
  },
  {
    format: "GeoJSON",
    structure: "JSON-based",
    features: "Points, Lines, Polygons with Properties",
    ecosystem: "Web Mapping, Modern APIs",
    useCase: "Web GIS applications, data exchange",
  },
];

import {
  getCategoryFormatCards,
  getOtherCategoryHubs,
} from "@/config/viewerRegistry";

const formatCards = getCategoryFormatCards("maps").map((item) => ({
  ...item,
  isAvailable: true,
}));

const otherHubs = getOtherCategoryHubs("/map-and-gps-file-viewers");

export default function MapGpsFileViewersPage() {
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
                      name: "Maps & GPS",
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
              <span className="text-on-surface-variant font-medium">Maps & GPS</span>
            </div>
          </div>

          <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
                Maps & GPS
              </h1>
              <div className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans flex flex-col gap-4">
                <p>
                  Open GPX, KML, KMZ and GeoJSON files on an interactive map. Explore routes, waypoints, placemarks, boundaries and geospatial properties directly in your browser.
                </p>
              </div>

            {/* Search Bar */}
            <div className="w-full max-w-3xl relative mt-4 md:mt-8">
              <MdSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-on-surface-variant text-xl" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search formats..."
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
            Available Map & GPS Viewers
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                  {item.icon}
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
            About Maps & GPS
          </h2>
          <div className="text-base text-on-surface-variant leading-relaxed space-y-4 font-sans">
            <p>
              Map and GPS data come in a variety of structured formats, from fitness tracking XML formats like `.gpx` to robust Geographic Information System formats like `.kml` and `.geojson`. Inspecting these files often requires dedicated desktop GIS software or cloud platforms that compromise your privacy.
            </p>
            <p>
              FileViewerHub provides powerful, interactive web-based map tools that render your spatial data completely in your browser. Whether you need to view hiking tracks, analyze polygon geometry, or validate GeoJSON properties, our tools let you explore your data securely without uploading files to any external server.
            </p>
          </div>
        </section>

        {/* Format Comparison Table */}
        <section className="w-full max-w-5xl mb-16">
          <h2 className="text-xl font-bold text-on-surface mb-6">
            Format Comparison: GPX vs KML vs GeoJSON
          </h2>
          <div className="overflow-x-auto rounded-xl border border-outline-variant/30 bg-surface-container [html.light_&]:bg-white">
            <table className="w-full text-left text-sm text-on-surface border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container-high/50">
                  <th className="p-4 font-bold">Format</th>
                  <th className="p-4 font-bold">Data Structure</th>
                  <th className="p-4 font-bold">Supported Features</th>
                  <th className="p-4 font-bold">Primary Ecosystem</th>
                  <th className="p-4 font-bold">Common Use Case</th>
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
                      {row.features}
                    </td>
                    <td className="p-4 text-on-surface-variant">
                      {row.ecosystem}
                    </td>
                    <td className="p-4 font-medium text-on-surface">
                      {row.useCase}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Category FAQ Section */}
        <CategoryFaqSection faqs={categoryFaqs} title="Maps & GPS FAQ" />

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
