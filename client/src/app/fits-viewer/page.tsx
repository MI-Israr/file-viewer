import FitsViewerClient from "@/components/viewers/FitsViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import SecurityNote from "@/components/shared/SecurityNote";

export const metadata = {
  title: {
    absolute:
      "Free FITS File Viewer – Open Astronomy FITS Files Online | FileViewerHub",
  },
  description:
    "Open astronomy and scientific FITS (Flexible Image Transport System) files online. Inspect HDU headers, image data with stretch controls, histograms, binary tables, and WCS metadata privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/fits-viewer",
  },
  openGraph: {
    title:
      "Free FITS File Viewer – Open Astronomy FITS Files Online | FileViewerHub",
    description:
      "Open astronomy and scientific FITS (Flexible Image Transport System) files online. Inspect HDU headers, image data with stretch controls, histograms, binary tables, and WCS metadata privately in your browser.",
    url: "https://fileviewerhub.com/fits-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online FITS File Viewer displaying astronomy image data, HDU headers and histogram in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Free FITS File Viewer – Open Astronomy FITS Files Online | FileViewerHub",
    description:
      "Open astronomy and scientific FITS (Flexible Image Transport System) files online. Inspect HDU headers, image data with stretch controls, histograms, binary tables, and WCS metadata privately in your browser.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your FITS file",
    body: "Drag and drop a .fits, .fts, or .fit (astronomy) file into the upload area or choose one from your device.",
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
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "Navigate HDUs and headers",
    body: "Browse all Header Data Units (HDUs), inspect 80-character header cards, and view metadata like object name, telescope, instrument, and observation date.",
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
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "View images and tables",
    body: "Render image HDUs with linear, log, sqrt, or asinh stretch. Inspect binary tables, histograms, cube slices, and WCS metadata — all locally in your browser.",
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
        <path d="M3 3v18h18" />
        <path d="M7 14l4-4 4 4 5-5" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a FITS file?",
    answer:
      "FITS stands for Flexible Image Transport System. It is the standard data format used in astronomy and scientific imaging for storing image data, multi-dimensional arrays, binary tables, and metadata headers. FITS files are produced by telescopes, observatories, space missions, and scientific instruments worldwide.",
  },
  {
    question: "Is a FITS file the same as a FIT file?",
    answer:
      "No. FITS (Flexible Image Transport System) is an astronomy data format. FIT (Flexible and Interoperable Data Transfer) is a Garmin fitness activity format. They are completely unrelated despite the similar names. FileViewerHub automatically detects the difference when you upload a .fit file and routes it to the correct viewer.",
  },
  {
    question: "How can I open a FITS file online?",
    answer:
      'Drop your .fits, .fts, or astronomy .fit file into the FileViewerHub upload area or click "Open FITS File". The viewer parses the file locally in your browser and displays HDU headers, image previews, histograms, tables, and WCS metadata. You can also try a sample FITS file without uploading anything.',
  },
  {
    question: "Does FileViewerHub upload my FITS file?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your FITS file contents, image data, coordinates, metadata, and table values are never sent to a server, never stored in analytics, and are cleared from memory when you reset the viewer or leave the page.",
  },
  {
    question: "What image stretch modes are supported?",
    answer:
      "The viewer supports Linear, Log, Square Root, and Asinh (inverse hyperbolic sine) stretch modes. You can also apply percentile clipping (Min-Max, 1%-99%, 0.5%-99.5%, 5%-95%) or set custom min/max values. Stretching affects only the display — the original scientific pixel values are never modified.",
  },
  {
    question: "What BITPIX values are supported?",
    answer:
      "The viewer supports the common FITS BITPIX values: 8-bit (unsigned byte), 16-bit (signed integer), 32-bit (signed integer), 64-bit (signed integer), -32 (single-precision float), and -64 (double-precision float). BSCALE and BZERO physical value scaling is applied automatically.",
  },
  {
    question: "Can I view multi-HDU FITS files?",
    answer:
      "Yes. The HDU navigator lists all Header Data Units in the file, showing the HDU number, type (Primary, Image, BinTable, AsciiTable), EXTNAME, and dimensions. Selecting an HDU updates the main viewer to show its header, image, or table data.",
  },
  {
    question: "Does the viewer support FITS binary tables?",
    answer:
      "Yes. BINTABLE extensions are decoded with column names, types (TFORM), units (TUNIT), and row values. Tables are paginated to keep the viewer responsive with large datasets. Vector columns are displayed in a bounded format to avoid rendering enormous arrays.",
  },
  {
    question: "Can I view FITS data cubes?",
    answer:
      "Yes. For FITS files with NAXIS greater than 2 (data cubes), the viewer provides a slice control to select a 2D plane along the additional axis. Only the selected plane is decoded and rendered, keeping memory usage bounded.",
  },
  {
    question: "Does the viewer show WCS metadata?",
    answer:
      "Yes. When WCS (World Coordinate System) keywords are present (CTYPE, CRPIX, CRVAL, CDELT, CUNIT, CD matrix, PC matrix), the viewer displays them in a dedicated WCS tab. Full celestial coordinate transformation (pixel to RA/Dec) is not performed in this version.",
  },
  {
    question: "Can I open large FITS files on mobile?",
    answer:
      "The viewer uses a Web Worker, downsampled previews, and lazy HDU decoding to handle large files, but browser memory limits apply on all devices. FITS images can expand into very large numeric arrays. The maximum file size is 100 MB, and very large images are downsampled for display.",
  },
  {
    question: "Are compressed FITS files supported?",
    answer:
      "The viewer focuses on standard uncompressed FITS files. Tile-compressed FITS extensions and .fits.gz files may not be fully supported. If a compressed HDU is encountered, the viewer shows a clear message rather than crashing.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-fits", label: "What is FITS" },
  { id: "features", label: "Features" },
  { id: "what-you-can-inspect", label: "What you can inspect" },
  { id: "view-sample", label: "Sample file" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const fitsFacts = [
  { dt: "Extension", dd: ".fits, .fts, .fit" },
  { dt: "Full name", dd: "Flexible Image Transport System" },
  { dt: "Standard", dd: "IAU FITS Standard (v3.0 / v4.0)" },
  { dt: "Category", dd: "Astronomy & Scientific Imaging" },
  {
    dt: "Structure",
    dd: "80-char header cards, 2880-byte blocks, HDUs",
  },
  {
    dt: "Common data",
    dd: "Images, cubes, binary tables, ASCII tables, metadata",
  },
  {
    dt: "Common uses",
    dd: "Telescope images, spectra, scientific data exchange",
  },
  {
    dt: "Produced by",
    dd: "Observatories, space missions, scientific instruments",
  },
  {
    dt: "Processing",
    dd: "Read-only local inspection in FileViewerHub",
  },
];

const whatYouCanInspectItems = [
  "Primary HDU header",
  "Extension HDU headers",
  "80-character header cards",
  "SIMPLE, BITPIX, NAXIS values",
  "BSCALE and BZERO scaling",
  "BLANK pixel handling",
  "Image dimensions (NAXIS1, NAXIS2)",
  "Multi-dimensional cubes (NAXIS > 2)",
  "Cube slice selection",
  "Linear / Log / Sqrt / Asinh stretch",
  "Percentile clipping (1%-99%)",
  "Pixel value at cursor position",
  "Image histogram (128 bins)",
  "Binary table columns (BINTABLE)",
  "ASCII table columns (TABLE)",
  "Table row values (paginated)",
  "TTYPEn, TFORMn, TUNITn metadata",
  "EXTNAME and EXTVER",
  "Object name and telescope",
  "Instrument and observer",
  "Observation date and exposure time",
  "Filter information",
  "WCS metadata (CTYPE, CRPIX, CRVAL)",
  "CHECKSUM and DATASUM",
];

export default function FitsViewerPage() {
  return (
    <FitsViewerClient
      viewerName="FITS Viewer"
      fileExtension=".fits"
      fileFormatName="FITS File"
      heroTitle="Free Online FITS File Viewer"
      description="Open and inspect astronomy and scientific FITS (Flexible Image Transport System) files privately in your browser. View HDU headers, image data with stretch controls, histograms, binary tables, and WCS metadata without uploading the file."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "FITS files stay on your device",
        "Scientific data preserved",
      ]}
      dropZoneAcceptText="Drop your FITS file here"
      dropZoneSubText="Choose a .fits, .fts, or astronomy .fit file to inspect HDU headers, images, tables, and WCS metadata locally in your browser."
      dropZoneIcon="upload_file"
      formatsTags={[".FITS", ".FTS", "Astronomy", "Scientific"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .fits file above to inspect HDU headers, image data, histograms, and tables privately in your browser."
      ctaButtonText="Open FITS File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample FITS",
        url: "/samples/fits/sample-image.fits",
        filename: "sample-image.fits",
        mimeType: "application/fits",
      }}
    >
      {/* What is a FITS file? */}
      <section
        id="what-is-fits"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a FITS file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  FITS stands for Flexible Image Transport System. It is the
                  standard data format used in astronomy and scientific imaging
                  for storing image data, multi-dimensional arrays, binary
                  tables, and structured metadata.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A FITS file is organized into Header Data Units (HDUs). Each HDU
                contains an 80-character card-based header followed by optional
                data. The primary HDU typically contains an image, while
                extension HDUs can contain additional images, binary tables
                (BINTABLE), or ASCII tables. Headers carry scientific metadata
                such as object name, telescope, instrument, observation date,
                exposure time, and World Coordinate System (WCS) information.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FITS supports multiple BITPIX values (8, 16, 32, 64, -32, -64)
                for different numeric precisions, BSCALE/BZERO for physical
                value scaling, and BLANK for missing data. Multi-dimensional
                data cubes (NAXIS &gt; 2) are common in spectroscopy and radio
                astronomy.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A FITS file is not the same as a FIT file. FIT (Flexible and
                Interoperable Data Transfer) is a Garmin fitness activity
                format. Despite the similar names and the shared .fit extension,
                the two formats are completely unrelated. FileViewerHub
                automatically detects the difference and routes your file to the
                correct viewer.
              </p>
            </div>
            <QuickFacts title="FITS QUICK FACTS" facts={fitsFacts} />
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful client-side FITS inspection
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your FITS files inside your browser for
            private, instant inspection. No uploads, no servers, no telemetry of
            your scientific data.
          </p>
          <FeaturesList
            items={[
              "Multi-HDU navigation with type, EXTNAME, and dimensions",
              "Full header card viewer with keyword search and filtering",
              "Image rendering with Linear, Log, Sqrt, and Asinh stretch",
              "Percentile clipping (1%-99%, 0.5%-99.5%, 5%-95%)",
              "Live histogram with 128 bins for intensity distribution",
              "BSCALE/BZERO physical value scaling and BLANK handling",
              "Binary table (BINTABLE) and ASCII table inspection",
              "Data cube slicing for NAXIS > 2 multi-dimensional arrays",
              "WCS metadata display (CTYPE, CRPIX, CRVAL, CDELT, CD/PC matrix)",
              "Cursor pixel coordinate and value readout",
              "Downsampled previews for large images (memory-safe)",
              "All processing local — files never leave your browser",
            ]}
          />
        </div>
      </section>

      {/* What you can inspect */}
      <section
        id="what-you-can-inspect"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can inspect
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {whatYouCanInspectItems.map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-lg border border-outline-variant/30 bg-surface-container-low px-3 py-2.5 text-sm text-on-surface"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-primary flex-shrink-0"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Is it safe */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open FITS files here?
          </h2>
          <SecurityNote text="Supported files are processed locally in the browser, helping users inspect their files without uploading the contents to FileViewerHub servers. Your FITS image data, headers, coordinates, and table contents never leave your device." />
        </div>
      </section>
    </FitsViewerClient>
  );
}
