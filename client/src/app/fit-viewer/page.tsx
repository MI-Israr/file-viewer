import FitViewerClient from "@/components/viewers/FitViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import SecurityNote from "@/components/shared/SecurityNote";

export const metadata = {
  title: {
    absolute:
      "Free FIT File Viewer – Open Garmin FIT Activity Files Online | FileViewerHub",
  },
  description:
    "Open Garmin FIT activity files online. Inspect sessions, laps, records, GPS routes, elevation, heart rate, speed, cadence and power data privately in your browser.",
  alternates: {
    canonical: "https://fileviewerhub.com/fit-viewer",
  },
  openGraph: {
    title:
      "Free FIT File Viewer – Open Garmin FIT Activity Files Online | FileViewerHub",
    description:
      "Open Garmin FIT activity files online. Inspect sessions, laps, records, GPS routes, elevation, heart rate, speed, cadence and power data privately in your browser.",
    url: "https://fileviewerhub.com/fit-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online FIT File Viewer displaying Garmin activity data, GPS route and charts in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Free FIT File Viewer – Open Garmin FIT Activity Files Online | FileViewerHub",
    description:
      "Open Garmin FIT activity files online. Inspect sessions, laps, records, GPS routes, elevation, heart rate, speed, cadence and power data privately in your browser.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your FIT file",
    body: "Drag and drop a .fit file into the upload area or choose one from your device.",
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
    title: "Inspect the activity",
    body: "Review sessions, laps, records, GPS route, elevation, heart rate, speed, cadence and power data in a browser-based workspace.",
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
        <path d="M3 12h4l2-5 4 14 2-9h6" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Analyze charts and route",
    body: "View elevation, heart rate, speed and power charts. Inspect the GPS route on a local SVG map without sending coordinates to any external service.",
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
    question: "What is a FIT file?",
    answer:
      "A FIT file (Flexible and Interoperable Data Transfer) is a binary file format developed by Garmin for storing fitness and activity data. FIT files are produced by Garmin watches, bike computers, fitness equipment and other ANT+ devices. They can contain activity sessions, laps, records, GPS coordinates, heart rate, speed, cadence, power, elevation and device information.",
  },
  {
    question: "How can I open a FIT file online?",
    answer:
      'Drop your .fit file into the FileViewerHub upload area or click "Open FIT File". The viewer parses the file locally in your browser and displays activity summary, sessions, laps, records, GPS route and charts. You can also try a sample FIT file without uploading anything.',
  },
  {
    question: "Does FileViewerHub upload my FIT file?",
    answer:
      "No. All parsing happens locally inside your browser using a Web Worker. Your FIT file contents, GPS coordinates, activity records and health metrics are never sent to a server, never stored in analytics, and are cleared from memory when you reset the viewer or leave the page.",
  },
  {
    question: "Is a FIT file the same as a FITS file?",
    answer:
      "No. A FIT file is a Garmin fitness data format. A FITS file is a Flexible Image Transport System file used in astronomy. They are completely unrelated formats that happen to have similar names. FileViewerHub's FIT Viewer is for Garmin/ANT+ fitness files, not astronomical FITS images.",
  },
  {
    question: "What data can a FIT file contain?",
    answer:
      "A FIT activity file can contain sessions, laps, records (track points), events, device information, GPS coordinates, timestamps, heart rate, cadence, speed, distance, power, altitude/elevation, temperature, calories, ascent/descent and developer-defined custom fields.",
  },
  {
    question: "Can I view the GPS route from a FIT file?",
    answer:
      "Yes. If the FIT file contains GPS coordinates in its record messages, the viewer renders the route as a local SVG polyline with start and finish markers. GPS coordinates are not sent to any third-party mapping API.",
  },
  {
    question: "Can I inspect individual records (track points)?",
    answer:
      "Yes. The Records tab shows individual track points with timestamp, latitude, longitude, altitude, distance, speed, heart rate, cadence, power and temperature. Records are paginated to keep the viewer responsive with long activities containing thousands of track points.",
  },
  {
    question: "What charts are available?",
    answer:
      "The viewer generates charts for elevation, heart rate, speed, cadence, power and temperature when the corresponding data exists in the record messages. Charts are downsampled for responsive rendering while the original data is preserved in the Records tab.",
  },
  {
    question: "Does the viewer support developer fields?",
    answer:
      "Yes. FIT files can contain developer-defined custom data fields. The viewer preserves these fields and displays them in the Overview tab. Unknown or custom fields do not break the parsing process.",
  },
  {
    question: "Can I open large FIT files on mobile?",
    answer:
      "The viewer uses a Web Worker and paginated rendering to handle large files, but browser memory limits apply on all devices. FIT files from long activities can contain many record messages. If a file is too large for available memory, the viewer shows a helpful message instead of crashing.",
  },
  {
    question: "Which devices produce FIT files?",
    answer:
      "FIT files are produced by a wide range of Garmin devices including Forerunner, Fenix, Edge, Vivoactive and other GPS watches and bike computers. Other brands that use the ANT+ FIT format may also produce compatible files. The viewer does not claim compatibility with every device variant.",
  },
  {
    question: "Are FIT timestamps shown in UTC or local time?",
    answer:
      "FIT timestamps are stored as UTC. The viewer displays them using your browser's local timezone for convenience. The original UTC values are preserved in the normalized data.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-fit", label: "What is FIT" },
  { id: "features", label: "Features" },
  { id: "what-you-can-inspect", label: "What you can inspect" },
  { id: "view-sample", label: "Sample file" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const fitFacts = [
  { dt: "Extension", dd: ".fit" },
  { dt: "Full name", dd: "Flexible and Interoperable Data Transfer" },
  { dt: "Developer", dd: "Garmin" },
  { dt: "Category", dd: "Fitness & Activity / GPS" },
  {
    dt: "Structure",
    dd: "Binary format with file header, definition and data messages",
  },
  {
    dt: "Common data",
    dd: "Sessions, laps, records, GPS, heart rate, speed, cadence, power",
  },
  {
    dt: "Common uses",
    dd: "Activity tracking, fitness data export, GPS route recording",
  },
  {
    dt: "Produced by",
    dd: "Garmin watches, bike computers and ANT+ fitness devices",
  },
  {
    dt: "Processing",
    dd: "Read-only local inspection in FileViewerHub",
  },
];

const whatYouCanInspectItems = [
  "Activity type / sport",
  "Session summaries",
  "Lap details",
  "Individual records (track points)",
  "GPS coordinates and route",
  "Elevation / altitude",
  "Heart rate",
  "Speed",
  "Cadence",
  "Power",
  "Temperature",
  "Distance",
  "Calories",
  "Ascent and descent",
  "Start and end timestamps",
  "Duration and elapsed time",
  "Device information",
  "Manufacturer and product",
  "Software and hardware versions",
  "Developer-defined fields",
  "Protocol and profile versions",
  "Battery status",
  "Events",
  "Normalized power",
];

export default function FitViewerPage() {
  return (
    <FitViewerClient
      viewerName="FIT Viewer"
      fileExtension=".fit"
      fileFormatName="FIT Activity File"
      heroTitle="Free Online FIT File Viewer"
      description="Open and inspect Garmin FIT activity files privately in your browser. View sessions, laps, records, GPS routes, elevation, heart rate, speed, cadence and power data without uploading the file."
      trustBadges={[
        "No signup",
        "Local browser processing",
        "FIT files stay on your device",
        "GPS route rendered locally",
      ]}
      dropZoneAcceptText="Drop your FIT file here"
      dropZoneSubText="Choose a .fit activity file from your Garmin device to inspect sessions, laps, records, GPS route and charts locally in your browser."
      dropZoneIcon="upload_file"
      formatsTags={[".FIT", "Garmin", "ANT+", "Activity"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .fit file above to inspect activity data, GPS route and charts privately in your browser."
      ctaButtonText="Open FIT File"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample FIT",
        url: "/samples/fit/sample-activity.fit",
        filename: "sample-activity.fit",
        mimeType: "application/vnd.garmin.fit",
      }}
    >
      {/* What is a FIT file? */}
      <section
        id="what-is-fit"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a FIT file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  FIT stands for Flexible and Interoperable Data Transfer. It is
                  a binary file format developed by Garmin for storing fitness
                  and activity data from GPS watches, bike computers and other
                  ANT+ devices.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A FIT file can contain activity sessions, laps, records (track
                points), events, device information, GPS coordinates,
                timestamps, heart rate, cadence, speed, distance, power,
                altitude, temperature and developer-defined custom fields. The
                format is used across the Garmin ecosystem and by other brands
                that support the ANT+ standard.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FIT files are compact binary files, which makes them efficient
                for devices with limited storage. However, the binary format
                means they cannot be opened with a text editor — a dedicated
                parser is needed to read the structured activity data.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                A FIT file is not the same as a FITS file. FITS (Flexible Image
                Transport System) is an astronomical data format. Despite the
                similar names, the two formats are completely unrelated.
                FileViewerHub&apos;s FIT Viewer is designed for Garmin fitness
                files, not astronomical images.
              </p>
            </div>
            <QuickFacts title="FIT QUICK FACTS" facts={fitFacts} />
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
            Powerful client-side FIT inspection
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your FIT files inside your browser for
            instant activity inspection, route visualization and chart analysis
            without compromising your privacy.
          </p>
          <FeaturesList
            items={[
              "Parse FIT binary files locally with a Web Worker",
              "View activity summary with sport, duration, distance and calories",
              "Inspect sessions, laps and individual records",
              "Render GPS route as a local SVG polyline with start and finish markers",
              "Generate elevation, heart rate, speed, cadence, power and temperature charts",
              "View device information including manufacturer, product and versions",
              "Support for developer-defined custom fields",
              "Paginated record table for long activities",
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            {whatYouCanInspectItems.map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-2 px-3 py-2 bg-surface-container-lowest border border-outline-variant/20 rounded-lg"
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
                <span className="text-xs md:text-sm text-on-surface-variant">
                  {item}
                </span>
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
        <div className="max-w-[1120px] mx-auto px-3 md:px-8">
          <SecurityNote text="Supported files are processed locally in the browser, helping users inspect their files without uploading the contents to FileViewerHub servers. Your FIT file, GPS coordinates, activity records and health metrics never leave your device." />
        </div>
      </section>
    </FitViewerClient>
  );
}
