"use client";

const ogTitle =
  "Image File Viewers - Open HEIC & HEIF Photos Online | FileViewerHub";
const ogDescription =
  "Open supported image files online to preview photos, inspect metadata, and convert compatible formats directly in your browser.";
const ogUrl = "https://fileviewerhub.com/image-file-viewers";
const ogImage =
  "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp";

import { useState } from "react";
import { MdSearch, MdClose, MdFindInPage } from "react-icons/md";
import Link from "next/link";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import CategoryFaqSection from "@/components/shared/CategoryFaqSection";
import {
  MdChevronRight,
  MdImage,
  MdHourglassEmpty,
  MdArrowForward,
} from "react-icons/md";

import {
  getCategoryFormatCards,
  getOtherCategoryHubs,
} from "@/config/viewerRegistry";

const formatCards = [
  ...getCategoryFormatCards("image").map((item) => ({
    ...item,
    isAvailable: true,
  })),
  {
    ext: ".TIF / .TIFF",
    slug: "tiff-viewer",
    title: "TIFF Image Viewer",
    path: "#",
    isAvailable: false,
    icon: (
      <MdHourglassEmpty className="text-on-surface-variant text-2xl select-none" />
    ),
    description:
      "Open high-resolution uncompressed Tagged Image File Format (.tif and .tiff) graphics and multipage document scans. Coming soon to FileViewerHub.",
  },
];

const categoryFaqs = [
  {
    question:
      "Why do Apple iPhones save photographs in HEIC format instead of JPEG?",
    answer:
      "HEIC (High Efficiency Image Coding) uses advanced compression algorithms to deliver identical or superior photo visual quality at roughly 50% smaller file sizes compared to standard JPEG files.",
  },
  {
    question: "Can I convert HEIC photos to JPG or PNG without quality loss?",
    answer:
      "Yes. FileViewerHub decodes HEIC color channels in your browser and converts the image to full-resolution JPG or PNG formats without reducing dimensions or stripping EXIF camera data.",
  },
  {
    question: "Is my personal photo data secure when opening images online?",
    answer:
      "Yes. Image decoding and conversion take place 100% client-side in your web browser. Your private photographs are never uploaded to FileViewerHub or external servers.",
  },
];

const otherHubs = getOtherCategoryHubs("/image-file-viewers");

export default function ImageFileViewersPage() {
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
                      name: "Image File Viewers",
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
                Image File Viewers
              </span>
            </div>
          </div>

          <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
                Image File Viewers
              </h1>
              <div className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans flex flex-col gap-4">
                <p>
                  Open supported image formats such as HEIC, HEIF, Canon CR2 and
                  DNG RAW photos directly in your browser. Preview image
                  details, inspect metadata and use available conversion options
                  without installing specialist software.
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
              Available & Upcoming Image Viewers
            </h2>

            {filteredFormats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-surface-container-low border border-outline-variant/30 rounded-2xl mb-12">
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
                        <MdImage className="text-primary text-2xl select-none" />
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
              About Image File Viewers
            </h2>
            <div className="text-base text-on-surface-variant leading-relaxed space-y-4 font-sans">
              <p>
                High-Efficiency Image Format files (`.heic` and `.heif`) are
                modern compression containers used by Apple iOS and macOS
                devices to capture rich photo detail at half the file size of
                traditional JPEG images. However, viewing HEIC photos on
                Windows, Linux, or non-Apple web browsers often presents
                compatibility hurdles.
              </p>
              <p>
                FileViewerHub provides browser-native HEIC image decoders that
                render iPhone photographs instantly without uploading your
                photos to remote servers. Inspect camera EXIF metadata, review
                exposure details, and save your pictures to standard JPG or PNG
                formats directly on your local machine.
              </p>
              <p>
                Canon CR2 RAW files (`.cr2`) take a different approach: they
                store largely unprocessed sensor data alongside camera metadata
                and an embedded preview. The CR2 viewer decodes these files
                locally in your browser, shows fast embedded previews, renders
                full RAW images on demand, and exports JPG copies without
                uploading your photos.
              </p>
              <p>
                DNG Digital Negative files (`.dng`) are an openly documented RAW
                container originally developed by Adobe and used by various
                cameras, mobile devices and photo software. The DNG viewer uses
                the same local RAW engine: it validates the file, extracts the
                embedded preview, decodes the full sensor data on demand, and
                exports JPG copies without uploading your photos.
              </p>
              <p>
                Adobe Photoshop documents (`.psd`) and Photoshop Large Document
                files (`.psb`) are layered design containers. The PSD and PSB
                viewers parse the document structure locally in your browser:
                they display the hierarchical layer tree with groups, blend
                modes and bounds, decode a bounded composite preview, and review
                document metadata — all without uploading the file.
              </p>
            </div>
          </section>

          {/* Category FAQ Section */}
          <CategoryFaqSection faqs={categoryFaqs} title="Image File FAQ" />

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
