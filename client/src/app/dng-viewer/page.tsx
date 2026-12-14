import RawViewerClient from "@/components/raw/RawViewerClient";
import { StepItem, FaqItem } from "@/components/shared/ViewerPageLayout";
import QuickFacts from "@/components/shared/QuickFacts";
import FeaturesList from "@/components/shared/FeaturesList";
import ProgramsList from "@/components/shared/ProgramsList";
import SecurityNote from "@/components/shared/SecurityNote";

import { MdCameraAlt, MdSearch, MdImage } from "react-icons/md";

export const metadata = {
  title: {
    absolute:
      "Free DNG Viewer & JPG Converter - Open Digital Negative | FileViewerHub",
  },
  description:
    "Open DNG RAW image files privately in your browser, inspect photo metadata, preview images, and export JPG files. View Digital Negative photos without installing software.",
  alternates: {
    canonical: "https://fileviewerhub.com/dng-viewer",
  },
  openGraph: {
    title:
      "Free DNG Viewer & JPG Converter - Open Digital Negative | FileViewerHub",
    description:
      "Open DNG RAW image files privately in your browser, inspect photo metadata, preview images, and export JPG files. View Digital Negative photos without installing software.",
    url: "https://fileviewerhub.com/dng-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online DNG viewer displaying a Digital Negative RAW photo in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Free DNG Viewer & JPG Converter – Open Digital Negative | FileViewerHub",
    description:
      "Open DNG RAW image files privately in your browser, inspect photo metadata, preview images, and export JPG files. View Digital Negative photos without installing software.",
    images: [
      "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
    ],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Select or drop your DNG",
    body: "Drag and drop your .dng Digital Negative file into the upload zone. The file is validated locally before any processing begins.",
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
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "Processed locally",
    body: "Your DNG is decoded entirely inside your browser. Camera metadata is extracted and the embedded preview is read for a fast first look.",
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
    title: "Preview and inspect metadata",
    body: "View your photo, check camera and exposure details, and compare the embedded preview dimensions with the full RAW sensor dimensions.",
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
    title: "Export a JPG if needed",
    body: "Render the full RAW image and save a JPG copy directly to your device - no uploads, no accounts, no watermarks.",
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
    question: "What is a DNG file?",
    answer:
      "DNG (Digital Negative) is a RAW image format originally developed by Adobe as an openly documented alternative to the many proprietary camera RAW formats. A DNG file stores largely unprocessed sensor data together with camera metadata and, in most cases, an embedded preview image. Various cameras, mobile devices, scanners and photo software can create or convert to DNG. Because the sensor data is not a finished image, operating systems and standard image viewers often cannot open DNG files directly.",
  },
  {
    question: "Why won't my DNG files open in normal image apps?",
    answer:
      "DNG is a TIFF/EP-based RAW container, not a finished image format. Displaying it requires a demosaicing engine that understands the sensor layout, color matrices and white balance recorded in the file. Everyday image apps usually ship decoders only for finished formats such as JPEG and PNG, so a DNG typically needs a RAW-capable editor or converter. FileViewerHub decodes DNG locally in your browser, so no installation is required.",
  },
  {
    question: "How do I open a DNG file online?",
    answer:
      "Drag and drop your .dng file into the viewer at the top of this page. The file is validated, decoded, and displayed entirely inside your browser. You can inspect camera metadata and export a JPG copy without uploading the photo anywhere.",
  },
  {
    question: "Can I convert DNG to JPG with this tool?",
    answer:
      "Yes. The viewer can fully decode the RAW sensor data - including demosaicing, white balance, and orientation - and export the result as a JPG saved directly to your device. If a specific file cannot be fully decoded but contains an embedded preview, you can still download that preview, and the viewer clearly labels it as an embedded preview rather than a full RAW conversion.",
  },
  {
    question:
      "What is the difference between the embedded preview and a full RAW render?",
    answer:
      "Many DNG files contain a ready-made preview image generated by the camera or the converting software. It loads almost instantly but is usually smaller than the RAW sensor data. A full RAW render decodes the actual sensor pixels, which produces the maximum available resolution and detail. The viewer shows both dimension sets so you always know which one you are looking at.",
  },
  {
    question: "What is the difference between DNG and CR2?",
    answer:
      "CR2 is Canon's proprietary RAW format used by many Canon cameras, while DNG (Digital Negative) is a format designed as a more openly documented RAW container. Both store largely unprocessed sensor data, and neither is inherently higher quality than the other - image quality depends on the camera, sensor and processing, not the container. Some photographers convert proprietary RAW files into DNG for archival or compatibility reasons; whether a specific conversion is lossless depends on the exact workflow and settings used.",
  },
  {
    question: "What metadata does a DNG viewer show?",
    answer:
      "The viewer extracts useful EXIF-style fields recorded in the file, including the camera make and model, lens, ISO, exposure time, aperture, focal length, capture date, orientation, bit depth, and where reported the DNG version. Metadata is treated as untrusted input and is displayed locally - it is never sent to analytics or remote services.",
  },
  {
    question: "Is my privacy protected when opening DNG files online?",
    answer:
      "Yes. Supported DNG files are processed locally in your browser for viewing and conversion. File contents are not uploaded to FileViewerHub servers. Normal website requests for assets, analytics, and diagnostics still occur, but your photo data, metadata, and GPS information stay on your device.",
  },
  {
    question: "Does the DNG viewer support every camera and DNG variant?",
    answer:
      "The viewer uses a widely used RAW decoding engine that supports a broad range of DNG files, but we do not claim support for every DNG variant ever created. DNG files can use different compressions and structures depending on the creating device or software. If a specific file uses an unsupported variant, the viewer shows a clear message instead of a technical error.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-dng", label: "What is DNG" },
  { id: "dng-vs-cr2", label: "DNG vs CR2" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const dngFacts = [
  { dt: "Extension", dd: ".dng" },
  { dt: "Full name", dd: "Digital Negative" },
  { dt: "Category", dd: "Camera RAW Image" },
  { dt: "Developer / Origin", dd: "Adobe" },
  { dt: "Structure", dd: "TIFF/EP-based RAW format" },
  {
    dt: "May contain",
    dd: "RAW image data + metadata + embedded previews",
  },
  { dt: "Related", dd: "CR2, TIFF, JPEG" },
];

const whatYouCanViewItems = [
  "Fast embedded photo previews extracted from the DNG file",
  "Full RAW renders decoded from the sensor data",
  "Camera make, model, and lens information",
  "ISO, exposure time, aperture, and focal length",
  "Capture date, orientation, and bit depth",
  "DNG version information where the file records it",
  "Embedded preview dimensions versus full RAW dimensions",
];

const programs = [
  "Adobe Lightroom",
  "Adobe Photoshop / Camera Raw",
  "Adobe DNG Converter",
  "Compatible RAW photo editors",
  "FileViewerHub (online, no install)",
];

export default function DngViewerPage() {
  return (
    <RawViewerClient
      viewerName="DNG Viewer"
      fileExtension=".dng"
      fileFormatName="DNG Image"
      heroTitle="Free Online DNG Viewer and JPG Converter"
      description="Open DNG RAW image files privately in your browser, inspect photo metadata, preview images, and export JPG files. View Digital Negative photos without installing software."
      trustBadges={[
        "No signup",
        "Local processing",
        "Files stay local",
        "RAW decoding built in",
      ]}
      dropZoneAcceptText="Drop your DNG file here"
      dropZoneSubText="or choose a .dng Digital Negative photo from your device"
      dropZoneIcon="upload_file"
      formatsTags={[".DNG", "Digital Negative", "RAW Photo"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .dng file above to preview the photo, inspect camera metadata, and export a JPG privately in your browser."
      ctaButtonText="Open DNG Photo"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample DNG Photo",
        url: "/samples/dng/sample-photo.dng",
        filename: "sample-photo.dng",
      }}
    >
      {/* What is a DNG file? */}
      <section
        id="what-is-dng"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a DNG file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A DNG file is a Digital Negative - an openly documented RAW
                  image format originally developed by Adobe and used by various
                  cameras, mobile devices, scanners and photo software.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Unlike finished formats such as JPEG, a DNG file keeps the
                largely unprocessed sensor readings captured at the moment the
                shutter was released, together with metadata such as white
                balance, exposure settings, color matrices and lens information.
                Photographers use RAW files because they retain far more editing
                headroom than compressed images.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                DNG is a TIFF/EP-based container that typically bundles three
                things: the RAW sensor data, metadata, and an embedded preview
                image for quick viewing. Because the sensor data is not a
                finished image, operating systems and everyday image viewers
                usually cannot open DNG files without additional software.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Not every camera records DNG natively, and not every DNG file is
                identical - files created by different cameras, phones or
                conversion tools can use different compressions and structures.
                The embedded preview is convenient but is usually smaller than
                the full RAW data. A true RAW conversion decodes the sensor
                pixels themselves - which is what this viewer does when you
                request a full render or a JPG export.
              </p>
            </div>
            <QuickFacts title="DNG FILE – QUICK FACTS" facts={dngFacts} />
          </div>
        </div>
      </section>

      {/* DNG vs CR2 */}
      <section
        id="dng-vs-cr2"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            DNG vs CR2
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Both DNG and CR2 are RAW formats that store largely unprocessed
            sensor data, but they were designed with different goals:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-5 md:p-6">
              <h3 className="text-lg font-semibold tracking-tight text-on-surface mb-3">
                CR2 - Canon RAW
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                CR2 (Canon RAW version 2) is Canon&rsquo;s proprietary RAW
                format used by many Canon digital cameras, including EOS DSLR
                and mirrorless models. The format is controlled by Canon, and
                support outside Canon&rsquo;s own software depends on each
                application implementing Canon&rsquo;s layout.
              </p>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-5 md:p-6">
              <h3 className="text-lg font-semibold tracking-tight text-on-surface mb-3">
                DNG - Digital Negative
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                DNG was designed as a more openly documented RAW container. Its
                published specification is why many different tools, devices and
                archival workflows can read and write it. Some cameras and
                phones record DNG directly; other photographers convert
                proprietary RAW files into DNG.
              </p>
            </div>
          </div>
          <p className="text-on-surface-variant text-xs opacity-80 italic">
            Neither format is inherently higher quality than the other - image
            quality depends on the camera, sensor and processing, not the
            container. Whether converting CR2 to DNG is lossless depends on the
            specific conversion workflow and settings used.
          </p>
        </div>
      </section>

      {/* Feature Highlights */}
      <section
        id="features"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Powerful client-side DNG tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub decodes your Digital Negative files inside your
            browser for instant previews, detailed metadata inspection, and
            private JPG export.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                1
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdImage className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Fast embedded previews
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                Many DNG files contain a ready-made preview image. The viewer
                extracts it first so your photo appears in seconds, then clearly
                shows how the preview dimensions compare with the full RAW
                sensor dimensions.
              </p>
            </div>

            <div className="relative py-8 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-sm">
              <span className="absolute top-6 right-6 text-[2.2rem] font-bold leading-none text-on-surface-variant/10 select-none pointer-events-none">
                2
              </span>
              <span className="inline-grid place-items-center w-[52px] h-[52px] rounded-xl bg-primary/10 text-primary mb-4">
                <MdCameraAlt className="text-2xl select-none" />
              </span>
              <h3 className="text-lg md:text-[1.125rem] font-semibold tracking-tight text-on-surface leading-snug">
                Full RAW rendering
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                When you want maximum quality, the viewer decodes the actual
                sensor data - demosaicing, white balancing, and applying
                orientation - to produce a full-resolution image rendered from
                the RAW file, not just the embedded preview.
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
                Camera metadata inspection
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant leading-relaxed">
                See the camera make and model, lens, ISO, exposure time,
                aperture, focal length, capture date, orientation, bit depth and
                DNG version recorded inside the file - all parsed locally and
                never uploaded.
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
            What you can view inside a DNG file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Some DNG variants from specific devices or conversion tools may not
            be fully decodable in the browser. When that happens, the viewer
            shows the embedded preview where available and clearly labels it,
            rather than claiming a full RAW conversion.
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
            What programs open DNG files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Digital Negative files are supported by Adobe&rsquo;s photo tools
            and most professional RAW editors:
          </p>
          <ProgramsList programs={programs} />
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            While desktop editors require installation and often a license,
            FileViewerHub offers a free, private, in-browser alternative for
            quick viewing, inspection, and JPG export.
          </p>
        </div>
      </section>

      {/* Is it safe */}
      <section
        id="is-safe"
        className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open DNG files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            RAW photos can contain identifying metadata, including camera serial
            numbers, owner names, and in some cases GPS coordinates of where the
            photo was taken. Uploading them to a remote converter means trusting
            a third party with all of that.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Supported DNG files are processed locally in your browser for
            viewing and conversion. File contents are not uploaded to
            FileViewerHub servers, and metadata values are never sent to
            analytics or remote services.
          </p>
          <SecurityNote text="DNG photos can embed GPS coordinates and identifying camera metadata. Always use local, client-side tools to inspect private photographs, and be careful about which files you open from sources you do not trust." />
        </div>
      </section>
    </RawViewerClient>
  );
}
