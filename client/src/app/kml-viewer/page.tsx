import GeoViewerClient from "@/components/viewers/GeoViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdPlace, MdLayers, MdDownload, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free KML Viewer – Open Google Earth Files Online | FileViewerHub",
  },
  description:
    "Open KML files online. View placemarks, paths, polygons, folders and map properties privately in your browser without Google Earth.",
  alternates: {
    canonical: "https://fileviewerhub.com/kml-viewer",
  },
  openGraph: {
    title: "Free KML Viewer – Open Google Earth Files Online | FileViewerHub",
    description:
      "Open KML files online. View placemarks, paths, polygons, folders and map properties privately in your browser without Google Earth.",
    url: "https://fileviewerhub.com/kml-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online KML Viewer displaying placemarks, paths and polygons in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free KML Viewer – Open Google Earth Files Online | FileViewerHub",
    description:
      "Open KML files online. View placemarks, paths, polygons, folders and map properties privately in your browser without Google Earth.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your KML file",
    body: "Drag and drop a .kml file into the upload area or choose one from your device. You can also try a sample map.",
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
    title: "Explore placemarks and layers",
    body: "View placemarks, paths, polygons and folder hierarchy on an interactive map. Inspect ExtendedData, styles and properties in a browser-based workspace.",
    icon: <MdPlace />,
  },
  {
    num: 3,
    title: "Export or share safely",
    body: "Export your data to GeoJSON, GPX or CSV. External resources and NetworkLinks are blocked by default to protect your privacy.",
    icon: <MdDownload />,
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a KML file?",
    answer:
      "A KML (Keyhole Markup Language) file is an XML-based format used primarily by Google Earth to store geographic data. It can contain placemarks (points), paths (lines), polygons, folder hierarchies, styles, ExtendedData, timestamps and links to external resources. KML is an open standard maintained by the OGC.",
  },
  {
    question: "How can I open a KML file without Google Earth?",
    answer:
      'Drop your .kml file into the FileViewerHub upload area or click "Choose KML File". The viewer parses the file locally in your browser and displays placemarks, paths, polygons and folder hierarchy on an interactive map. No Google Earth installation is required.',
  },
  {
    question: "Does FileViewerHub upload my KML file?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your KML file contents are never sent to a server. When an online basemap is enabled, map tiles may be requested from the tile provider, but your uploaded file is not sent with those requests.",
  },
  {
    question: "Can KML files contain points and polygons?",
    answer:
      "Yes. KML supports Point, LineString, Polygon and MultiGeometry placemarks. The viewer renders all of these on the interactive map and lists them in the feature table.",
  },
  {
    question: "Can the viewer display KML styles?",
    answer:
      "The viewer supports basic KML styles including line colors, fill colors, line widths and icon styles. Inline styles and style references (StyleMap) are resolved where possible. Not all Google Earth style features are fully supported.",
  },
  {
    question: "Why is an external icon blocked?",
    answer:
      'KML files can reference external icons via URLs. FileViewerHub blocks all external resources by default to protect your privacy. Blocked icons show a placeholder message: "External resource blocked to protect your privacy." There is no automatic option to load all remote content.',
  },
  {
    question: "What is the difference between KML and KMZ?",
    answer:
      "KML is a plain XML text file. KMZ is a compressed ZIP archive that contains one or more KML files plus embedded resources such as icons, images and overlays. KMZ files are smaller for sharing. FileViewerHub has a dedicated KMZ Viewer for compressed archives.",
  },
  {
    question: "Can I convert KML to GeoJSON?",
    answer:
      "Yes. The viewer can export your parsed KML data to GeoJSON, GPX (points and lines) and CSV. Note that format conversion may lose styles, folder hierarchy, custom properties or extended metadata. The original KML file is never modified.",
  },
  {
    question: "Does the viewer load NetworkLink content?",
    answer:
      "No. NetworkLink elements that reference remote KML resources are blocked by default. The viewer does not fetch, download or execute any remote KML content. A warning is shown when a NetworkLink is encountered.",
  },
  {
    question: "Why is a placemark missing?",
    answer:
      "Placemarks with missing, malformed or out-of-range coordinates are skipped and a warning is shown in the Warnings tab. The viewer does not silently move invalid coordinates to 0,0. Check the warnings panel for details.",
  },
  {
    question: "Can I view property boundaries?",
    answer:
      "Yes. If your KML file contains polygon placemarks representing property boundaries, the viewer will render them on the map. You can inspect the polygon coordinates, area and any ExtendedData properties. Note that the viewer does not provide survey-grade measurements.",
  },
  {
    question: "Can I open large KML files on mobile?",
    answer:
      "The viewer uses a Web Worker and virtualized rendering to handle large files, but browser memory limits apply on all devices. If a file is too large for available memory, the viewer shows a helpful message instead of crashing. Very large KML files may be better suited to desktop GIS tools.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-kml", label: "What is KML" },
  { id: "features", label: "Features" },
  { id: "placemarks", label: "Placemarks" },
  { id: "kml-vs-kmz", label: "KML vs KMZ" },
  { id: "kml-vs-geojson", label: "KML vs GeoJSON" },
  { id: "view-sample", label: "Sample" },
  { id: "programs", label: "Programs" },
  { id: "safety", label: "Safety" },
  { id: "faq", label: "FAQ" },
];

const kmlFacts = [
  { dt: "Extension", dd: ".kml" },
  { dt: "Full name", dd: "Keyhole Markup Language" },
  { dt: "Category", dd: "Maps & GPS" },
  {
    dt: "Structure",
    dd: "XML document containing placemarks, paths, polygons and folders",
  },
  {
    dt: "Common data",
    dd: "Coordinates, names, descriptions, styles and ExtendedData",
  },
  {
    dt: "Common uses",
    dd: "Google Earth, property maps, geographic visualization",
  },
  {
    dt: "Privacy risk",
    dd: "May contain property locations, addresses and sensitive coordinates",
  },
  { dt: "Related formats", dd: "KMZ, GPX, GeoJSON" },
  { dt: "Processing", dd: "Read-only local inspection in FileViewerHub" },
];

const whatYouCanViewItems = [
  "Placemarks",
  "Points",
  "Paths (LineStrings)",
  "Polygons",
  "MultiGeometry",
  "Folder hierarchy",
  "Document hierarchy",
  "Layer visibility",
  "Names",
  "Descriptions",
  "ExtendedData",
  "Styles (line colors)",
  "Fill colors",
  "Icon references",
  "Time metadata",
  "Bounding box",
  "Feature table",
  "Property inspector",
  "Raw XML view",
];

const programs = [
  "Google Earth (Windows, macOS, Linux)",
  "Google Earth Pro (Windows, macOS)",
  "Google My Maps (web)",
  "QGIS (Windows, macOS, Linux)",
  "ArcGIS (Windows)",
  "KML viewers (iOS, Android)",
  "FileViewerHub (online, no install)",
];

export default function KmlViewerPage() {
  return (
    <GeoViewerClient
      viewerName="KML Viewer"
      fileExtension=".kml"
      fileFormatName="KML Keyhole Markup Language"
      heroTitle="Free Online KML Viewer"
      description="Open KML files and explore placemarks, paths, property boundaries and map layers directly in your browser without installing Google Earth or uploading your file."
      trustBadges={[
        "No signup",
        "Local file processing",
        "Map data stays on your device",
        "No Google Earth installation",
      ]}
      dropZoneAcceptText="Drop your KML file here"
      dropZoneSubText="Choose a .kml file from your device to view placemarks, paths, polygons, folders and map properties locally in your browser."
      dropZoneIcon="upload_file"
      formatsTags={[".KML", "Keyhole Markup Language", "Maps & GPS"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .kml file above to view placemarks, paths, polygons and folder hierarchy privately in your browser."
      ctaButtonText="Choose KML File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try sample KML",
        url: "/samples/kml/sample-property-map.kml",
        filename: "sample-property-map.kml",
        mimeType: "application/vnd.google-earth.kml+xml",
      }}
    >
      {/* How to open */}
      <section
        id="how-to-open"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            How to open a KML file
          </h2>
          <div className="space-y-3 text-on-surface-variant text-sm md:text-base leading-relaxed">
            <p>
              1. <strong>Drop or choose</strong> your .kml file in the upload
              area above, or click "Try sample KML".
            </p>
            <p>
              2. The viewer <strong>parses the file locally</strong> in your
              browser - no upload, no signup, no Google Earth installation.
            </p>
            <p>
              3. Explore the <strong>map</strong> tab to see placemarks, paths
              and polygons. Use the <strong>Features</strong> tab for a
              searchable table.
            </p>
            <p>
              4. Check the <strong>Properties</strong> tab when you select a
              feature to inspect ExtendedData and style information.
            </p>
            <p>
              5. Use the <strong>Export</strong> menu to convert to GeoJSON, GPX
              or CSV if needed.
            </p>
          </div>
        </div>
      </section>

      {/* What is KML */}
      <section
        id="what-is-kml"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a KML file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  KML (Keyhole Markup Language) is an XML-based file format
                  developed by Keyhole and now maintained as an open standard by
                  the OGC. It is the primary format used by Google Earth.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A KML file can contain a hierarchical structure of folders and
                documents, each holding placemarks with point, line or polygon
                geometry. Placemarks can include names, descriptions, styles,
                ExtendedData (custom properties), timestamps and links to
                external resources.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because KML files can reference external resources via
                NetworkLink elements and remote icon URLs, FileViewerHub blocks
                all external resources by default to protect your privacy. Only
                archive-local resources (in KMZ files) are resolved.
              </p>
            </div>
            <QuickFacts title="KML QUICK FACTS" facts={kmlFacts} />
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
            Powerful client-side KML tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your KML files inside your browser for
            instant placemark inspection, folder hierarchy exploration and safe
            export without compromising your privacy.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdPlace className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Placemark Rendering
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Render points, lines, polygons and MultiGeometry with folder
                hierarchy and layer visibility controls on an interactive map.
              </p>
            </div>
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdLayers className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                ExtendedData Inspection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Inspect custom properties, styles and time metadata for each
                placemark in the property inspector. External resources are
                blocked by default.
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
                Export your KML data to GeoJSON, GPX or CSV without uploading
                the original file. The original KML file is never modified.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What you can inspect */}
      <section
        id="what-you-can-view"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can inspect in a KML file
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub lets you safely inspect supported KML content without
            uploading the file or loading remote resources. Not every value is
            present in every KML file.
          </p>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      {/* Placemarks */}
      <section
        id="placemarks"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            KML placemarks, paths and polygons
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Points
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Represent a single location</li>
                <li>Landmarks, addresses, points of interest</li>
                <li>Can display custom icons</li>
                <li>Support ExtendedData properties</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Paths (LineStrings)
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Represent a path or route</li>
                <li>Roads, trails, boundary lines</li>
                <li>Viewer calculates path distance</li>
                <li>Support line styles and colors</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Polygons
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Represent an area</li>
                <li>Property boundaries, parks, regions</li>
                <li>Viewer calculates polygon area</li>
                <li>Support fill and line styles</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* KML vs KMZ */}
      <section
        id="kml-vs-kmz"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            KML versus KMZ
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                KML
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Plain XML text file</li>
                <li>No embedded resources (references only)</li>
                <li>Larger file size</li>
                <li>Human-readable</li>
                <li>Handled by the KML Viewer</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                KMZ
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Compressed ZIP archive</li>
                <li>Contains embedded icons, images, overlays</li>
                <li>Smaller file size (compressed)</li>
                <li>Self-contained package</li>
                <li>Handled by the KMZ Viewer</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* KML vs GeoJSON */}
      <section
        id="kml-vs-geojson"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            KML versus GeoJSON
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                KML
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>XML-based format</li>
                <li>Primary use: Google Earth</li>
                <li>Built-in style elements</li>
                <li>Folder/Document hierarchy</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                GeoJSON
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>JSON-based format</li>
                <li>Primary use: web mapping, APIs</li>
                <li>No native styling</li>
                <li>Flat feature list</li>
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
            Open KML without Google Earth
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can inspect supported KML files without installing or opening
            Google Earth, Google Earth Pro or any other desktop GIS software.
            FileViewerHub provides a safe read-only inspection and export
            workflow directly in your browser. No installation, no account and
            no upload required.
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
            Programs that open KML files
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
            Is it safe to open a KML file online?
          </h2>
          <SecurityNote
            title="KML safety"
            text="The KML file is processed in browser memory. The file is not uploaded for standard viewing. Coordinates are not sent to a server. Embedded scripts are not executed. Remote linked resources - including NetworkLink URLs, external icons and remote images - are blocked by default. Online map tiles may come from a third-party provider when an online basemap is enabled. A blank/private basemap mode avoids external tile requests."
          />
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-xs text-on-surface-variant">
              <MdShield className="inline text-yellow-400 mr-1" />
              KML files may contain home addresses, travel routes, workplace
              locations, exercise patterns or other sensitive geographic
              information. Only open files from sources you trust, and review
              the data before sharing or exporting.
            </p>
          </div>
        </div>
      </section>


    </GeoViewerClient>
  );
}
