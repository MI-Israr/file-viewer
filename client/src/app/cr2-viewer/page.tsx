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
      "Free CR2 Viewer & JPG Converter - Open Canon RAW | FileViewerHub",
  },
  description:
    "Open CR2 files privately in your browser, inspect metadata, preview images, and export JPG files. View Canon RAW photos without installing software.",
  alternates: {
    canonical: "https://fileviewerhub.com/cr2-viewer",
  },
  openGraph: {
    title: "Free CR2 Viewer & JPG Converter - Open Canon RAW | FileViewerHub",
    description:
      "Open CR2 files privately in your browser, inspect metadata, preview images, and export JPG files. View Canon RAW photos without installing software.",
    url: "https://fileviewerhub.com/cr2-viewer",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "Online CR2 viewer displaying a Canon RAW photo in the browser",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free CR2 Viewer & JPG Converter – Open Canon RAW | FileViewerHub",
    description:
      "Open CR2 files privately in your browser, inspect metadata, preview images, and export JPG files. View Canon RAW photos without installing software.",
    images: [
      "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp",
    ],
  },
};

const steps: StepItem[] = [
  {
    num: 1,
    title: "Select or drop your CR2",
    body: "Drag and drop your Canon .cr2 RAW file into the upload zone. The file is validated locally before any processing begins.",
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
        <path d="M14.5 4h-5L2 20h5" />
        <path d="M4 14h6" />
        <circle cx="17" cy="18" r="4" />
        <path d="M17 16.5v3" />
        <path d="M15.5 18h3" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "Processed locally",
    body: "Your CR2 is decoded entirely inside your browser. Camera metadata is extracted and the embedded preview is read for a fast first look.",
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
    body: "Render the full RAW image and save a JPG copy directly to your device — no uploads, no accounts, no watermarks.",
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
    question: "What is a CR2 file?",
    answer:
      "CR2 (Canon RAW version 2) is Canon's proprietary RAW image format used by many Canon digital cameras, including EOS DSLR and mirrorless models. A CR2 file stores largely unprocessed sensor data alongside camera metadata and, in most cases, an embedded JPEG preview. Because the sensor data is not a finished image, operating systems and standard image viewers often cannot open CR2 files directly.",
  },
  {
    question: "Why won't my CR2 files open on Windows or in my browser?",
    answer:
      "RAW formats like CR2 require a demosaicing engine that understands Canon's sensor layout and color profiles. Windows and most browsers only ship decoders for finished formats such as JPEG and PNG, so a CR2 typically needs Canon's own software, a RAW-capable editor, or a codec pack. FileViewerHub decodes CR2 locally in your browser, so no installation is required.",
  },
  {
    question: "How do I open a CR2 file online?",
    answer:
      "Drag and drop your .cr2 file into the viewer at the top of this page. The file is validated, decoded, and displayed entirely inside your browser. You can inspect camera metadata and export a JPG copy without uploading the photo anywhere.",
  },
  {
    question: "Can I convert CR2 to JPG with this tool?",
    answer:
      "Yes. The viewer can fully decode the RAW sensor data — including demosaicing, white balance, and orientation — and export the result as a JPG saved directly to your device. If a specific file cannot be fully decoded but contains an embedded camera preview, you can still download that preview, and the viewer clearly labels it as an embedded preview rather than a full RAW conversion.",
  },
  {
    question:
      "What is the difference between the embedded preview and a full RAW render?",
    answer:
      "Most CR2 files contain a ready-made JPEG preview generated by the camera. It loads almost instantly but is usually smaller than the RAW sensor data. A full RAW render decodes the actual sensor pixels, which produces the maximum available resolution and detail. The viewer shows both dimension sets so you always know which one you are looking at.",
  },
  {
    question: "What metadata does a CR2 viewer show?",
    answer:
      "The viewer extracts useful EXIF-style fields recorded by the camera, including the camera make and model, lens, ISO, exposure time, aperture, focal length, capture date, orientation, and bit depth. Metadata is treated as untrusted input and is displayed locally — it is never sent to analytics or remote services.",
  },
  {
    question: "Is my privacy protected when opening CR2 files online?",
    answer:
      "Yes. Supported CR2 files are processed locally in your browser for viewing and conversion. File contents are not uploaded to FileViewerHub servers. Normal website requests for assets, analytics, and diagnostics still occur, but your photo data, metadata, and GPS information stay on your device.",
  },
  {
    question: "Does the CR2 viewer support every Canon camera?",
    answer:
      "The viewer uses a widely used RAW decoding engine that supports a broad range of Canon cameras, but we do not claim support for every Canon model ever released. If a specific file uses an unsupported variant, the viewer shows a clear message instead of a technical error.",
  },
];

const stickySections = [
  { id: "how-to-open", label: "How to open" },
  { id: "what-is-cr2", label: "What is CR2" },
  { id: "features", label: "Features" },
  { id: "what-you-can-view", label: "What you can view" },
  { id: "programs", label: "Programs" },
  { id: "is-safe", label: "Is it safe" },
  { id: "faq", label: "FAQ" },
];

const cr2Facts = [
  { dt: "Extension", dd: ".cr2" },
  { dt: "Full name", dd: "Canon RAW version 2" },
  { dt: "Category", dd: "Camera RAW Image" },
  { dt: "Developer", dd: "Canon" },
  { dt: "Structure", dd: "TIFF-based Canon RAW format" },
  {
    dt: "Typical data",
    dd: "RAW sensor data + camera metadata + embedded preview where present",
  },
  { dt: "Related", dd: "JPEG, TIFF, DNG" },
];

const whatYouCanViewItems = [
  "Fast embedded photo previews straight from the camera",
  "Full RAW renders decoded from the sensor data",
  "Camera make, model, and lens information",
  "ISO, exposure time, aperture, and focal length",
  "Capture date, orientation, and bit depth",
  "Embedded preview dimensions versus full RAW dimensions",
];

const programs = [
  "Canon Digital Photo Professional",
  "Adobe Photoshop / Camera Raw",
  "Adobe Lightroom",
  "Compatible RAW photo editors",
  "FileViewerHub (online, no install)",
];

export default function Cr2ViewerPage() {
  return (
    <RawViewerClient
      viewerName="CR2 Viewer"
      fileExtension=".cr2"
      fileFormatName="CR2 Image"
      heroTitle="Free Online CR2 Viewer and JPG Converter"
      description="Open CR2 files privately in your browser, inspect metadata, preview images, and export JPG files. View Canon RAW photos without installing software."
      trustBadges={[
        "No signup",
        "Local processing",
        "Files stay local",
        "RAW decoding built in",
      ]}
      dropZoneAcceptText="Drop your Canon CR2 file here"
      dropZoneSubText="or choose a .cr2 RAW photo from your device"
      dropZoneIcon="upload_file"
      formatsTags={[".CR2", "Canon RAW", "RAW Photo"]}
      howItWorksSteps={steps}
      faqs={faqs}
      ctaText="Drop your .cr2 file above to preview the photo, inspect camera metadata, and export a JPG privately in your browser."
      ctaButtonText="Open CR2 Photo"
      stickySections={stickySections}
      sampleFile={{
        label: "Try Sample CR2 Photo",
        url: "/samples/cr2/sample-photo.cr2",
        filename: "sample-photo.cr2",
      }}
    >
      {/* What is a CR2 file? */}
      <section
        id="what-is-cr2"
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            What is a CR2 file?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-primary/5 border-l-4 border-primary rounded-r-xl p-5 md:p-6">
                <p className="text-on-surface font-medium text-base md:text-lg leading-relaxed m-0">
                  A CR2 file is Canon&rsquo;s RAW image format, used by many
                  Canon digital cameras to store largely unprocessed sensor data
                  captured at the moment the shutter was released.
                </p>
              </div>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Unlike finished formats such as JPEG, a CR2 file keeps the
                original sensor readings together with camera metadata such as
                white balance, exposure settings, and lens information.
                Photographers use RAW files because they retain far more editing
                headroom than compressed images.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                CR2 files are TIFF-based containers that typically bundle three
                things: the RAW sensor data, camera metadata, and an embedded
                JPEG preview the camera generates for quick viewing. Because the
                sensor data is not a finished image, operating systems and
                everyday image viewers usually cannot open CR2 files without
                additional software.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                The embedded preview is convenient but is usually smaller than
                the full RAW data. A true RAW conversion decodes the sensor
                pixels themselves — which is what this viewer does when you
                request a full render or a JPG export.
              </p>
            </div>
            <QuickFacts title="CR2 FILE – QUICK FACTS" facts={cr2Facts} />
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
            Powerful client-side CR2 tools
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            FileViewerHub decodes your Canon RAW files inside your browser for
            instant previews, detailed metadata inspection, and private JPG
            export.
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
                Most CR2 files contain a camera-generated JPEG preview. The
                viewer extracts it first so your photo appears in seconds, then
                clearly shows how the preview dimensions compare with the full
                RAW sensor dimensions.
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
                sensor data — demosaicing, white balancing, and applying
                orientation — to produce a full-resolution image rendered from
                the RAW file, not just the embedded thumbnail.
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
                aperture, focal length, capture date, orientation, and bit depth
                recorded inside the file — all parsed locally and never
                uploaded.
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
            What you can view inside a CR2 file
          </h2>
          <FeaturesList items={whatYouCanViewItems} />
          <p className="text-on-surface-variant text-xs mt-6 opacity-80 italic">
            Some CR2 variants from specific camera models may not be fully
            decodable in the browser. When that happens, the viewer shows the
            embedded preview where available and clearly labels it, rather than
            claiming a full RAW conversion.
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
            What programs open CR2 files?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Canon RAW files are supported by Canon&rsquo;s own software and most
            professional photo editors:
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
        className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10"
      >
        <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-4">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
            Is it safe to open CR2 files online?
          </h2>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            RAW photos can contain identifying metadata, including camera serial
            numbers, owner names, and in some cases GPS coordinates of where the
            photo was taken. Uploading them to a remote converter means trusting
            a third party with all of that.
          </p>
          <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
            Supported CR2 files are processed locally in your browser for
            viewing and conversion. File contents are not uploaded to
            FileViewerHub servers, and metadata values are never sent to
            analytics or remote services.
          </p>
          <SecurityNote text="CR2 photos can embed GPS coordinates and identifying camera metadata. Always use local, client-side tools to inspect private photographs, and be careful about which files you open from sources you do not trust." />
        </div>
      </section>
    </RawViewerClient>
  );
}
