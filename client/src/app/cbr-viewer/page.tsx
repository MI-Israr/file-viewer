import ComicArchiveViewerClient from "@/components/viewers/ComicArchiveViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";
import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free CBR & CBZ Viewer - Open Comic Archives | FileViewerHub",
  },
  description:
    "Open, read, and sanitize CBR and CBZ comic archives privately in your browser. Single-page, two-page spreads, manga RTL mode, bookmarks, and no server uploads.",
  alternates: {
    canonical: "https://fileviewerhub.com/cbr-viewer",
  },
  openGraph: {
    title: "Free CBR & CBZ Viewer - Open Comic Archives | FileViewerHub",
    description:
      "Open, read, and sanitize CBR and CBZ comic archives privately in your browser. Single-page, two-page spreads, manga RTL mode, bookmarks, and no server uploads.",
    url: "https://fileviewerhub.com/cbr-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online CBR and CBZ comic archive viewer and sanitizer in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free CBR & CBZ Viewer – Open Comic Archives | FileViewerHub",
    description:
      "Open, read, and sanitize CBR and CBZ comic archives privately in your browser. Single-page, two-page spreads, manga RTL mode, bookmarks, and no server uploads.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your comic file",
    body: "Drag and drop your .cbr or .cbz comic archive into the upload zone, or click to choose from your device.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "Start reading instantly",
    body: "FileViewerHub decompresses the archive locally in WebAssembly, orders pages sequentially, and renders the comic in browser memory.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Customize view or sanitize",
    body: "Switch between single-page or two-page spreads, toggle Manga RTL mode, bookmark pages, zoom, or sanitize the archive into a clean CBZ.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a CBR file?",
    answer:
      "A CBR file is a comic book archive that uses RAR compression to bundle sequential page images into a single file. The .cbr extension tells comic readers to treat the archive as an ordered sequence of images rather than a general-purpose compressed folder.",
  },
  {
    question: "What is a CBZ file?",
    answer:
      "A CBZ file is a comic book archive that uses ZIP compression. It contains ordered page images (JPEG, PNG, WebP, etc.) bundled together. CBZ is the most widely supported comic archive format because ZIP is built into virtually every operating system.",
  },
  {
    question: "What is the difference between CBR and CBZ?",
    answer:
      "CBR uses RAR compression while CBZ uses ZIP compression. Both contain the same types of comic page images. RAR can achieve better compression ratios for some content, while ZIP is more universally supported. FileViewerHub's sanitizer always outputs CBZ because creating RAR archives in the browser is not practical.",
  },
  {
    question: "Can I open CBR files without installing a comic reader?",
    answer:
      "Yes. Drag and drop your .cbr file into the FileViewerHub viewer and the pages are extracted and displayed directly in your browser. No desktop software installation is required. The RAR decompression happens locally using WebAssembly.",
  },
  {
    question: "Can I read manga right to left?",
    answer:
      "Yes. Enable Manga Mode or select RTL reading direction. The reader reverses the page-turn direction and adjusts two-page spread ordering so the earlier page appears on the right. If the archive includes ComicInfo.xml with a manga indicator, RTL mode is enabled automatically.",
  },
  {
    question: "Does FileViewerHub remember where I stopped reading?",
    answer:
      "Yes. The viewer stores your current page, bookmarks, and reading direction locally in your browser using a privacy-friendly fingerprint based on file size and byte samples. When you reopen the same comic, reading resumes where you left off. No filenames or file contents are stored.",
  },
  {
    question: "Where are my bookmarks stored?",
    answer:
      "Bookmarks are stored locally in your browser's localStorage. They are associated with a fingerprint derived from the file's size and partial byte samples, not the filename. Bookmarks are never uploaded to any server.",
  },
  {
    question: "What does the CBR/CBZ sanitizer remove?",
    answer:
      "The sanitizer scans the archive structure and creates a new CBZ containing only validated comic page images and, optionally, a safely reconstructed ComicInfo.xml. It removes HTML, JavaScript, SVG, executable files, nested archives, system files, unsafe paths, and other non-page entries. This is structural sanitization, not antivirus scanning.",
  },
  {
    question: "Why does a sanitized CBR download as CBZ?",
    answer:
      "The sanitizer creates a new ZIP-based archive because creating RAR files in the browser is not practical. ZIP is the standard container for CBZ and is universally compatible. The page images inside are preserved without re-encoding where possible, so visual quality is maintained.",
  },
  {
    question: "Does sanitizing a comic reduce image quality?",
    answer:
      "No. The sanitizer preserves validated page image bytes without re-encoding JPEG, PNG, WebP, or other supported images. This avoids quality loss. However, embedded metadata inside the page images themselves (such as EXIF or IPTC data) is not removed unless that feature is explicitly implemented.",
  },
  {
    question: "Can FileViewerHub open password-protected CBR or CBZ files?",
    answer:
      "FileViewerHub can open password-protected CBZ (ZIP) and CBR (RAR) archives when the encryption method is supported by the browser-based parser. You will be prompted to enter the password. The password is never stored, logged, or sent to any server.",
  },
  {
    question: "Why are some pages missing or unsupported?",
    answer:
      "The viewer only renders browser-compatible raster image formats (JPEG, PNG, WebP, GIF, BMP, and AVIF when the browser supports it). Pages in unsupported formats, pages with invalid image signatures, or entries that are not images are excluded. The archive summary shows how many entries were unsupported.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-cbr", label: "What is CBR" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "cbr-vs-cbz", label: "Compare" },
  { id: "sanitizer", label: "Sanitizer" },
  { id: "comicinfo", label: "ComicInfo" },
  { id: "without-reader", label: "Without software" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const cbrFacts = [
  { dt: "Extensions", dd: ".cbr, .cbz" },
  { dt: "Full names", dd: "Comic Book RAR / ZIP Archive" },
  { dt: "Category", dd: "Comic Book Archive" },
  { dt: "Container", dd: "RAR (CBR) / ZIP (CBZ)" },
  { dt: "Typical content", dd: "Sequential comic page images" },
  { dt: "Optional metadata", dd: "ComicInfo.xml" },
  { dt: "Reading directions", dd: "LTR / RTL (Manga)" },
  { dt: "Sanitized output", dd: "CBZ (.cbz archive)" },
];

const whatYouCanViewItems = [
  "High-resolution comic and manga page images",
  "Single-page view and two-page spread layouts",
  "Lazy-loaded thumbnail rail for quick page jumping",
  "Right-to-left (RTL) manga reading order",
  "ComicInfo.xml metadata (series, issue, creators, summary)",
  "Bookmark positions and automatic reading progress resume",
  "Clean sanitized archive summaries and export tools",
];

const programs = [
  "Calibre (Cross-platform)",
  "CDisplayEx (Windows & Android)",
  "YACReader (Windows, macOS, Linux, iOS)",
  "MComic (Cross-platform)",
  "FileViewerHub (online, no install)",
];

export default function CbrViewerPage() {
  return (
    <ComicArchiveViewerClient
      viewerName="CBR & CBZ Viewer"
      fileExtension=".cbr,.cbz"
      fileFormatName="CBR or CBZ"
      heroTitle="Free Online CBR & CBZ Viewer"
      description="Open, read, and sanitize CBR and CBZ comic archives privately in your browser. Single-page, two-page spreads, manga RTL mode, bookmarks, and no server uploads."
      trustBadges={["No signup", "Local processing", "Files stay local", "Opens without comic reader"]}
      dropZoneAcceptText="Drop your CBR or CBZ file here"
      dropZoneSubText="or choose a comic archive from your device"
      dropZoneIcon="upload_file"
      formatsTags={[".CBR", ".CBZ", "Comic Archive", "Manga"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Open a CBR or CBZ file in your browser, choose your reading layout, and sanitize the archive when needed."
      ctaButtonText="Open Comic Archive"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample Comic",
        url: "/samples/comic/sample-comic.cbz",
        filename: "sample-comic.cbz",
        mimeType: "application/zip",
      }}
    >
      {/* What Is a CBR / CBZ File? */}
      <section id="what-is-cbr" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a CBR or CBZ comic archive?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  CBR (Comic Book RAR) and CBZ (Comic Book ZIP) are archive containers designed specifically for bundling sequential comic book and manga page images into a single convenient file.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Rather than manually extracting dozens of individual JPEG, PNG, or WebP images into a folder, comic readers inspect the internal structure, sort filenames in natural alphanumeric sequence, and present them in a seamless reading view.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub decompresses and renders these archives locally in your browser memory using WebAssembly. Your comics never leave your device, ensuring maximum speed and complete privacy.
              </p>
            </div>
            <QuickFacts title="CBR & CBZ – QUICK FACTS" facts={cbrFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side Comic Reader Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your comic book archives inside your browser for instant viewing, reading customization, and archive sanitization without compromising your privacy.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            {/* Feature 1 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdLayers className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                In-Browser RAR & ZIP Extraction
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Avoid installing heavy desktop comic viewers or unarchiving tools. Our client-side WebAssembly engine decompresses .cbr (RAR) and .cbz (ZIP) files directly in your browser, enabling instant previewing on any device in milliseconds.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdSearch className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Spreads, Manga & RTL Reading
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Read your comics the way they were meant to be enjoyed. Switch between single-page and two-page spreads with smart cover alignment, enable Manga RTL mode for authentic Japanese comic reading, and zoom smoothly on high-resolution panels.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdShield className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Safe Local CBZ Sanitization
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Clean and optimize comic archives with a single click. Strip executables, scripts, nested archives, directory traversal paths, and OS junk files while preserving visual page quality in a standardized, universally compatible CBZ archive.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can View */}
      <section id="what-you-can-view" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can view inside a CBR / CBZ file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            FileViewerHub renders browser-compatible raster page images in bounded memory. Non-image entries or unsupported formats are safely bypassed.
          </p>
        </div>
      </section>

      {/* CBR vs CBZ: What's the Difference? */}
      <section id="cbr-vs-cbz" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            CBR vs CBZ: What&apos;s the Difference?
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-outline-variant/20 rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-surface-container-high text-on-surface">
                  <th className="text-left px-4 py-3 font-semibold">Property</th>
                  <th className="text-left px-4 py-3 font-semibold">CBR</th>
                  <th className="text-left px-4 py-3 font-semibold">CBZ</th>
                </tr>
              </thead>
              <tbody className="text-on-surface-variant">
                <tr className="border-t border-outline-variant/10">
                  <td className="px-4 py-3 font-medium text-on-surface">Container format</td>
                  <td className="px-4 py-3">RAR (.rar container)</td>
                  <td className="px-4 py-3">ZIP (.zip container)</td>
                </tr>
                <tr className="border-t border-outline-variant/10 bg-surface-container-lowest/50">
                  <td className="px-4 py-3 font-medium text-on-surface">File extension</td>
                  <td className="px-4 py-3">.cbr</td>
                  <td className="px-4 py-3">.cbz</td>
                </tr>
                <tr className="border-t border-outline-variant/10">
                  <td className="px-4 py-3 font-medium text-on-surface">Typical contents</td>
                  <td className="px-4 py-3">Sequential comic page images</td>
                  <td className="px-4 py-3">Sequential comic page images</td>
                </tr>
                <tr className="border-t border-outline-variant/10 bg-surface-container-lowest/50">
                  <td className="px-4 py-3 font-medium text-on-surface">Universal compatibility</td>
                  <td className="px-4 py-3">Requires RAR decompression</td>
                  <td className="px-4 py-3">Native ZIP support everywhere</td>
                </tr>
                <tr className="border-t border-outline-variant/10">
                  <td className="px-4 py-3 font-medium text-on-surface">Sanitized output</td>
                  <td className="px-4 py-3">CBZ (ZIP format)</td>
                  <td className="px-4 py-3">CBZ (ZIP format)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-on-surface-variant text-sm leading-relaxed">
            The sanitizer always outputs CBZ because creating RAR archives in the browser is not practical. ZIP is the standard container for CBZ and is universally compatible. CBR and CBZ use different compression algorithms internally - they are not identical formats, even though both serve the same purpose of bundling comic page images.
          </p>
        </div>
      </section>

      {/* Sanitizer Section */}
      <section id="sanitizer" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Sanitize a CBR or CBZ Comic Archive
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The sanitizer creates a new CBZ containing validated comic page images and, when selected, safely reconstructed comic metadata. It removes archive entries that are not needed for reading, including unsupported files, unsafe paths, and common system files.
          </p>
          <SecurityNote
            title="Important"
            text="This is structural archive sanitization, not antivirus scanning, and it does not guarantee that an image file is free from every possible security issue."
          />
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-on-surface">What gets removed during sanitization</h3>
            <FeaturesList
              items={[
                "HTML and JavaScript files",
                "SVG and executable files",
                "Nested archives (.zip, .rar, .7z)",
                "System files (.DS_Store, Thumbs.db, desktop.ini)",
                "Unsafe paths (directory traversal, absolute paths)",
                "Archive comments and empty directories",
                "Resource fork files (__MACOSX)",
                "Unknown binary and corrupt entries",
              ]}
            />
          </div>
          <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/20 space-y-2">
            <h3 className="font-semibold text-on-surface text-base">Page image quality</h3>
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed m-0">
              Page images are kept without re-encoding where possible. This preserves their original visual quality. However, embedded metadata inside the page images themselves (such as EXIF or IPTC data) is not removed by the structural sanitizer.
            </p>
          </div>
        </div>
      </section>

      {/* ComicInfo Section */}
      <section id="comicinfo" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What Is ComicInfo.xml?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Some comic archives include an optional XML metadata file named ComicInfo.xml. It provides structured bibliographic details such as comic title, series name, issue number, creator credits (writer, penciller, inker, colorist), publisher, language, page count, and reading direction.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            When ComicInfo.xml is present and indicates right-to-left or manga orientation, FileViewerHub automatically configures Manga RTL mode for a tailored reading experience. The reader works seamlessly with or without metadata present.
          </p>
        </div>
      </section>

      {/* Open Comic Archives Without Desktop Software */}
      <section id="without-reader" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open CBR and CBZ files without dedicated desktop software
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need to install heavy desktop comic viewers like Calibre or CDisplayEx just to inspect or read a comic file. FileViewerHub operates entirely in your web browser, making it functional across Windows, macOS, Linux, Chromebooks, iPads, and mobile phones.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            This is ideal for quickly reading comic issues, verifying downloaded archives, or sanitizing files before transferring them to e-readers.
          </p>
        </div>
      </section>

      {/* What Programs Open CBR & CBZ Files? */}
      <section id="programs" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open CBR and CBZ files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Several established comic readers can open CBR and CBZ files across various operating systems:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-xs text-on-surface-variant">
            FileViewerHub is a browser-based file reading tool and is not a full replacement for desktop comic library management software.
          </p>
        </div>
      </section>

      {/* Is It Safe */}
      <section id="is-safe" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is It Safe to Open Comic Archives Online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Comic book archives can sometimes contain unwanted extra files, scripts, or bloated assets. FileViewerHub runs entirely client-side in browser sandbox memory. Your comic files, passwords, reading progress, and page images never leave your computer and are never uploaded to our servers.
          </p>
          <SecurityNote
            title="Privacy"
            text="Comic archive contents, page images, passwords, and reading progress never leave your browser. Only anonymised telemetry (such as viewer type and file size bucket) may be collected."
          />
        </div>
      </section>
    </ComicArchiveViewerClient>
  );
}