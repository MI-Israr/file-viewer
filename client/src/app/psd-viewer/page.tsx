import PhotoshopViewerClient from "@/components/photoshop/PhotoshopViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdImage } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free PSD Viewer - Open Photoshop Files Online | FileViewerHub",
  },
  description:
    "Open PSD files privately in your browser, inspect the layer tree, preview the composite image, and review document metadata. View Photoshop documents without installing software.",
  alternates: {
    canonical: "https://fileviewerhub.com/psd-viewer",
  },
  openGraph: {
    title: "Free PSD Viewer - Open Photoshop Files Online | FileViewerHub",
    description:
      "Open PSD files privately in your browser, inspect the layer tree, preview the composite image, and review document metadata. View Photoshop documents without installing software.",
    url: "https://fileviewerhub.com/psd-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online PSD viewer displaying a Photoshop document's layers in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free PSD Viewer – Open Photoshop Files Online | FileViewerHub",
    description:
      "Open PSD files privately in your browser, inspect the layer tree, preview the composite image, and review document metadata. View Photoshop documents without installing software.",
    images: [
      "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
    ],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Select or drop your PSD",
    body: "Drag and drop your Adobe .psd document into the upload zone. The file signature is validated locally before any processing begins.",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "Processed locally",
    body: "Your PSD is parsed entirely inside your browser. The document structure, layer tree and metadata are extracted without any upload.",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Inspect layers and metadata",
    body: "Browse the hierarchical layer tree, check blend modes, opacity and bounds, and review document metadata such as resolution and creator information.",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    num: 4,
    title: "Preview and export",
    body: "View the document's composite (merged) preview, decode individual layers on demand, and export a PNG copy of the composite — no uploads, no accounts.",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a PSD file?",
    answer:
      "PSD (Photoshop Document) is Adobe Photoshop's native file format. A PSD stores an image together with its full editing state: a hierarchical layer tree, layer masks, blend modes, text data, smart objects and document metadata. Because the format is proprietary and complex, most operating systems and image viewers cannot open PSD files without additional software.",
  },
  {
    question: "How do I open a PSD file online?",
    answer:
      "Drag and drop your .psd file into the viewer at the top of this page. The file is validated, parsed and displayed entirely inside your browser. You can inspect the layer tree, review metadata and preview the composite image without uploading the file anywhere.",
  },
  {
    question: "Can this viewer show PSD layers?",
    answer:
      "Yes. The viewer parses the document's layer structure and displays it as a hierarchical tree, including groups, layer names, visibility, opacity, blend modes and pixel bounds. Selecting a pixel layer decodes that layer's pixels on demand so the viewer does not exhaust browser memory on large documents.",
  },
  {
    question: "What is the composite preview?",
    answer:
      "Photoshop saves a flattened, merged copy of the finished image inside every PSD alongside the layer data. The viewer decodes this composite preview first, so you see the final design quickly. For very large documents the preview is bounded to a safe resolution to protect browser memory.",
  },
  {
    question: "Can I edit or export PSD layers?",
    answer:
      "The viewer is an inspection tool, not an editor — it does not modify your file. You can export a PNG copy of the composite preview. Layer-level editing requires Photoshop or a compatible editor such as GIMP or Photopea.",
  },
  {
    question: "What metadata does the PSD viewer show?",
    answer:
      "The viewer displays document dimensions, channel count, bit depth, color mode, layer count, resolution, and creator/writer information when the file records it. Metadata is treated as untrusted input and is displayed locally — it is never sent to analytics or remote services.",
  },
  {
    question: "Is my privacy protected when opening PSD files online?",
    answer:
      "Yes. Supported PSD files are processed locally in your browser for viewing and inspection. File contents are not uploaded to FileViewerHub servers. Normal website requests for assets, analytics, and diagnostics still occur, but your document data, layers and metadata stay on your device.",
  },
  {
    question: "Are there PSD files this viewer cannot open?",
    answer:
      "Some PSD variants may not be fully supported — for example documents using color modes the parser cannot convert, or files saved with unsupported compressions. When a file cannot be parsed, the viewer shows a clear message instead of a technical error. Very large documents are protected by a size limit and bounded previews.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-psd", label: "What is PSD" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const psdFacts = [
  { dt: "Extension", dd: ".psd" },
  { dt: "Full name", dd: "Photoshop Document" },
  { dt: "Category", dd: "Raster Image / Design Document" },
  { dt: "Developer", dd: "Adobe" },
  { dt: "Structure", dd: "Layered raster document container" },
  {
    dt: "Typical data",
    dd: "Layer tree + masks + text data + composite image + metadata",
  },
  { dt: "Related", dd: "PSB, TIFF, PNG" },
];

const whatYouCanViewItems = [
  "The document's composite (merged) preview image",
  "A hierarchical layer tree with groups and folders",
  "Layer names, visibility, opacity and blend modes",
  "Layer pixel bounds and dimensions",
  "Text layer and smart object markers where recorded",
  "Document dimensions, channels, bit depth and color mode",
  "Resolution and creator metadata where recorded",
];

const programs = [
  "Adobe Photoshop",
  "Adobe Photoshop Elements",
  "GIMP (with PSD import)",
  "Photopea (browser-based)",
  "Affinity Photo",
  "FileViewerHub (online, no install)",
];

export default function PsdViewerPage() {
  return (
    <PhotoshopViewerClient
      viewerName="PSD Viewer"
      fileExtension=".psd"
      fileFormatName="PSD Image"
      heroTitle="Free Online PSD Viewer"
      description="Open PSD files privately in your browser, inspect the layer tree, preview the composite image, and review document metadata. View Photoshop documents without installing software."
      trustBadges={[
        "No signup",
        "Local processing",
        "Files stay local",
        "Layer inspection built in",
      ]}
      dropZoneAcceptText="Drop your Photoshop PSD file here"
      dropZoneSubText="or choose a .psd document from your device"
      dropZoneIcon="upload_file"
      formatsTags={[".PSD", "Photoshop Document", "Layers"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .psd file above to inspect its layers, preview the composite image, and review document metadata privately in your browser."
      ctaButtonText="Open PSD File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample Photoshop Document",
        url: "/samples/psd/sample-photoshop-document.psd",
        filename: "sample-photoshop-document.psd",
      }}
    >
      {/* What is a PSD file? */}
      <section
        id="what-is-psd"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a PSD file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A PSD file is Adobe Photoshop&rsquo;s native document format,
                  storing an image together with its complete editing state —
                  layers, masks, text, smart objects and metadata.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Unlike flattened formats such as JPEG or PNG, a PSD keeps every
                layer separate so designers can reopen the file and continue
                editing. Each layer carries its own name, visibility, opacity,
                blend mode and pixel bounds, and layers can be organized into
                groups and folders.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Alongside the layer data, Photoshop always saves a flattened
                composite of the finished image inside the file. That composite
                is what most quick-look tools display, and it is also the
                fastest way to see what a PSD contains without opening
                Photoshop.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because the format is proprietary and structurally complex,
                operating systems and everyday image viewers usually cannot open
                PSD files directly. This viewer parses the format locally in
                your browser — the layer tree, the metadata and the composite
                preview — without uploading the document anywhere.
              </p>
            </div>
            <QuickFacts title="PSD FILE – QUICK FACTS" facts={psdFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful client-side PSD tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub parses your Photoshop documents inside your browser
            for layer inspection, composite previews and private PNG export.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdLayers className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Layer tree inspection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Browse the full hierarchical layer structure — groups, folders,
                names, visibility, opacity, blend modes and pixel bounds —
                exactly as the document records them.
              </p>
            </div>

            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdImage className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Composite preview
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                See the flattened, merged image Photoshop embeds in every PSD.
                Previews are bounded to a safe resolution so very large
                documents do not exhaust browser memory.
              </p>
            </div>

            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdSearch className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                On-demand layer decoding
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Select a pixel layer and the viewer decodes just that
                layer&rsquo;s pixels, one at a time — never the whole document
                at once. Metadata is parsed locally and never uploaded.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What you can view */}
      <section
        id="what-you-can-view"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can view inside a PSD file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            The viewer is an inspection tool: it displays what the document
            records rather than re-rendering Photoshop effects. Layer styles
            such as shadows and glows appear as recorded in the composite
            preview, not as live effects.
          </p>
        </div>
      </section>

      {/* Programs */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open PSD files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Photoshop documents are supported by Adobe&rsquo;s own applications
            and several third-party editors:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            While desktop editors require installation and often a license,
            FileViewerHub offers a free, private, in-browser alternative for
            quick inspection, layer review and composite export.
          </p>
        </div>
      </section>

      {/* Is it safe */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open PSD files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Design files can contain client work, embedded fonts, linked assets
            and identifying metadata. Uploading them to a remote converter means
            trusting a third party with all of that.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Supported PSD files are processed locally in your browser for
            viewing and inspection. File contents are not uploaded to
            FileViewerHub servers, and metadata values are never sent to
            analytics or remote services.
          </p>
          <SecurityNote text="PSD documents can embed identifying metadata and unreleased creative work. Always use local, client-side tools to inspect private design files, and be careful about which files you open from sources you do not trust." />
        </div>
      </section>
    </PhotoshopViewerClient>
  );
}
