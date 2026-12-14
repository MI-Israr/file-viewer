import PhotoshopViewerClient from "@/components/photoshop/PhotoshopViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdImage, MdMemory } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free PSB Viewer - Open Photoshop Large Document Files Online | FileViewerHub",
  },
  description:
    "Open PSB files privately in your browser. Inspect layers, preview the composite image of Photoshop Large Document files, and review metadata without uploading the file.",
  alternates: {
    canonical: "https://fileviewerhub.com/psb-viewer",
  },
  openGraph: {
    title:
      "Free PSB Viewer - Open Photoshop Large Document Files Online | FileViewerHub",
    description:
      "Open PSB files privately in your browser. Inspect layers, preview the composite image of Photoshop Large Document files, and review metadata without uploading the file.",
    url: "https://fileviewerhub.com/psb-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online PSB viewer displaying a Photoshop Large Document's layers in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Free PSB Viewer – Open Photoshop Large Document Files Online | FileViewerHub",
    description:
      "Open PSB files privately in your browser. Inspect layers, preview the composite image of Photoshop Large Document files, and review metadata without uploading the file.",
    images: [
      "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
    ],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Select or drop your PSB",
    body: "Drag and drop your Adobe .psb Large Document file into the upload zone. The 8BPS signature and PSB version marker are validated locally before parsing.",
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
    body: "Your PSB is parsed entirely inside your browser. The Large Document structure — including its wider length fields — is read without any upload.",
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
    title: "Inspect the large document",
    body: "Browse the layer tree, check document dimensions and metadata, and see how the file's large canvas is structured — all with bounded, memory-safe previews.",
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
    body: "View the composite preview at a safe resolution, decode individual layers on demand, and export a PNG copy of the composite — no uploads, no accounts.",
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
    question: "What is a PSB file?",
    answer:
      "PSB is Photoshop's Large Document Format — the format Adobe created for documents that exceed PSD's hard limits of 30,000 pixels per side or 2GB in file size. A PSB holds the same layers, masks, smart objects and metadata as a PSD, but its internal structure uses wider length fields so it can describe canvases up to 300,000 pixels per side and vastly larger file sizes.",
  },
  {
    question: "How is a PSB different from a PSD?",
    answer:
      "Structurally they are nearly identical — the same 8BPS file signature, the same layer records — but the PSB header carries version marker 2 instead of 1, and PSB sections use 8-byte length fields instead of 4-byte ones to accommodate the larger sizes. Feature-wise the two formats support the same Photoshop capabilities; only the size envelope differs.",
  },
  {
    question: "How do I open a PSB file online?",
    answer:
      "Drag and drop your .psb file into the viewer at the top of this page. The viewer checks the 8BPS signature and the PSB version marker, then parses the document entirely inside your browser. You can inspect the layer tree, review metadata and preview the composite image without uploading the file anywhere.",
  },
  {
    question: "Why do PSB files need special handling?",
    answer:
      "A PSB can describe canvases of up to 300,000 pixels per side. Decompressing such a canvas at full resolution could require terabytes of memory, which no browser tab can provide. This viewer therefore parses the document structure first, decodes only a bounded composite preview, and decodes individual layers lazily on demand — so even very large documents open safely.",
  },
  {
    question: "Can this viewer show PSB layers?",
    answer:
      "Yes. The viewer parses the Large Document's layer structure and displays it as a hierarchical tree, including groups, layer names, visibility, opacity, blend modes and pixel bounds. Selecting a pixel layer decodes that layer's pixels on demand, bounded to a safe resolution.",
  },
  {
    question: "What is the composite preview in a PSB?",
    answer:
      "Photoshop saves a flattened, merged copy of the finished image inside every PSB alongside the layer data. The viewer decodes this composite first so you can see the final design quickly. Because PSB documents are often enormous, the preview is bounded to a safe resolution rather than rendered at full canvas size.",
  },
  {
    question: "Is my privacy protected when opening PSB files online?",
    answer:
      "Yes. Supported PSB files are processed locally in your browser for viewing and inspection. File contents are not uploaded to FileViewerHub servers. Normal website requests for assets, analytics, and diagnostics still occur, but your document data, layers and metadata stay on your device.",
  },
  {
    question: "Are there PSB files this viewer cannot open?",
    answer:
      "Some PSB variants may not be fully supported — for example documents using color modes the parser cannot convert, or files saved with unsupported compressions. Extremely large files are also limited by a maximum file size to protect browser memory. When a file cannot be parsed, the viewer shows a clear message instead of a technical error.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-psb", label: "What is PSB" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const psbFacts = [
  { dt: "Extension", dd: ".psb" },
  { dt: "Full name", dd: "Photoshop Large Document Format" },
  { dt: "Category", dd: "Large-Format Raster Design Document" },
  { dt: "Developer", dd: "Adobe" },
  {
    dt: "Structure",
    dd: "Layered large-document container (8-byte length fields)",
  },
  {
    dt: "Typical data",
    dd: "Layer tree + masks + composite image + metadata at very large canvas sizes",
  },
  { dt: "Related", dd: "PSD, TIFF" },
];

const whatYouCanViewItems = [
  "The document's composite (merged) preview at a safe, bounded resolution",
  "A hierarchical layer tree with groups and folders",
  "Layer names, visibility, opacity and blend modes",
  "Layer pixel bounds and dimensions",
  "Text layer and smart object markers where recorded",
  "Document dimensions, channels, bit depth and color mode",
  "Resolution and creator metadata where recorded",
];

const programs = [
  "Adobe Photoshop",
  "GIMP (recent versions)",
  "Photopea (browser-based)",
  "Affinity Photo (limited)",
  "FileViewerHub (online, no install)",
];

export default function PsbViewerPage() {
  return (
    <PhotoshopViewerClient
      viewerName="PSB Viewer"
      fileExtension=".psb"
      fileFormatName="PSB Image"
      heroTitle="Free Online PSB Viewer"
      description="Open PSB files privately in your browser. Inspect layers, preview the composite image of Photoshop Large Document files, and review metadata without uploading the file."
      trustBadges={[
        "No signup",
        "Local processing",
        "Files stay local",
        "Large-document safeguards",
      ]}
      dropZoneAcceptText="Drop your Photoshop PSB file here"
      dropZoneSubText="or choose a .psb Large Document from your device"
      dropZoneIcon="upload_file"
      formatsTags={[".PSB", "Large Document Format", "Photoshop"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .psb file above to inspect its layers, preview the composite image, and review document metadata privately in your browser."
      ctaButtonText="Open PSB File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample Photoshop Large Document",
        url: "/samples/psb/sample-photoshop-large-document.psb",
        filename: "sample-photoshop-large-document.psb",
      }}
    >
      {/* What is a PSB file? */}
      <section
        id="what-is-psb"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a PSB file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A PSB file is a Photoshop Large Document — the same layered
                  structure as a PSD, but built for documents that exceed
                  PSD&rsquo;s limits of 30,000 pixels per side or 2GB in size.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Adobe introduced the Large Document Format because professional
                work regularly outgrows PSD: billboard designs at print
                resolution, stitched panoramas, and matte paintings with
                hundreds of layers all blow past the 30,000-pixel or 2GB
                ceiling. When a document is too large for PSD, Photoshop
                automatically offers PSB instead.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Under the hood, a PSB carries the same 8BPS file signature as a
                PSD but a version marker of 2 instead of 1, and its sections use
                8-byte length fields rather than 4-byte ones so they can
                describe far larger data. The features are identical — only the
                size envelope differs.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                That size envelope is also why PSB files are much less portable
                than PSDs: most software that opens PSD does not implement the
                wider PSB fields. This viewer parses the Large Document
                structure locally in your browser — with bounded previews and
                lazy layer decoding so enormous canvases open safely.
              </p>
            </div>
            <QuickFacts title="PSB FILE – QUICK FACTS" facts={psbFacts} />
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
            Built for very large Photoshop documents
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub parses Photoshop Large Documents inside your browser
            with memory safeguards designed for the format&rsquo;s enormous size
            envelope.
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
                Large Document layer tree
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Browse the full hierarchical layer structure of the PSB —
                groups, names, visibility, opacity, blend modes and pixel bounds
                — read directly from the Large Document records.
              </p>
            </div>

            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdMemory className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Memory-safe previews
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                A PSB canvas can reach 300,000 pixels per side. The viewer
                decodes the composite preview at a bounded resolution instead of
                full canvas size, protecting your browser from multi-gigabyte
                allocations.
              </p>
            </div>

            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdImage className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Lazy layer decoding
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Select a pixel layer and the viewer decodes just that
                layer&rsquo;s pixels, one at a time and bounded — never the
                whole document at once. Everything stays on your device.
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
            What you can view inside a PSB file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            The viewer is an inspection tool: it displays what the document
            records rather than re-rendering Photoshop effects. Previews are
            bounded to a safe resolution because full-canvas rendering of a
            Large Document can exceed any browser&rsquo;s memory.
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
            What programs open PSB files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Far fewer applications implement the Large Document Format than PSD.
            Photoshop itself and a handful of alternatives can open PSB files:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            While desktop editors require installation and often struggle with
            multi-gigabyte documents, FileViewerHub offers a free, private,
            in-browser alternative for quick inspection, layer review and
            bounded composite export.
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
            Is it safe to open PSB files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Large-format design files often represent unreleased campaigns,
            client work and embedded assets. Uploading a multi-gigabyte PSB to a
            remote converter is slow at best and a privacy risk at worst.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Supported PSB files are processed locally in your browser for
            viewing and inspection. File contents are not uploaded to
            FileViewerHub servers, and metadata values are never sent to
            analytics or remote services.
          </p>
          <SecurityNote text="PSB documents can embed identifying metadata and unreleased creative work. Always use local, client-side tools to inspect private design files, and be careful about which files you open from sources you do not trust." />
        </div>
      </section>
    </PhotoshopViewerClient>
  );
}
