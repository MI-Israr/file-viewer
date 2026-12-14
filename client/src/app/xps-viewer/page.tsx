import XpsViewerClient from "@/components/viewers/XpsViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";
import { MdLayers, MdSearch, MdPictureAsPdf } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free XPS & OXPS Viewer – Open Fixed-Layout Documents Online | FileViewerHub",
  },
  description:
    "Open, view, search, and export XPS and OXPS documents to PDF privately in your browser. Browse pages, inspect metadata, and extract images with no server uploads required.",
  alternates: {
    canonical: "https://fileviewerhub.com/xps-viewer",
  },
  openGraph: {
    title: "Free XPS & OXPS Viewer – Open Fixed-Layout Documents Online | FileViewerHub",
    description:
      "Open, view, search, and export XPS and OXPS documents to PDF privately in your browser. Browse pages, inspect metadata, and extract images with no server uploads required.",
    url: "https://fileviewerhub.com/xps-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online XPS and OXPS document viewer and PDF converter in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free XPS & OXPS Viewer – Open Fixed-Layout Documents Online | FileViewerHub",
    description:
      "Open, view, search, and export XPS and OXPS documents to PDF privately in your browser. Browse pages, inspect metadata, and extract images with no server uploads required.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Choose your document",
    body: "Drop an .xps or .oxps file into the viewer or choose it from your device.",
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
    title: "View the pages",
    body: "FileViewerHub inspects the document package and opens supported pages in the browser reader.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Search, extract or export",
    body: "Navigate pages, search document text, zoom, extract images, or export the document directly to PDF.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is an XPS file?",
    answer:
      "An XPS (XML Paper Specification) file is a fixed-layout electronic document format developed by Microsoft to preserve document layout, formatting, vector artwork, fonts, and appearance across different devices and printers.",
  },
  {
    question: "What is an OXPS file?",
    answer:
      "An OXPS file is an OpenXPS document, the standardized open specification of the format defined by ECMA-388. Like XPS, it uses an Open Packaging Conventions (ZIP) container containing fixed-layout pages and embedded document resources.",
  },
  {
    question: "What is the difference between XPS and OXPS?",
    answer:
      "XPS is Microsoft's legacy format, while OXPS is the standardized ECMA-388 OpenXPS format. Both use ZIP-based packaging to store paginated pages. The primary internal difference is the XML namespace URIs. FileViewerHub automatically detects and supports both formats seamlessly.",
  },
  {
    question: "Can I open XPS files without Microsoft XPS Viewer?",
    answer:
      "Yes. Drag and drop your .xps or .oxps file into FileViewerHub to view and read your document directly in your browser. Microsoft removed the standalone XPS Viewer from default Windows installations, making our web-based viewer an instant, install-free alternative.",
  },
  {
    question: "Can I export or convert XPS files to PDF?",
    answer:
      "Yes. Click 'Export to PDF' in the top bar or toolbar. FileViewerHub renders and converts all document pages directly to a standard multi-page PDF document locally in your browser without uploading your files.",
  },
  {
    question: "Can I search text inside an XPS document?",
    answer:
      "Yes. FileViewerHub indexes supported XPS Glyphs elements to enable full text search across every page in the document. You can navigate directly between search matches with contextual text snippets.",
  },
  {
    question: "Can I extract images from an XPS file?",
    answer:
      "Yes. XPS packages often bundle embedded raster images (JPEG, PNG, TIFF, BMP). FileViewerHub lists all embedded image resources, letting you inspect dimensions, see which pages reference them, and download individual image files.",
  },
  {
    question: "Can FileViewerHub open multi-page XPS files?",
    answer:
      "Yes. FileViewerHub supports multi-page documents with interactive page thumbnails, single-page reading, continuous scroll, zoom controls, fit-to-width, fit-to-page, and keyboard navigation.",
  },
  {
    question: "Are PDF exports generated on an external server?",
    answer:
      "No. All page rendering and PDF generation are performed strictly inside your browser memory using Web Workers and JavaScript. Your files, text, and exported PDFs never leave your device.",
  },
  {
    question: "Are XPS files uploaded to any server?",
    answer:
      "No. All parsing, SVG rendering, text search, and PDF exports happen entirely client-side in your browser. Your files, confidential text, and embedded images never travel over the network.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-xps", label: "What is XPS" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "without-viewer", label: "Without XPS Viewer" },
  { id: "export-pdf", label: "Export to PDF" },
  { id: "xps-vs-oxps", label: "XPS vs OXPS" },
  { id: "text-images", label: "Text & images" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "view-sample", label: "Sample file" },
  { id: "faq", label: "FAQ" },
];

const xpsFacts = [
  { dt: "Extensions", dd: ".xps, .oxps" },
  { dt: "Full name", dd: "XML Paper Specification / OpenXPS" },
  { dt: "Category", dd: "Fixed-layout Document" },
  { dt: "Standard", dd: "ECMA-388 (OpenXPS)" },
  { dt: "Package structure", dd: "Open Packaging Conventions (ZIP)" },
  { dt: "Typical content", dd: "Paginated text, vector shapes, images, fonts" },
  { dt: "Searchable text", dd: "Supported via XPS Glyphs indexing" },
  { dt: "Export format", dd: "Multi-page PDF (.pdf), TXT, and extracted images" },
];

const whatYouCanViewItems = [
  "Fixed-layout page previews with exact typography and vector paths",
  "Indexed document text and full-text search across all pages",
  "Embedded raster images (JPEG, PNG, TIFF, WebP)",
  "Core document metadata (title, creator, description, subject)",
  "Package resource manifests (fonts, print tickets, dictionaries)",
  "Digital signature presence and relationship structure",
  "Page dimensions, orientations, and thumbnail views",
  "Instant 1-click export to standard multi-page PDF documents",
];

const programs = [
  "Microsoft XPS Viewer (legacy Windows)",
  "Evince Document Viewer (Linux / GNOME)",
  "Okular (Linux / Windows)",
  "MuPDF",
  "NiXPS",
  "FileViewerHub (online, no install)",
];

export default function XpsViewerPage() {
  return (
    <XpsViewerClient
      viewerName="XPS & OXPS Viewer"
      fileExtension=".xps,.oxps"
      fileFormatName="XPS or OXPS Document"
      heroTitle="Free Online XPS & OXPS Viewer"
      description="Open, view, and export XPS and OXPS documents to PDF privately in your browser. Browse pages, search text, inspect resources, and extract images with no server uploads required."
      trustBadges={["No signup", "Local processing", "Files stay local", "Export to PDF"]}
      dropZoneAcceptText="Drop your XPS or OXPS file here"
      dropZoneSubText="or choose a fixed-layout document from your device"
      dropZoneIcon="upload_file"
      formatsTags={[".XPS", ".OXPS", "XPS Document", "OpenXPS"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .xps or .oxps file above to view pages, search text, and export to PDF privately in your browser."
      ctaButtonText="Open XPS or OXPS File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample XPS",
        url: "/samples/xps/sample-document.xps",
        filename: "sample-document.xps",
        mimeType: "application/vnd.ms-xpsdocument",
      }}
    >
      {/* ─── What is an XPS file? ────────────────────────────────────────── */}
      <section
        id="what-is-xps"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is an XPS file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  An XPS (XML Paper Specification) file is a fixed-layout electronic document format designed to preserve document layout, formatting, vector artwork, fonts, and appearance across different devices and printers.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                XPS documents use a ZIP-based Open Packaging Conventions (OPC) structure. Inside the package, FixedPage XML files define the exact visual layout of each page, including scalable vector paths, Glyphs text elements, embedded font subsets, and image references.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                OpenXPS (OXPS) is the international standardized revision (ECMA-388) of Microsoft&apos;s legacy XPS format. FileViewerHub supports both .xps and .oxps formats natively, parsing packages locally in your browser so you can view pages, search text, extract images, and export to PDF without installing desktop software.
              </p>
            </div>
            <QuickFacts title="XPS & OXPS – QUICK FACTS" facts={xpsFacts} />
          </div>
        </div>
      </section>

      {/* ─── Feature Highlights Section ─────────────────────────────────── */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side XPS &amp; OXPS Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your XPS and OXPS document packages inside your browser for instant viewing, full text search, image extraction, and multi-page PDF export without compromising your privacy.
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
                Vector &amp; Page Rendering
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Render FixedPage markups, vector paths, glyphs, and embedded images directly into sharp, scalable SVG in your browser. Read single pages or scroll continuously with smooth zoom and page navigation.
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
                Full-Document Text Search
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Index and search text across every page in your document. Jump directly to matching occurrences with highlighted contextual snippets, or copy extracted text effortlessly.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdPictureAsPdf className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Export to Multi-Page PDF
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Convert and save your XPS and OXPS documents into standard PDF files with 1-click. High-resolution page rendering preserves document layout and vector sharpness locally in your browser.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── What You Can View ───────────────────────────────────────────── */}
      <section
        id="what-you-can-view"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can view inside an XPS file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Visual page layouts and searchable text rely on supported XPS Glyphs and vector Path structures. Image-only pages without text data will render visually but require OCR for text search.
          </p>
        </div>
      </section>

      {/* ─── Open XPS without Microsoft Viewer ──────────────────────────── */}
      <section
        id="without-viewer"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open XPS files without Microsoft XPS Viewer
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Starting with Windows 10 (version 1803) and Windows 11, Microsoft turned off the default installation of the desktop XPS Viewer app. Users opening .xps files on modern PCs frequently encounter missing app errors.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub provides an instant, browser-based solution. You do not need to enable optional Windows features, install third-party software, or convert files on remote servers. Drag and drop your file to start reading and converting immediately on Windows, macOS, Linux, Chromebooks, and mobile browsers.
          </p>
        </div>
      </section>

      {/* ─── Export to PDF Section ─────────────────────────────────────── */}
      <section
        id="export-pdf"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Export XPS and OXPS Documents to PDF
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed max-w-2xl">
            Because modern operating systems and mobile devices have universal support for PDF, FileViewerHub includes a built-in client-side PDF exporter. Convert any XPS or OXPS document to PDF with a single click.
          </p>
          <SecurityNote
            title="Privacy"
            text="PDF conversion runs entirely inside your browser sandbox. Your original files and the exported PDF documents are never uploaded to any remote server."
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="bg-surface-container-low rounded-xl p-5 space-y-2 border border-outline-variant/20">
              <h3 className="font-semibold text-on-surface text-base">Multi-Page PDF Generation</h3>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                All pages in your document sequence are converted in order, preserving individual page dimensions, orientations, and layout geometry.
              </p>
            </div>
            <div className="bg-surface-container-low rounded-xl p-5 space-y-2 border border-outline-variant/20">
              <h3 className="font-semibold text-on-surface text-base">High-Resolution Quality</h3>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                Vector paths and typographic glyphs are rasterized at high resolution, ensuring clear, sharp prints and crisp reading on high-DPI displays.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── XPS vs OXPS Section ────────────────────────────────────────── */}
      <section
        id="xps-vs-oxps"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            XPS vs OXPS: What&apos;s the Difference?
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-outline-variant/20 rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-surface-container-high text-on-surface">
                  <th className="text-left px-4 py-3 font-semibold">Property</th>
                  <th className="text-left px-4 py-3 font-semibold">XPS</th>
                  <th className="text-left px-4 py-3 font-semibold">OXPS</th>
                </tr>
              </thead>
              <tbody className="text-on-surface-variant">
                <tr className="border-t border-outline-variant/10">
                  <td className="px-4 py-3 font-medium text-on-surface">Extension</td>
                  <td className="px-4 py-3">.xps</td>
                  <td className="px-4 py-3">.oxps</td>
                </tr>
                <tr className="border-t border-outline-variant/10 bg-surface-container-lowest/50">
                  <td className="px-4 py-3 font-medium text-on-surface">Format standard</td>
                  <td className="px-4 py-3">Microsoft XPS</td>
                  <td className="px-4 py-3">OpenXPS (ECMA-388)</td>
                </tr>
                <tr className="border-t border-outline-variant/10">
                  <td className="px-4 py-3 font-medium text-on-surface">Document layout</td>
                  <td className="px-4 py-3">Fixed-layout</td>
                  <td className="px-4 py-3">Fixed-layout</td>
                </tr>
                <tr className="border-t border-outline-variant/10 bg-surface-container-lowest/50">
                  <td className="px-4 py-3 font-medium text-on-surface">Package structure</td>
                  <td className="px-4 py-3">ZIP / OPC</td>
                  <td className="px-4 py-3">ZIP / OPC</td>
                </tr>
                <tr className="border-t border-outline-variant/10">
                  <td className="px-4 py-3 font-medium text-on-surface">Viewer support</td>
                  <td className="px-4 py-3">Yes</td>
                  <td className="px-4 py-3">Yes</td>
                </tr>
                <tr className="border-t border-outline-variant/10 bg-surface-container-lowest/50">
                  <td className="px-4 py-3 font-medium text-on-surface">Export to PDF</td>
                  <td className="px-4 py-3">Supported (Client-side)</td>
                  <td className="px-4 py-3">Supported (Client-side)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-on-surface-variant text-sm leading-relaxed">
            OXPS is the ECMA-388 standardized evolution of Microsoft&apos;s XML Paper Specification. While both formats share identical fixed-layout goals and ZIP-based packaging, they use different XML namespace URIs. FileViewerHub automatically identifies and parses both formats accurately.
          </p>
        </div>
      </section>

      {/* ─── Text & Images Section ──────────────────────────────────────── */}
      <section
        id="text-images"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Text Search &amp; Image Extraction in XPS Files
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed max-w-2xl">
            When text is stored in supported XPS Glyphs structures, FileViewerHub indexes it for search and text export without requiring Microsoft XPS Viewer. Image-only pages that do not contain text data will render visually but require OCR for search.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="bg-surface-container-low rounded-xl p-5 space-y-2 border border-outline-variant/20">
              <h3 className="font-semibold text-on-surface text-base">Searchable Text</h3>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                Glyphs elements contain Unicode strings with position coordinates and font sizes. FileViewerHub extracts and indexes this text so you can search keywords across all document pages.
              </p>
            </div>
            <div className="bg-surface-container-low rounded-xl p-5 space-y-2 border border-outline-variant/20">
              <h3 className="font-semibold text-on-surface text-base">Image Extraction</h3>
              <p className="text-on-surface-variant text-sm leading-relaxed">
                Embedded raster images (JPEG, PNG, TIFF, WebP) can be previewed and downloaded directly from the viewer dashboard. Vector paths render natively inside page SVGs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Programs Section ──────────────────────────────────────────── */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open XPS files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            XPS and OXPS documents can be viewed using several dedicated desktop applications:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            While native desktop software can require special installations or codecs on non-Windows platforms, FileViewerHub provides a fast, secure, browser-based solution on any operating system.
          </p>
        </div>
      </section>

      {/* ─── Privacy Section ──────────────────────────────────────────── */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open XPS files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Business and personal documents often contain proprietary diagrams, financial statements, contracts, or confidential text. Unlike cloud conversion tools that require you to upload your files to external servers, FileViewerHub processes everything client-side.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Your document data never leaves your device, ensuring complete privacy and absolute confidentiality for your documents.
          </p>
          <SecurityNote
            title="Privacy"
            text="Document contents, page text, embedded images, and reading progress never leave your browser sandbox. Only anonymized telemetry (such as viewer type and file size bucket) may be collected."
          />
        </div>
      </section>
    </XpsViewerClient>
  );
}
