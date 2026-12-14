import HeicViewerClient from "@/components/viewers/HeicViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdLayers, MdSearch, MdShield } from "react-icons/md";

export const metadata = {
  title: { absolute: "Free HEIC Viewer - Open iPhone Photos | FileViewerHub" },
  description:
    "Open, view, and convert iPhone HEIC photos privately in your browser. View EXIF metadata and save HEIC as JPEG or PNG with no server uploads required.",
  alternates: {
    canonical: "https://fileviewerhub.com/heic-viewer",
  },
  openGraph: {
    title: "Free HEIC Viewer - Open iPhone Photos | FileViewerHub",
    description:
      "Open, view, and convert iPhone HEIC photos privately in your browser. View EXIF metadata and save HEIC as JPEG or PNG with no server uploads required.",
    url: "https://fileviewerhub.com/heic-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online HEIC viewer displaying Apple photo content in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free HEIC Viewer – Open iPhone Photos | FileViewerHub",
    description:
      "Open, view, and convert iPhone HEIC photos privately in your browser. View EXIF metadata and save HEIC as JPEG or PNG with no server uploads required.",
    images: ["https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp"],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Drop your file",
    body: "Drag and drop your .heic or .heif image file into the upload zone to initialize browser-side decoding.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "See it instantly",
    body: "Inspect your high-resolution photograph preview, original aspect ratios, and view detailed EXIF metadata details.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Export or move on",
    body: "Download your decoded photo as a universally compatible JPEG or PNG file directly to your device.",
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
  },
];

const faqs: FaqItem[] = [
  {
    question: "Why does Apple use the HEIC format instead of JPEG?",
    answer: "Apple introduced HEIC (High Efficiency Image Container) with iOS 11. It uses High Efficiency Video Coding (HEVC / H.265) compression, which halves image file sizes compared to standard JPEGs of similar quality, saving storage space on mobile devices.",
  },
  {
    question: "Why won't HEIC photos open natively on my Windows PC?",
    answer: "Windows and older operating systems do not ship with the required HEIF image extension or HEVC video codecs installed out-of-the-box. Opening them natively requires downloading paid extensions from the Microsoft Store.",
  },
  {
    question: "How can I open iPhone .heic files without installing codecs?",
    answer: "You can drag and drop your .heic or .heif images directly into our in-browser viewer. FileViewerHub decodes the container locally in your web browser sandbox, letting you preview the photo instantly without installing any software.",
  },
  {
    question: "Can I convert HEIC photos to JPEG or PNG using this tool?",
    answer: "Yes. Once you drag your HEIC photo into our client-side viewer, it is automatically decoded into raw image pixels in memory. You can select the export formats (JPEG or PNG) to save a universally compatible image back to your computer.",
  },
  {
    question: "Does the viewer extract embedded EXIF metadata from photographs?",
    answer: "Yes. Our local parser reads the image container structure, extracting and displaying embedded EXIF metadata, including camera model details, focal ratios, timestamps, capture resolution, and GPS geolocation coordinates.",
  },
  {
    question: "Is my private photo collection secure from being uploaded online?",
    answer: "Yes, completely. Unlike server-side converters, FileViewerHub processes and decodes your HEIC files entirely client-side using JavaScript. Your personal photos, metadata, and locations never travel over the network.",
  },
  {
    question: "Does this tool support Apple Live Photos still frame previews?",
    answer: "Yes. The viewer extracts and displays the primary high-resolution still frame target from Apple Live Photo HEIC containers, allowing you to preview the main image asset easily.",
  },
  {
    question: "Can I batch preview or convert multiple HEIC files at once?",
    answer: "Our viewer is optimized for quick single-file inspections and conversions. To view or convert multiple HEIC photos, simply drop them sequentially into the uploader area to preview and save each one.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-heic", label: "What is HEIC" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "without-apple", label: "Without Apple Device" },
  { id: "view-sample", label: "Sample file" },
  { id: "programs", label: "Programs" },
  { id: "heic-vs-jpeg", label: "Compare" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" }
];

const heicFacts = [
  { dt: "Extension", dd: ".heic, .heif" },
  { dt: "Full name", dd: "High Efficiency Image Container" },
  { dt: "Category", dd: "Raster Image" },
  { dt: "Developer", dd: "MPEG Group (adopted by Apple)" },
  { dt: "Mime type", dd: "image/heic, image/heif" },
  { dt: "Encoding", dd: "HEVC (H.265) Video Codec" },
  { dt: "Related", dd: "JPEG, PNG, WebP, AVIF" }
];

const whatYouCanViewItems = [
  "High resolution photograph previews",
  "Original aspect ratios and colors",
  "Converted high-quality JPEG/PNG image assets",
  "Image metadata summary stats"
];

const programs = [
  "Apple Photos (macOS & iOS)",
  "Windows Photos (requires paid HEIF extension)",
  "Adobe Photoshop",
  "GIMP (with HEIF plugin)",
  "FileViewerHub (online, no install)"
];

export default function HeicViewerPage() {
  return (
    <HeicViewerClient
      viewerName="HEIC Viewer"
      fileExtension=".heic,.heif"
      fileFormatName="HEIC Image"
      heroTitle="Free Online HEIC Viewer"
      description="Open, view, and convert iPhone HEIC photos privately in your browser. View EXIF metadata and save HEIC as JPEG or PNG with no server uploads required."
      trustBadges={["No signup", "Local processing", "Files stay local", "HEIC support built in"]}
      dropZoneAcceptText="Drop your HEIC or HEIF file here"
      dropZoneSubText="or choose a .heic/.heif photo from your device"
      dropZoneIcon="image"
      formatsTags={[".HEIC", "HEIF", "iPhone Photo"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .heic or .heif file above to convert and view the photo privately in your browser."
      ctaButtonText="Open HEIC Photo"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample HEIC",
        url: "/samples/heic/sample-photo.heic",
        filename: "sample-photo.heic",
        mimeType: "image/heic"
      }}
    >
      {/* What is a HEIC file? */}
      <section id="what-is-heic" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a HEIC file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A HEIC file (High Efficiency Image Container) is a modern raster image file format standard adopted by Apple for saving photographs on iOS and macOS devices.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                HEIC images are encoded using High Efficiency Video Coding (HEVC / H.265), allowing iPhone photos to be compressed to half the size of standard JPEG files without sacrificing visual quality.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Because HEIC is a proprietary container design, it is not natively supported on legacy Windows PCs, older versions of macOS, or some web browsers. Our online HEIC viewer resolves this by instantly converting and displaying .heic files locally.
              </p>
            </div>
            <QuickFacts title="HEIC FILE – QUICK FACTS" facts={heicFacts} />
          </div>
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section id="features" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful Client-Side HEIC Tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub processes your Apple HEIC photo files inside your browser for instant viewing, metadata extraction, and safe JPEG/PNG export without compromising your privacy.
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
                Instant In-Browser Decoding
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Avoid purchasing Microsoft Store extensions or installing third-party codecs. Our client-side decoder converts and renders Apple's HEIC format directly in your browser, enabling instant previewing on Windows, Chromebooks, and Linux devices in milliseconds.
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
                EXIF Metadata Inspection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Every HEIC photo captures valuable metadata under the hood. Our tool extracts and parses embedded EXIF records, allowing you to view camera hardware models, exposure durations, lens apertures, capture timestamps, and GPS coordinates.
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
                Privately Convert to JPEG or PNG
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Need to upload your photo to a website that only accepts standard formats? Click to convert and save your HEIC image as a high-quality JPEG or PNG. The entire conversion happens locally, ensuring your private photos are never sent to external servers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can View */}
      <section id="what-you-can-view" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What you can view inside a HEIC file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Some complex multi-frame containers, bursts, live photos, or heavily encrypted assets might only display the main target display framework. FileViewerHub processes file pixels entirely inside local memory boundaries.
          </p>
        </div>
      </section>

      {/* Open HEIC files without Apple Device */}
      <section id="without-apple" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Open HEIC files without Apple device
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            You do not need an iPhone, iPad, or Mac to open a supported HEIC file. FileViewerHub works directly in your web browser, which makes it fully functional on Windows, macOS, Linux, Chromebooks, and mobile browsers.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            This is extremely useful when Apple users share high-efficiency format images with PC users who do not have standard codecs installed.
          </p>
        </div>
      </section>

      {/* What programs open HEIC files? */}
      <section id="programs" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What programs open HEIC files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            HEIC photos are native to Apple systems, but can be viewed using various options on other platforms:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            While native software support can require paid extensions or codecs on Windows, FileViewerHub offers a free, secure, in-browser solution.
          </p>
        </div>
      </section>

      {/* HEIC vs JPEG: what's the difference? */}
      <section id="heic-vs-jpeg" className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            HEIC vs JPEG: what’s the difference?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Although JPEG has been the web standard for decades, HEIC offers several key advantages for modern mobile devices:
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>Storage Compression:</strong> HEIC images are typically 50% smaller in file size than their JPEG equivalent, without losing visual quality.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>Advanced Features:</strong> HEIC supports 16-bit color depth (compared to JPEG's 8-bit), transparency channels, and saving burst photo sequences in a single container.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            <strong>Universal Support:</strong> JPEG works natively out-of-the-box on virtually every computer, operating system, and website, whereas HEIC often requires conversion before general use.
          </p>
        </div>
      </section>

      {/* Is it safe to open HEIC files online? */}
      <section id="is-safe" className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open HEIC files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Personal photographs contain metadata, GPS tags, and private moments. Unlike remote converters that require you to upload files to their servers, FileViewerHub processes everything client-side.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Your image data never leaves your computer, ensuring complete privacy and absolute security for your files.
          </p>
          <SecurityNote
            text="Photos contain EXIF metadata which can store location coordinates, camera models, and timestamp data. Always use local, client-side tools to inspect private photographs."
          />
        </div>
      </section>
    </HeicViewerClient>
  );
}

