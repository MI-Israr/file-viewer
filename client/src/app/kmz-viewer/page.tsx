import GeoViewerClient from "@/components/viewers/GeoViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdFolderZip, MdImage, MdDownload, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free KMZ Viewer – Open Compressed KML Maps Online | FileViewerHub",
  },
  description:
    "Open KMZ files online. View compressed KML maps, placemarks and embedded resources privately without installing Google Earth.",
  alternates: {
    canonical: "https://fileviewerhub.com/kmz-viewer",
  },
  openGraph: {
    title: "Free KMZ Viewer – Open Compressed KML Maps Online | FileViewerHub",
    description:
      "Open KMZ files online. View compressed KML maps, placemarks and embedded resources privately without installing Google Earth.",
    url: "https://fileviewerhub.com/kmz-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online KMZ Viewer displaying compressed KML maps and embedded resources in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free KMZ Viewer – Open Compressed KML Maps Online | FileViewerHub",
    description:
      "Open KMZ files online. View compressed KML maps, placemarks and embedded resources privately without installing Google Earth.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your KMZ file",
    body: "Drag and drop a .kmz file into the upload area or choose one from your device. You can also try a sample map package.",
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
    title: "Safe archive extraction",
    body: "The viewer extracts the KMZ archive locally in your browser, locates the main KML document and renders placemarks, paths and supported embedded resources.",
    icon: <MdFolderZip />,
  },
  {
    num: 3,
    title: "Inspect and export",
    body: "View the archive file list, inspect embedded icons and images, and export the extracted KML or map data to GeoJSON or CSV.",
    icon: <MdDownload />,
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a KMZ file?",
    answer:
      "A KMZ file is a compressed ZIP archive that contains one or more KML files and may also include embedded resources such as icons, images, overlays and models. KMZ is the compressed version of KML, used by Google Earth for sharing map data more efficiently. The main KML file is typically named doc.kml.",
  },
  {
    question: "Is KMZ the same as KML?",
    answer:
      "No. KML is a plain XML text file. KMZ is a ZIP-compressed archive that contains KML files plus embedded resources. KMZ files are smaller and self-contained, while KML files are human-readable text. FileViewerHub has separate viewers for KML and KMZ.",
  },
  {
    question: "How can I open a KMZ file without Google Earth?",
    answer:
      'Drop your .kmz file into the FileViewerHub upload area or click "Choose KMZ File". The viewer safely extracts the archive locally in your browser, locates the main KML document and displays the map features. No Google Earth installation is required.',
  },
  {
    question: "Does FileViewerHub upload or extract my KMZ on a server?",
    answer:
      "No. All archive extraction and KML parsing happens locally inside your browser. Your KMZ file is never sent to a server. Embedded resources are extracted into memory only and are not written to disk.",
  },
  {
    question: "Can the viewer display embedded icons and images?",
    answer:
      "Yes. The viewer safely extracts and displays supported embedded image resources (PNG, JPEG, GIF, WebP, BMP) by generating local Blob URLs. Images are validated by file signature before display. Embedded icons referenced by the KML are resolved to these local URLs.",
  },
  {
    question: "Why is an embedded file blocked?",
    answer:
      "The viewer blocks files that are unsafe or unsupported, including executable files, scripts, HTML, SVG without sanitization, nested archives, files with unsafe paths (path traversal), oversized resources and files with unrecognized signatures. A warning is shown for each blocked resource.",
  },
  {
    question: "Can I extract KML from KMZ?",
    answer:
      "Yes. The viewer extracts the main KML document from the KMZ archive and displays it in the Raw Data tab. You can also export the parsed map data to GeoJSON or CSV format.",
  },
  {
    question: "Can I convert KMZ to GeoJSON?",
    answer:
      "Yes. The viewer can export the parsed map features from the KMZ archive to GeoJSON and CSV. Note that format conversion may lose styles, folder hierarchy, custom properties or embedded resources. The original KMZ file is never modified.",
  },
  {
    question: "Does the viewer support 3D models?",
    answer:
      "No. Three-dimensional COLLADA model rendering is not supported in the first release. When a 3D model is detected in the archive, the viewer shows a clear unsupported-model message. The viewer focuses on 2D placemarks, paths and polygons.",
  },
  {
    question: "Are remote KML resources loaded?",
    answer:
      "No. NetworkLink elements and any remote URLs referenced by the KML are blocked by default. The viewer does not fetch, download or execute any remote content. Only archive-local resources are used.",
  },
  {
    question: "Can KMZ archives be unsafe?",
    answer:
      "KMZ files are ZIP archives and can potentially contain malicious content. The viewer implements protections against ZIP bombs, path traversal, excessive compression ratios, nested archives, executable files and oversized resources. All embedded files are validated before use.",
  },
  {
    question: "Why does the archive contain multiple KML files?",
    answer:
      "Some KMZ archives contain multiple KML files. The viewer prefers doc.kml as the main document. If doc.kml is not found, it looks for root-level KML files. If multiple KML files exist, the first is used and a warning is shown. You can inspect all archive entries in the Statistics tab.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-kmz", label: "What is KMZ" },
  { id: "features", label: "Features" },
  { id: "archive-contents", label: "Archive contents" },
  { id: "kmz-vs-kml", label: "KMZ vs KML" },
  { id: "extraction-safety", label: "Extraction safety" },
  { id: "view-sample", label: "Sample" },
  { id: "programs", label: "Programs" },
  { id: "safety", label: "Safety" },
  { id: "faq", label: "FAQ" },
];

const kmzFacts = [
  { dt: "Extension", dd: ".kmz" },
  { dt: "Full name", dd: "Keyhole Markup Language Zipped" },
  { dt: "Category", dd: "Maps & GPS" },
  {
    dt: "Structure",
    dd: "ZIP archive containing KML files and embedded resources",
  },
  { dt: "Common data", dd: "KML placemarks, icons, images, overlays" },
  { dt: "Common uses", dd: "Google Earth, map packages, geographic sharing" },
  {
    dt: "Privacy risk",
    dd: "May contain embedded images and sensitive location data",
  },
  { dt: "Related formats", dd: "KML, GPX, GeoJSON" },
  {
    dt: "Processing",
    dd: "Local archive extraction and inspection in FileViewerHub",
  },
];

const whatYouCanViewItems = [
  "Safe archive extraction",
  "Main KML selection",
  "KML map rendering",
  "Folder hierarchy",
  "Placemarks",
  "Lines",
  "Polygons",
  "Embedded icons",
  "Embedded images",
  "Resource inventory",
  "Archive file list",
  "Archive warnings",
  "Raw KML view",
  "Compressed size",
  "Uncompressed size",
  "KML file count",
  "Image count",
  "Unsupported resource count",
];

const programs = [
  "Google Earth (Windows, macOS, Linux)",
  "Google Earth Pro (Windows, macOS)",
  "Google My Maps (web)",
  "QGIS (Windows, macOS, Linux)",
  "ArcGIS (Windows)",
  "KMZ viewers (iOS, Android)",
  "FileViewerHub (online, no install)",
];

export default function KmzViewerPage() {
  return (
    <GeoViewerClient
      viewerName="KMZ Viewer"
      fileExtension=".kmz"
      fileFormatName="KMZ Compressed KML Archive"
      heroTitle="Free Online KMZ Viewer"
      description="Open compressed KMZ map files directly in your browser. Explore the included KML features and supported embedded resources without manually extracting the archive or uploading it."
      trustBadges={[
        "No signup",
        "Local archive extraction",
        "Map data stays on your device",
        "Embedded-resource inspection",
      ]}
      dropZoneAcceptText="Drop your KMZ file here"
      dropZoneSubText="Choose a .kmz file from your device to safely extract and view the compressed KML map and supported embedded resources locally in your browser."
      dropZoneIcon="upload_file"
      formatsTags={[".KMZ", "Compressed KML", "Maps & GPS"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .kmz file above to safely extract and view the compressed KML map and embedded resources privately in your browser."
      ctaButtonText="Choose KMZ File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try sample KMZ",
        url: "/samples/kmz/sample-map-package.kmz",
        filename: "sample-map-package.kmz",
        mimeType: "application/vnd.google-earth.kmz",
      }}
    >
      {/* How to open */}
      <section
        id="how-to-open"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            How to open a KMZ file
          </h2>
          <div className="space-y-3 text-on-surface-variant text-sm md:text-base leading-relaxed">
            <p>
              1. <strong>Drop or choose</strong> your .kmz file in the upload
              area above, or click "Try sample KMZ".
            </p>
            <p>
              2. The viewer <strong>safely extracts the archive</strong> locally
              in your browser - no upload, no server-side extraction.
            </p>
            <p>
              3. The main KML document is{" "}
              <strong>automatically detected</strong> (preferring doc.kml) and
              parsed.
            </p>
            <p>
              4. Explore the <strong>map</strong> tab to see placemarks, paths
              and polygons. Check the <strong>Statistics</strong> tab for the
              archive file list.
            </p>
            <p>
              5. Use the <strong>Export</strong> menu to convert to GeoJSON or
              CSV if needed.
            </p>
          </div>
        </div>
      </section>

      {/* What is a KMZ file? */}
      <section
        id="what-is-kmz"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a KMZ file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A KMZ file is a compressed ZIP archive that contains one or
                  more KML (Keyhole Markup Language) files and may also include
                  embedded resources such as icons, images, ground overlays and
                  3D models.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                KMZ is the compressed version of KML, used by Google Earth for
                efficient sharing of map data. The main KML document inside a
                KMZ archive is typically named{" "}
                <code className="text-primary">doc.kml</code>. When you open a
                KMZ file, the viewer extracts the archive, locates the main KML
                document and parses it to display the map features.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because KMZ archives are self-contained, they can bundle the KML
                document together with the icons, images and overlays it
                references. This makes them convenient for sharing complete map
                packages without losing linked resources.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Viewing a KMZ file does not require Google Earth. The archive
                can be extracted and the KML parsed locally in your browser,
                keeping the map data and any embedded resources on your device.
              </p>
            </div>
            <QuickFacts title="KMZ QUICK FACTS" facts={kmzFacts} />
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            KMZ Viewer features
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub extracts and inspects KMZ archives inside your browser
            for safe map rendering and embedded-resource inspection without
            uploading your file or installing Google Earth.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdFolderZip className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Safe Archive Extraction
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Extract KMZ archives locally with protections against ZIP bombs,
                path traversal, nested archives and oversized resources. The
                main KML document is detected automatically.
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
                Embedded Resource Inspection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                View supported embedded icons and images, validated by file
                signature before display. Render placemarks, paths, polygons and
                folder hierarchy from the extracted KML on an interactive map.
              </p>
            </div>
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                3
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdDownload className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Private Export
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Export the extracted KML or convert parsed map data to GeoJSON
                and CSV. Remote resources and NetworkLinks are blocked by
                default. The original KMZ file is never modified.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What you can view */}
      <section
        id="what-you-can-view"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can inspect in a KMZ file
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub lets you safely inspect supported KMZ content without
            executing scripts, loading remote resources or installing Google
            Earth. Not every value is present in every KMZ archive.
          </p>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      {/* Archive contents */}
      <section
        id="archive-contents"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Archive contents
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            A KMZ archive can contain a main KML document together with the
            resources it references. The Statistics tab shows the archive file
            count, KML file count, image count, compressed and uncompressed
            sizes, and the main KML file name.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Supported content
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>
                  One or more KML files (main document is typically doc.kml)
                </li>
                <li>Embedded icons referenced by KML styles</li>
                <li>Embedded raster images (PNG, JPEG, GIF, WebP, BMP)</li>
                <li>Ground overlay images</li>
                <li>Supporting resources and metadata</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Not supported
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>3D COLLADA models (shown as unsupported)</li>
                <li>Executable files, scripts and HTML</li>
                <li>Nested archives within the KMZ</li>
                <li>Unsanitized embedded SVG</li>
                <li>Remote NetworkLink resources</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* KMZ vs KML */}
      <section
        id="kmz-vs-kml"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            KMZ vs KML
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                KMZ
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Compressed ZIP archive</li>
                <li>Contains one or more KML files</li>
                <li>Can embed icons, images and overlays</li>
                <li>Smaller file size (compressed)</li>
                <li>Self-contained map package</li>
                <li>Opened by the KMZ Viewer</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                KML
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Plain XML text file</li>
                <li>Human-readable markup</li>
                <li>References resources by URL only</li>
                <li>Larger file size (uncompressed)</li>
                <li>May reference remote resources</li>
                <li>Opened by the KML Viewer</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Extraction safety */}
      <section
        id="extraction-safety"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Safe KMZ archive extraction
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            The viewer implements multiple security protections when extracting
            KMZ archives locally in your browser.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Archive protections
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>
                  ZIP bomb detection - rejects excessive compression ratios
                </li>
                <li>
                  Path traversal protection - blocks ../ and absolute paths
                </li>
                <li>Nested archive blocking - no archives within archives</li>
                <li>Size limits - maximum entry count and uncompressed size</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                File protections
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>
                  Executable file blocking - .exe, .dll, .bat, .sh, .js, .html
                </li>
                <li>File signature validation - image magic bytes checked</li>
                <li>
                  SVG blocking - embedded SVG blocked without sanitization
                </li>
                <li>Remote URL blocking - no remote resources are loaded</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Without Google Earth */}
      <section
        id="without-google-earth"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open KMZ without Google Earth
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need Google Earth to open a KMZ file. FileViewerHub
            extracts and parses .kmz files directly in your web browser,
            displaying the map features and supported embedded resources. No
            installation, no account and no upload required.
          </p>
        </div>
      </section>

      {/* Programs */}
      <section
        id="programs"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Programs that open KMZ files
          </h2>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* Safety */}
      <section
        id="safety"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open a KMZ file online?
          </h2>
          <SecurityNote
            title="KMZ safety"
            text="Archive extraction and file parsing occur locally in your browser. Uploaded files are not sent to FileViewerHub. Extracted files are kept in memory only and are not written to disk. Embedded scripts are not executed. Remote linked resources are blocked by default. Online map tiles may come from a third-party provider. A blank/private basemap mode avoids external tile requests. Map files may contain home addresses, travel routes, workplace locations, exercise patterns or other sensitive geographic information. Review the file before sharing or exporting it."
          />
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-xs text-on-surface-variant">
              <MdShield className="inline text-yellow-400 mr-1" />
              KMZ files are ZIP archives and can contain malicious content, and
              map data may reveal sensitive locations such as home addresses or
              travel routes. Only open files from sources you trust, and review
              the contents before sharing or exporting.
            </p>
          </div>
        </div>
      </section>


    </GeoViewerClient>
  );
}
