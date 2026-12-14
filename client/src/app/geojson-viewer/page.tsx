import GeoViewerClient from "@/components/viewers/GeoViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdVerified, MdCode, MdDownload, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free GeoJSON Viewer – View & Validate Map Data Online | FileViewerHub",
  },
  description:
    "Open GeoJSON files online. View map features, inspect properties, validate geometry structure and export data privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/geojson-viewer",
  },
  openGraph: {
    title:
      "Free GeoJSON Viewer – View & Validate Map Data Online | FileViewerHub",
    description:
      "Open GeoJSON files online. View map features, inspect properties, validate geometry structure and export data privately in your browser.",
    url: "https://fileviewerhub.com/geojson-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online GeoJSON Viewer displaying map features, geometry validation and property inspection in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Free GeoJSON Viewer – View & Validate Map Data Online | FileViewerHub",
    description:
      "Open GeoJSON files online. View map features, inspect properties, validate geometry structure and export data privately in your browser.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your GeoJSON file",
    body: "Drag and drop a .geojson or .json file into the upload area, or paste GeoJSON text directly. You can also try a sample.",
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
    title: "Validate and inspect",
    body: "The viewer validates the JSON structure, checks geometry types, coordinate ranges and polygon rings, then renders features on an interactive map.",
    icon: <MdVerified />,
  },
  {
    num: 3,
    title: "Explore and export",
    body: "Inspect feature properties, search and filter, view raw JSON, and export to KML, GPX or CSV. Your original file is never modified.",
    icon: <MdDownload />,
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a GeoJSON file?",
    answer:
      "A GeoJSON file is a JSON-based format for encoding geographic data structures. It can represent points, lines, polygons and collections of these geometries, along with custom properties. GeoJSON is widely used in web mapping, APIs and GIS applications. It follows the RFC 7946 specification.",
  },
  {
    question: "How can I open GeoJSON online?",
    answer:
      'Drop your .geojson file into the FileViewerHub upload area or click "Choose GeoJSON File". You can also paste GeoJSON text directly. The viewer validates the structure locally in your browser and displays features on an interactive map. No upload, no signup, no installation.',
  },
  {
    question: "Does FileViewerHub upload my coordinates?",
    answer:
      "No. All parsing and validation happens locally inside your browser using a Web Worker. Your GeoJSON file contents are never sent to a server. When an online basemap is enabled, map tiles may be requested from the tile provider, but your uploaded file is not sent with those requests.",
  },
  {
    question: "What geometry types are supported?",
    answer:
      "The viewer supports all standard GeoJSON geometry types: Point, MultiPoint, LineString, MultiLineString, Polygon, MultiPolygon and GeometryCollection. It also supports FeatureCollection, single Feature and bare geometry objects.",
  },
  {
    question: "What is the correct coordinate order in GeoJSON?",
    answer:
      "GeoJSON uses [longitude, latitude] coordinate order, as specified in RFC 7946. The viewer preserves this order and does not swap longitude and latitude automatically. Coordinates are displayed with clear labeling (N/S, E/W) to avoid confusion.",
  },
  {
    question: "Can a normal JSON file be opened as GeoJSON?",
    answer:
      'Not automatically. The viewer accepts .json files but validates the internal structure. If the JSON does not contain a valid GeoJSON structure (a "type" field with a recognized GeoJSON type), the viewer shows a clear error message. Only valid GeoJSON is rendered on the map.',
  },
  {
    question: "Why does my GeoJSON not appear on the map?",
    answer:
      'Common reasons include: invalid JSON syntax, missing or incorrect "type" field, coordinates that are not numeric arrays, coordinates outside valid ranges (-180 to 180 longitude, -90 to 90 latitude), or polygon rings with fewer than 4 coordinates. Check the Warnings tab for specific error details.',
  },
  {
    question: "Can the viewer detect invalid coordinates?",
    answer:
      "Yes. The viewer validates every coordinate to ensure longitude is between -180 and 180, latitude is between -90 and 90, and values are finite numbers. Invalid coordinates are skipped with a warning that includes the feature number and coordinate path. The viewer does not silently move invalid coordinates to 0,0.",
  },
  {
    question: "Can I paste GeoJSON text?",
    answer:
      "Yes. The viewer includes a paste mode where you can paste GeoJSON text directly. The text is parsed only after an explicit action, syntax errors are shown, nothing is executed, input-size limits are enforced, and pasted data is not stored in localStorage. It is cleared on reset.",
  },
  {
    question: "Can I convert GeoJSON to KML?",
    answer:
      "Yes. The viewer can export your parsed GeoJSON data to KML, GPX (points and lines) and CSV. Note that format conversion may lose some properties or metadata. The original GeoJSON file is never modified.",
  },
  {
    question: "Can I export feature properties to CSV?",
    answer:
      "Yes. The viewer can export the feature table to CSV, including feature type, name, layer, point count, distance, area, elevation, timestamps and property count. CSV output is protected against spreadsheet formula injection.",
  },
  {
    question: "Is GeoJSON the same as KML?",
    answer:
      "No. GeoJSON is a JSON-based format used primarily for web mapping and APIs. KML is an XML-based format used primarily by Google Earth. GeoJSON has no native styling, while KML supports rich styles. GeoJSON uses a flat feature list, while KML supports folder hierarchy.",
  },
  {
    question: "Why is a feature geometry null?",
    answer:
      'GeoJSON allows features with null geometry (a Feature object whose "geometry" property is set to null). This is valid per the specification. The viewer preserves null-geometry features in the feature table and shows them with a "Null" geometry type, but they cannot be rendered on the map.',
  },
  {
    question: "Can I open a large GeoJSON file on mobile?",
    answer:
      "The viewer uses a Web Worker and virtualized rendering to handle large files, but browser memory limits apply on all devices. If a file is too large for available memory, the viewer shows a helpful message instead of crashing. Very large GeoJSON files may be better suited to desktop GIS tools.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-geojson", label: "What is GeoJSON" },
  { id: "features", label: "Features" },
  { id: "geometry-types", label: "Geometry types" },
  { id: "properties", label: "Properties" },
  { id: "coordinate-order", label: "Coordinate order" },
  { id: "geojson-vs-kml", label: "GeoJSON vs KML" },
  { id: "view-sample", label: "Sample" },
  { id: "safety", label: "Safety" },
  { id: "faq", label: "FAQ" },
];

const geojsonFacts = [
  { dt: "Extension", dd: ".geojson, .json" },
  { dt: "Full name", dd: "GeoJSON (RFC 7946)" },
  { dt: "Category", dd: "Maps & GPS / Developer & Data" },
  {
    dt: "Structure",
    dd: "JSON document containing features with geometry and properties",
  },
  {
    dt: "Common data",
    dd: "Points, lines, polygons, properties, bounding boxes",
  },
  { dt: "Common uses", dd: "Web mapping, APIs, GIS data exchange" },
  {
    dt: "Privacy risk",
    dd: "May contain sensitive location coordinates and property data",
  },
  { dt: "Related formats", dd: "KML, KMZ, GPX" },
  {
    dt: "Processing",
    dd: "Read-only local validation and inspection in FileViewerHub",
  },
];

const whatYouCanViewItems = [
  "FeatureCollection rendering",
  "Single Feature rendering",
  "Bare geometry rendering",
  "Point",
  "MultiPoint",
  "LineString",
  "MultiLineString",
  "Polygon",
  "MultiPolygon",
  "GeometryCollection",
  "Null geometry support",
  "Property table",
  "Raw JSON view",
  "Formatted JSON tree",
  "Syntax errors",
  "Geometry validation warnings",
  "Coordinate-range warnings",
  "Bounding box",
  "Feature counts",
  "Geometry counts",
  "Search and filtering",
  "Feature selection",
  "Zoom to feature",
  "Copy feature JSON",
];

const programs = [
  "QGIS (Windows, macOS, Linux)",
  "ArcGIS (Windows)",
  "geojson.io (web)",
  "Mapbox Studio (web)",
  "VS Code with GeoJSON extensions (Windows, macOS, Linux)",
  "Text editors (any)",
  "FileViewerHub (online, no install)",
];

export default function GeojsonViewerPage() {
  return (
    <GeoViewerClient
      viewerName="GeoJSON Viewer"
      fileExtension=".geojson,.json"
      fileFormatName="GeoJSON Geographic JSON"
      heroTitle="Free Online GeoJSON Viewer"
      description="Open GeoJSON files and inspect points, lines, polygons and feature properties on an interactive map. Validate structured map data locally without uploading it."
      trustBadges={[
        "No signup",
        "Local JSON processing",
        "Coordinates stay on your device",
        "Geometry and property inspection",
      ]}
      dropZoneAcceptText="Drop your GeoJSON file here"
      dropZoneSubText="Choose a .geojson or .json file from your device to view, validate and inspect map features locally in your browser. You can also paste GeoJSON text."
      dropZoneIcon="upload_file"
      formatsTags={[".GEOJSON", ".JSON", "RFC 7946", "Maps & GPS"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .geojson file above to view, validate and inspect map features and properties privately in your browser."
      ctaButtonText="Choose GeoJSON File"
      stickySections={stickySections}
      enablePaste
      pasteLabel="Paste GeoJSON"
      pastePlaceholder="Paste GeoJSON text here..."
      sampleFile={{
        label: "Try sample GeoJSON",
        url: "/samples/geojson/sample-city-features.geojson",
        filename: "sample-city-features.geojson",
        mimeType: "application/geo+json",
      }}
    >
      {/* How to open */}
      <section
        id="how-to-open"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            How to open a GeoJSON file
          </h2>
          <div className="space-y-3 text-on-surface-variant text-sm md:text-base leading-relaxed">
            <p>
              1. <strong>Drop or choose</strong> your .geojson or .json file in
              the upload area above, or click "Paste GeoJSON" to paste text
              directly.
            </p>
            <p>
              2. The viewer <strong>validates the JSON structure</strong>{" "}
              locally in your browser - checking type, geometry, coordinates,
              properties and polygon rings.
            </p>
            <p>
              3. Explore the <strong>map</strong> tab to see features rendered.
              Switch to the <strong>Features</strong> tab for a searchable
              table.
            </p>
            <p>
              4. Check the <strong>Properties</strong> tab when you select a
              feature to inspect its custom properties.
            </p>
            <p>
              5. Use the <strong>Export</strong> menu to convert to KML, GPX or
              CSV if needed.
            </p>
          </div>
        </div>
      </section>

      {/* What is GeoJSON */}
      <section
        id="what-is-geojson"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is GeoJSON?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  GeoJSON is a format for encoding geographic data structures
                  using JSON (JavaScript Object Notation), defined by RFC 7946.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                GeoJSON is widely used in web mapping applications, APIs and GIS
                data exchange. It can represent points, lines, polygons and
                collections of these geometries, along with custom properties
                for each feature.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A GeoJSON file can be a FeatureCollection (containing multiple
                features), a single Feature (containing one geometry and
                properties), or a bare geometry object. Each feature has a
                geometry (the shape) and properties (the attribute data).
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because GeoJSON is plain JSON, it is easy to generate, parse and
                consume programmatically. It has become the de facto standard
                for exchanging geographic data on the web, supported by major
                mapping libraries, cloud platforms and developer tools.
              </p>
            </div>
            <QuickFacts title="GEOJSON QUICK FACTS" facts={geojsonFacts} />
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
            Powerful client-side GeoJSON tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your GeoJSON files inside your browser for
            instant map rendering, geometry validation and private export
            without compromising your privacy.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdVerified className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Interactive Map
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                View points, lines, polygons and geometry collections on a
                pan-and-zoom map with blank, street and topographic basemap
                options.
              </p>
            </div>
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdCode className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Geometry Validation
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Validate JSON structure, geometry types, coordinate ranges,
                polygon ring closure and null geometry with clear error
                messages.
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
                Inspect feature properties, search and filter, view raw JSON and
                export to KML, GPX or CSV. CSV output is protected against
                formula injection.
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
            What you can inspect in a GeoJSON file
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub lets you safely inspect supported GeoJSON content
            without uploading the file. Not every value is present in every
            GeoJSON file.
          </p>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      {/* Geometry types */}
      <section
        id="geometry-types"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Supported geometry types
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { type: "Point", desc: "A single coordinate [lon, lat]" },
              { type: "MultiPoint", desc: "An array of point coordinates" },
              {
                type: "LineString",
                desc: "An array of two or more coordinates",
              },
              {
                type: "MultiLineString",
                desc: "An array of LineString coordinate arrays",
              },
              {
                type: "Polygon",
                desc: "An array of linear rings (outer + inner holes)",
              },
              {
                type: "MultiPolygon",
                desc: "An array of Polygon coordinate arrays",
              },
              {
                type: "GeometryCollection",
                desc: "An array of geometry objects",
              },
              { type: "Feature", desc: "A geometry with properties" },
              {
                type: "FeatureCollection",
                desc: "An array of Feature objects",
              },
            ].map((g) => (
              <div
                key={g.type}
                className="bg-surface-container-low rounded-lg p-3 border border-outline-variant/20"
              >
                <h3 className="font-mono text-sm font-semibold text-primary mb-1">
                  {g.type}
                </h3>
                <p className="text-xs text-on-surface-variant">{g.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="what-you-can-view"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can inspect
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {whatYouCanViewItems.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 text-sm text-on-surface-variant"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="properties"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Feature properties
          </h2>
          <p className="text-on-surface-variant mb-3">
            Each GeoJSON Feature can have a{" "}
            <code className="text-primary">properties</code> object containing
            custom attribute data. The viewer:
          </p>
          <ul className="space-y-1.5 text-on-surface-variant">
            <li>
              • Displays all properties in the property inspector when a feature
              is selected
            </li>
            <li>• Allows searching across property names and values</li>
            <li>
              • Supports copying individual property values to the clipboard
            </li>
            <li>• Preserves null property values and Unicode text</li>
            <li>
              • Treats HTML-looking property values as text (not rendered as
              HTML)
            </li>
            <li>• Shows the property count in the feature table</li>
          </ul>
        </div>
      </section>

      <section
        id="coordinate-order"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Coordinate order explained
          </h2>
          <p className="text-on-surface-variant mb-3">
            GeoJSON uses <strong>[longitude, latitude]</strong> coordinate order
            as specified in RFC 7946. This means the first value is the
            east-west position (longitude, -180 to 180) and the second value is
            the north-south position (latitude, -90 to 90).
          </p>
          <div className="bg-surface-container-low rounded-lg p-4 border border-outline-variant/20">
            <p className="text-sm text-on-surface-variant mb-2">Example:</p>
            <code className="text-sm font-mono text-primary block">
              "coordinates": [-122.4194, 37.7749]
            </code>
            <p className="text-xs text-on-surface-variant mt-2">
              This represents longitude -122.4194° (West) and latitude 37.7749°
              (North) - San Francisco, CA.
            </p>
          </div>
          <p className="text-on-surface-variant mt-3">
            The viewer preserves this order and does not swap longitude and
            latitude automatically. Coordinates are displayed with clear N/S and
            E/W labeling to avoid confusion.
          </p>
        </div>
      </section>

      {/* GeoJSON vs KML */}
      <section
        id="geojson-vs-kml"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            GeoJSON vs KML
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                GeoJSON
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>JSON-based format</li>
                <li>Primary use: web mapping, APIs</li>
                <li>Coordinate order: [lon, lat]</li>
                <li>No native styling</li>
                <li>Flat feature list</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                KML
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>XML-based format</li>
                <li>Primary use: Google Earth</li>
                <li>Coordinate order: [lon, lat]</li>
                <li>Rich style elements</li>
                <li>Folder/Document hierarchy</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Without GIS */}
      <section
        id="without-gis"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open GeoJSON without GIS software
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need QGIS, ArcGIS or any other desktop GIS software to
            view a GeoJSON file. FileViewerHub opens .geojson and .json files
            directly in your web browser, validating the structure and
            displaying features on an interactive map. No installation, no
            account and no upload required.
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
            Programs that open GeoJSON files
          </h2>
          <ProgramsList programs={programs} />
        </div>
      </section>

      {/* Safety */}
      <section
        id="safety"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open a GeoJSON file online?
          </h2>
          <SecurityNote
            title="GeoJSON safety"
            text="File parsing and validation occur locally in your browser. Uploaded coordinates are not sent to FileViewerHub. Files are not stored for standard viewing. Pasted GeoJSON text is not stored in localStorage and is cleared on reset. Embedded scripts are not executed. Online map tiles may come from a third-party provider. A blank/private basemap mode avoids external tile requests."
          />
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-xs text-on-surface-variant">
              <MdShield className="inline text-yellow-400 mr-1" />
              Map files may contain home addresses, travel routes, workplace
              locations, exercise patterns or other sensitive geographic
              information. Review the file before sharing or exporting it.
            </p>
          </div>
        </div>
      </section>


    </GeoViewerClient>
  );
}
