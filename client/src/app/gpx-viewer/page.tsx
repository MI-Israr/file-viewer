import GeoViewerClient from "@/components/viewers/GeoViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdRoute, MdTerrain, MdDownload, MdShield } from "react-icons/md";

export const metadata = {
  title: {
    absolute: "Free GPX Viewer – View Routes & Tracks | FileViewerHub",
  },
  description:
    "Open GPX files online. View GPS routes, tracks, waypoints, distance and elevation privately in your browser without uploading your file.",
  alternates: {
    canonical: "https://fileviewerhub.com/gpx-viewer",
  },
  openGraph: {
    title: "Free GPX Viewer – View Routes & Tracks | FileViewerHub",
    description:
      "Open GPX files online. View GPS routes, tracks, waypoints, distance and elevation privately in your browser without uploading your file.",
    url: "https://fileviewerhub.com/gpx-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online GPX Viewer displaying GPS tracks, routes and elevation data in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free GPX Viewer – View Routes & Tracks | FileViewerHub",
    description:
      "Open GPX files online. View GPS routes, tracks, waypoints, distance and elevation privately in your browser without uploading your file.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your GPX file",
    body: "Drag and drop a .gpx file into the upload area or choose one from your device. You can also try a sample route.",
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
    title: "Explore tracks and waypoints",
    body: "View GPS tracks, routes and waypoints on an interactive map. Inspect distance, elevation, timing and segment data in a browser-based workspace.",
    icon: <MdRoute />,
  },
  {
    num: 3,
    title: "Export or share safely",
    body: "Export your data to GeoJSON, KML or CSV. Your original GPX file is never modified and never uploaded to a server.",
    icon: <MdDownload />,
  },
];

const faqs: FaqItem[] = [
  {
    question: "What is a GPX file?",
    answer:
      "A GPX (GPS Exchange Format) file is an XML-based file format for storing GPS data. It can contain tracks (recorded paths), routes (planned paths), and waypoints (points of interest), along with elevation, timestamps and metadata. GPX files are produced by GPS devices, fitness apps and mapping software.",
  },
  {
    question: "How can I open a GPX file online?",
    answer:
      'Drop your .gpx file into the FileViewerHub upload area or click "Choose GPX File". The viewer parses the file locally in your browser and displays tracks, routes, waypoints, distance and elevation on an interactive map. You can also try a sample GPX file without uploading anything.',
  },
  {
    question: "Does FileViewerHub upload my route?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your GPX file contents are never sent to a server, never stored in analytics, and are cleared from memory when you reset the viewer or leave the page. When an online basemap is enabled, map tiles may be requested from the tile provider, but your uploaded file is not sent with those requests.",
  },
  {
    question: "Can the viewer show elevation?",
    answer:
      "Yes. When your GPX file contains elevation data (the <ele> element), the viewer displays minimum, maximum, gain and loss values in the statistics panel. If no elevation data is present, the viewer shows a clear message instead of an empty chart.",
  },
  {
    question: "Can it calculate route distance?",
    answer:
      "Yes. The viewer calculates the distance of each track and route using the Haversine formula, which provides a calculated map distance. This is not a survey-grade measurement, but it is suitable for planning and review purposes.",
  },
  {
    question: "What is the difference between a GPX track and route?",
    answer:
      "A GPX track (<trk>) is a recorded path made of track points (<trkpt>) that a GPS device actually followed. A GPX route (<rte>) is a planned path made of route points (<rtept>) that you intend to follow. Tracks often contain many more points and may include timestamps, while routes typically have fewer waypoints.",
  },
  {
    question: "Can I view GPX files from Garmin or fitness apps?",
    answer:
      "Yes. The viewer supports the standard GPX 1.1 format used by Garmin, Strava, Komoot and many other GPS devices and fitness apps. Vendor-specific extensions are preserved in the raw data view where practical, but not all proprietary extensions are interpreted.",
  },
  {
    question: "Why is elevation missing?",
    answer:
      'Some GPX files do not include elevation data, especially older GPS recordings or files exported without the <ele> element. When no elevation values are found, the viewer shows: "No elevation data was found in this GPX file." It does not invent or estimate missing elevation values.',
  },
  {
    question: "Can I convert GPX to GeoJSON or KML?",
    answer:
      "Yes. The viewer can export your parsed GPX data to GeoJSON, KML and CSV formats. Note that format conversion may lose some vendor-specific extensions, styles or metadata. The original GPX file is never modified.",
  },
  {
    question: "Can I open a large GPX file on mobile?",
    answer:
      "The viewer uses a Web Worker and virtualized rendering to handle large files, but browser memory limits apply on all devices. If a file is too large for available memory, the viewer shows a helpful message instead of crashing. Very large files with hundreds of thousands of track points may be better suited to desktop GIS tools.",
  },
  {
    question: "Are GPX files private?",
    answer:
      "GPX files can contain home addresses, travel routes, workplace locations, exercise patterns and other sensitive geographic information. Review the file before sharing or exporting it. FileViewerHub processes your file locally and does not upload it, but you should still be cautious about sharing GPX files with others.",
  },
  {
    question: "Why are some waypoints missing?",
    answer:
      "Waypoints with missing or out-of-range latitude/longitude values are skipped and a warning is shown in the Warnings tab. The viewer does not silently move invalid coordinates to 0,0. Check the warnings panel for details about which features were skipped and why.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-gpx", label: "What is GPX" },
  { id: "features", label: "Features" },
  { id: "elevation", label: "Elevation" },
  { id: "tracks-vs-routes", label: "Tracks vs routes" },
  { id: "gpx-vs-kml", label: "GPX vs KML" },
  { id: "view-sample", label: "Sample" },
  { id: "programs", label: "Programs" },
  { id: "safety", label: "Safety" },
  { id: "faq", label: "FAQ" },
];

const gpxFacts = [
  { dt: "Extension", dd: ".gpx" },
  { dt: "Full name", dd: "GPS Exchange Format" },
  { dt: "Category", dd: "Maps & GPS" },
  {
    dt: "Structure",
    dd: "XML document containing tracks, routes and waypoints",
  },
  {
    dt: "Common data",
    dd: "Coordinates, elevation, timestamps, names and descriptions",
  },
  {
    dt: "Common uses",
    dd: "Hiking, cycling, running, travel and fitness tracking",
  },
  {
    dt: "Privacy risk",
    dd: "May contain home addresses, travel routes and exercise patterns",
  },
  { dt: "Related formats", dd: "KML, KMZ, GeoJSON" },
  { dt: "Processing", dd: "Read-only local inspection in FileViewerHub" },
];

const whatYouCanViewItems = [
  "GPS tracks",
  "Track segments",
  "Routes",
  "Waypoints",
  "Start and finish markers",
  "Track names",
  "Route names",
  "Total points",
  "Track distance",
  "Route distance",
  "Minimum elevation",
  "Maximum elevation",
  "Elevation gain",
  "Elevation loss",
  "Start time",
  "End time",
  "Duration",
  "Average speed",
  "Bounding box",
  "Metadata",
  "Raw XML",
  "Vendor extensions",
];

const programs = [
  "Garmin BaseCamp (Windows, macOS)",
  "Strava (web, iOS, Android)",
  "Komoot (web, iOS, Android)",
  "Google Earth (Windows, macOS, Linux)",
  "GPX viewers (iOS, Android)",
  "QGIS (Windows, macOS, Linux)",
  "FileViewerHub (online, no install)",
];

export default function GpxViewerPage() {
  return (
    <GeoViewerClient
      viewerName="GPX Viewer"
      fileExtension=".gpx"
      fileFormatName="GPX GPS Exchange Format"
      heroTitle="Free Online GPX Viewer"
      description="Open GPX route and track files directly in your browser. Explore waypoints, distance, elevation and timing data on an interactive map without uploading your GPS file."
      trustBadges={[
        "No signup",
        "Local file processing",
        "Routes stay on your device",
        "Distance and elevation tools",
      ]}
      dropZoneAcceptText="Drop your GPX file here"
      dropZoneSubText="Choose a .gpx file from your device to view GPS tracks, routes, waypoints, distance and elevation locally in your browser."
      dropZoneIcon="upload_file"
      formatsTags={[".GPX", "GPS Exchange Format", "Maps & GPS"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .gpx file above to view GPS tracks, routes, waypoints, distance and elevation privately in your browser."
      ctaButtonText="Choose GPX File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try sample GPX",
        url: "/samples/gpx/sample-hiking-route.gpx",
        filename: "sample-hiking-route.gpx",
        mimeType: "application/gpx+xml",
      }}
    >
      {/* How to open */}
      <section
        id="how-to-open"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            How to open a GPX file
          </h2>
          <div className="space-y-3 text-on-surface-variant text-sm md:text-base leading-relaxed">
            <p>
              1. <strong>Drop or choose</strong> your .gpx file in the upload
              area above, or click "Try sample GPX" to load a demo route.
            </p>
            <p>
              2. The viewer <strong>parses the file locally</strong> in your
              browser - no upload, no signup, no installation.
            </p>
            <p>
              3. Explore the <strong>map</strong> tab to see tracks, routes and
              waypoints. Switch to the <strong>Features</strong> tab for a
              searchable table.
            </p>
            <p>
              4. Check the <strong>Statistics</strong> tab for distance,
              elevation, timing and speed data.
            </p>
            <p>
              5. Use the <strong>Export</strong> menu to convert to GeoJSON, KML
              or CSV if needed.
            </p>
          </div>
        </div>
      </section>

      {/* What is GPX */}
      <section
        id="what-is-gpx"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a GPX file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  GPX (GPS Exchange Format) is a standard XML-based file format
                  for exchanging GPS data between applications and devices.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                It was developed as an open standard so that GPS tracks, routes
                and waypoints can be shared regardless of the software or
                hardware used to create or read them. A GPX file can store three
                main types of data: tracks (a recorded path with many points),
                routes (a planned path with fewer waypoints), and waypoints
                (individual points of interest).
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Each point can include latitude, longitude, elevation and a
                timestamp. GPX files are produced by GPS devices, fitness apps
                and mapping software. Because GPX files record real-world
                movement, they may contain sensitive location data such as home
                addresses, travel routes and exercise patterns.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed mt-4">
                The format is built on XML, which means it is human-readable and can be easily processed by 
                virtually any programming language. Its extensibility allows software developers to include 
                custom data fields - such as heart rate, cadence, and temperature - while remaining fully compatible 
                with standard viewers that will simply ignore unknown extensions.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed mt-4">
                Whether you're sharing a scenic hiking trail with friends, backing up a library of cycling workouts, 
                or importing geolocation data into a GIS application, GPX remains the universal standard that bridges 
                the gap between different geospatial ecosystems.
              </p>
            </div>
            <QuickFacts title="GPX QUICK FACTS" facts={gpxFacts} />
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
            Powerful client-side GPX tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your GPX files inside your browser for
            instant track inspection, elevation analysis and safe export without
            compromising your privacy.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdRoute className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Track and Route Rendering
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Render multiple track segments, routes and waypoints on an
                interactive map with start and finish markers and distance
                calculations.
              </p>
            </div>
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdTerrain className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Elevation Statistics
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Display minimum, maximum, gain and loss elevation when the data
                is available, with timing and average speed calculations.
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
                Export your GPX data to GeoJSON, KML or CSV without uploading
                the original file. The original GPX file is never modified.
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
            What you can inspect in a GPX file
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub lets you safely inspect supported GPX content without
            uploading the file. Not every value is present in every GPX file.
          </p>
          <FeaturesList items={whatYouCanViewItems} />
        </div>
      </section>

      {/* Elevation */}
      <section
        id="elevation"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            GPX elevation data
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            When your GPX file contains elevation data (the{" "}
            <code className="text-primary">&lt;ele&gt;</code> element), the
            viewer calculates and displays:
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5 text-center">
              <p className="text-2xl font-bold text-primary">Min</p>
              <p className="text-sm text-on-surface-variant mt-1">
                Minimum elevation
              </p>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5 text-center">
              <p className="text-2xl font-bold text-primary">Max</p>
              <p className="text-sm text-on-surface-variant mt-1">
                Maximum elevation
              </p>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5 text-center">
              <p className="text-2xl font-bold text-primary">↑</p>
              <p className="text-sm text-on-surface-variant mt-1">
                Total elevation gain
              </p>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5 text-center">
              <p className="text-2xl font-bold text-primary">↓</p>
              <p className="text-sm text-on-surface-variant mt-1">
                Total elevation loss
              </p>
            </div>
          </div>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            If no elevation values are found, the viewer shows:{" "}
            <em>&ldquo;No elevation data was found in this GPX file.&rdquo;</em>{" "}
            It does not invent or estimate missing elevation values.
          </p>
        </div>
      </section>

      {/* Tracks vs routes vs waypoints */}
      <section
        id="tracks-vs-routes"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            GPX tracks vs routes vs waypoints
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Tracks (&lt;trk&gt;)
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Recorded path a GPS device actually followed</li>
                <li>Contains many track points (&lt;trkpt&gt;)</li>
                <li>May include timestamps and elevation</li>
                <li>Can have multiple segments</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Routes (&lt;rte&gt;)
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Planned path made of route points (&lt;rtept&gt;)</li>
                <li>Represents intended navigation</li>
                <li>Typically fewer points than tracks</li>
                <li>Used for turn-by-turn directions</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                Waypoints (&lt;wpt&gt;)
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Individual points of interest</li>
                <li>Trailheads, viewpoints, campsites</li>
                <li>Each has a name and coordinates</li>
                <li>Optional description and symbol</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* GPX vs KML */}
      <section
        id="gpx-vs-kml"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            GPX versus KML
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                GPX
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>GPS tracks, routes and waypoints</li>
                <li>Points and lines (tracks/routes)</li>
                <li>Built-in &lt;ele&gt; elevation element</li>
                <li>Built-in &lt;time&gt; timestamp element</li>
                <li>Limited styles (symbols only)</li>
              </ul>
            </div>
            <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-5">
              <h3 className="text-base font-semibold text-on-surface mb-2">
                KML
              </h3>
              <ul className="text-sm text-on-surface-variant space-y-1 list-disc list-inside">
                <li>Google Earth placemarks, paths, polygons</li>
                <li>Points, lines, polygons and 3D</li>
                <li>Optional coordinate Z value</li>
                <li>TimeStamp / TimeSpan elements</li>
                <li>Rich styles (colors, icons, labels)</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Without Garmin */}
      <section
        id="without-garmin"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open GPX without Garmin or a fitness app
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You can inspect supported GPX files without installing or opening
            Garmin BaseCamp, Strava, Komoot or any other desktop or mobile app.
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
            Programs that open GPX files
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
            Is it safe to open a GPX file online?
          </h2>
          <SecurityNote
            title="GPX safety"
            text="The GPX file is processed in browser memory. The file is not uploaded for standard viewing. Coordinates are not sent to a server. Embedded scripts are not executed. Remote linked resources are blocked by default. Online map tiles may come from a third-party provider when an online basemap is enabled. A blank/private basemap mode avoids external tile requests."
          />
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-xs text-on-surface-variant">
              <MdShield className="inline text-yellow-400 mr-1" />
              GPX files may contain home addresses, travel routes, workplace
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
