import type { Metadata } from "next";
import Link from "next/link";
import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";
import { getCategoryById, getViewersByCategory } from "@/config/viewerRegistry";
import {
  MdChevronRight,
  MdArrowForward,
  MdShield,
  MdLock,
  MdDevices,
  MdCloudOff,
  MdFolder,
  MdPerson,
  MdMail,
} from "react-icons/md";

export const metadata: Metadata = {
  title: "About FileViewerHub - Browser-Based File Viewers",
  description:
    "Learn about FileViewerHub, how its browser-based file viewers work, how supported files are processed and how the website is developed and tested.",
  alternates: {
    canonical: "https://fileviewerhub.com/about",
  },
  openGraph: {
    title: "About FileViewerHub",
    description:
      "Learn how FileViewerHub builds and tests privacy-conscious browser-based tools for opening supported file formats.",
    url: "https://fileviewerhub.com/about",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "FileViewerHub",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About FileViewerHub",
    description:
      "Learn how FileViewerHub builds and tests privacy-conscious browser-based tools for opening supported file formats.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

// Developer information — configurable values.
// When the real developer name is supplied, set DEVELOPER_NAME and optional
// public profile URLs below. Until then the page uses neutral wording and
// no Person entity is emitted in the structured data.
const DEVELOPER_NAME = "Muhammad Israr"; // e.g. "Jane Doe"
const DEVELOPER_ROLE = "Developer & Technical Maintainer";
const DEVELOPER_LINKS: { label: string; url: string }[] = [
  // Only add real, public profile URLs here.
  // { label: "LinkedIn", url: "https://www.linkedin.com/in/..." },
  // { label: "GitHub", url: "https://github.com/..." },
  // { label: "Portfolio", url: "https://..." },
  // { label: "Fiverr", url: "https://www.fiverr.com/..." },
];

const hasDeveloperName = DEVELOPER_NAME.trim().length > 0;

function getCategoryTools(categoryId: string) {
  const cat = getCategoryById(categoryId);
  const viewers = getViewersByCategory(categoryId);
  return {
    name: cat?.label ?? categoryId,
    tools: viewers.map((v) => ({ title: v.name, path: v.slug })),
  };
}

const categoryGroups: {
  heading: string;
  categories: { name: string; tools: { title: string; path: string }[] }[];
}[] = [
  {
    heading: "Email and Contact",
    categories: [getCategoryTools("email"), getCategoryTools("contact")],
  },
  {
    heading: "Data and Databases",
    categories: [getCategoryTools("database"), getCategoryTools("data")],
  },
  {
    heading: "Developer & Diagnostics",
    categories: [getCategoryTools("dev")],
  },
  {
    heading: "Finance & Accounting",
    categories: [getCategoryTools("finance")],
  },
  {
    heading: "Images and Documents",
    categories: [getCategoryTools("image"), getCategoryTools("document")],
  },
  {
    heading: "Maps and GPS",
    categories: [getCategoryTools("maps")],
  },
];

const trustPoints = [
  { icon: MdDevices, label: "Browser-based file viewing" },
  { icon: MdCloudOff, label: "No account required" },
  { icon: MdShield, label: "Privacy-conscious processing" },
  { icon: MdFolder, label: "Multiple file categories supported" },
];

const testingItems = [
  "Valid and invalid file structures",
  "Incorrect file extensions",
  "Large-file and browser-memory limits",
  "Desktop and mobile layouts",
  "Unsafe embedded content",
  "Parser and worker failures",
  "Export and reset behaviour",
];

const securityItems = [
  "Format validation",
  "File-size limits",
  "Format-specific safety checks",
  "Archive, XML, database, notebook, email and map viewer restrictions",
];

// Build the JSON-LD structured data.
const aboutGraph: Record<string, unknown>[] = [
  {
    "@type": "Organization",
    "@id": "https://fileviewerhub.com/#organization",
    name: "FileViewerHub",
    url: "https://fileviewerhub.com/",
    logo: "https://fileviewerhub.com/icon.svg",
    description:
      "Browser-based tools for opening and inspecting supported file formats.",
  },
  {
    "@type": "AboutPage",
    "@id": "https://fileviewerhub.com/about#webpage",
    url: "https://fileviewerhub.com/about",
    name: "About FileViewerHub",
    description:
      "Browser-based tools for opening and inspecting supported file formats.",
    isPartOf: { "@id": "https://fileviewerhub.com/#website" },
    about: { "@id": "https://fileviewerhub.com/#organization" },
    mainEntity: { "@id": "https://fileviewerhub.com/#organization" },
  },
  {
    "@type": "BreadcrumbList",
    "@id": "https://fileviewerhub.com/about#breadcrumb",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://fileviewerhub.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "About FileViewerHub",
        item: "https://fileviewerhub.com/about",
      },
    ],
  },
];

if (hasDeveloperName) {
  const personEntity: Record<string, unknown> = {
    "@type": "Person",
    "@id": "https://fileviewerhub.com/about#developer",
    name: DEVELOPER_NAME,
    jobTitle: DEVELOPER_ROLE,
    worksFor: { "@id": "https://fileviewerhub.com/#organization" },
  };
  const sameAs = DEVELOPER_LINKS.map((l) => l.url);
  if (sameAs.length > 0) {
    personEntity.sameAs = sameAs;
  }
  aboutGraph.push(personEntity);
}

const aboutSchema = {
  "@context": "https://schema.org",
  "@graph": aboutGraph,
};

export default function AboutPage() {
  return (
    <>
      <JsonLd schema={aboutSchema} />
      <TopNavBar />

      <main className="flex-grow bg-background text-on-surface font-sans">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-outline-variant/20 bg-surface-container-low pb-16 md:pb-24">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#3c4a4512_1px,transparent_1px),linear-gradient(to_bottom,#3c4a4512_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

          {/* Breadcrumb List */}
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 pt-6 relative z-10">
            <div className="flex items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none">
              <Link
                href="/"
                className="hover:text-primary transition-colors no-underline"
              >
                Home
              </Link>
              <MdChevronRight className="text-[14px] text-on-surface-variant/40 select-none" />
              <span className="text-on-surface-variant font-medium">
                About FileViewerHub
              </span>
            </div>
          </div>

          <div className="max-w-[1120px] mx-auto px-3 md:px-8 flex flex-col items-center space-y-4 md:space-y-6 relative z-10 pt-10 md:pt-16">
            <div className="text-center space-y-2 md:space-y-4 max-w-3xl">
              <h1 className="font-sans text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-on-surface leading-tight">
                About FileViewerHub
              </h1>
              <p className="text-base md:text-lg text-on-surface-variant max-w-2xl leading-relaxed mx-auto font-sans">
                FileViewerHub provides browser-based tools for opening and
                inspecting supported file formats without installing specialist
                software. The viewers are designed to process supported file
                contents locally in your browser for standard viewing.
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap justify-items-center justify-center items-center gap-2 md:gap-3 pt-0.5 md:pt-1 w-full md:w-auto max-w-[340px] md:max-w-none">
              {trustPoints.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="inline-flex items-center justify-center gap-1 md:gap-1.5 text-[11px] md:text-[13px] font-medium text-on-surface bg-primary/10 border border-primary/20 px-2.5 md:px-3.5 py-1 md:py-1.5 rounded-full hover:bg-primary/20 hover:border-primary/40 transition-all whitespace-nowrap w-full md:w-auto"
                >
                  <Icon
                    className="text-lg text-primary flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                href="/categories"
                className="inline-flex items-center gap-2 bg-primary text-on-primary hover:brightness-110 active:scale-[0.98] transition-all px-6 py-3 rounded-xl font-bold text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface-container-low"
              >
                Browse All Viewers{" "}
                <MdArrowForward className="text-lg" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Section 1: What is FileViewerHub? */}
        <section className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              What is FileViewerHub?
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub is a collection of online viewers for email,
                contact, database, data, image, map, financial and
                developer-oriented file formats.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                The website helps users inspect unfamiliar files when the
                original software is unavailable, incompatible with their device
                or unnecessary for a quick review.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Depending on the format, a viewer may display records, metadata,
                attachments, map features, database tables, transaction details
                or other structured information.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Why FileViewerHub was created */}
        <section className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Why FileViewerHub was created
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Many file formats require a particular desktop application,
                operating system or paid software package. FileViewerHub was
                created to provide a simpler browser-based option for inspecting
                supported files.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed font-semibold text-on-surface">
                The project focuses on:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-on-surface-variant text-sm md:text-base leading-relaxed">
                <li>Making unfamiliar files easier to understand</li>
                <li>Reducing unnecessary software installations</li>
                <li>
                  Keeping supported file processing inside the browser whenever
                  technically possible
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 3: Who maintains FileViewerHub? */}
        <section className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Who maintains FileViewerHub?
            </h2>
            <div className="space-y-4 text-on-surface-variant text-sm md:text-base leading-relaxed">
              {hasDeveloperName ? (
                <>
                  <p>
                    FileViewerHub was created and is maintained by{" "}
                    <strong className="text-on-surface">
                      {DEVELOPER_NAME}
                    </strong>
                    , the developer and technical maintainer responsible for the
                    website&rsquo;s development, viewer integrations, testing
                    and ongoing technical maintenance.
                  </p>
                  <p>
                    The platform is backed by{" "}
                    <strong className="text-on-surface">
                      Wise Technologies
                    </strong>
                    , based in Rahim Yar Khan, Punjab, Pakistan. For more
                    information about the people behind the platform, see the{" "}
                    <Link
                      href="/team"
                      className="text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md"
                    >
                      Team
                    </Link>{" "}
                    page.
                  </p>
                  {DEVELOPER_LINKS.length > 0 && (
                    <ul className="flex flex-wrap gap-3 pt-2">
                      {DEVELOPER_LINKS.map((link) => (
                        <li key={link.url}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container border border-outline-variant/30 hover:bg-surface-container-high transition-colors text-sm font-semibold text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <MdPerson
                              className="text-base"
                              aria-hidden="true"
                            />
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p>
                  FileViewerHub is independently developed and maintained. The
                  website, viewer integrations, technical documentation and
                  content are reviewed before publication.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Section 4: How FileViewerHub processes files */}
        <section className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              How FileViewerHub processes files
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Supported file contents are processed locally in the
                user&rsquo;s browser for standard viewing. FileViewerHub does
                not require users to create an account before opening a file.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Some functionality may make limited network requests. Map
                viewers may request map tiles from a selected provider, and
                privacy-safe technical diagnostics may be sent when a viewer
                fails. These diagnostic events are designed to exclude uploaded
                file contents and filenames.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Processing behaviour can vary by viewer, so users should review
                the privacy and safety information shown on the relevant viewer
                page.
              </p>
              <p className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/privacy"
                  className="text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md text-sm md:text-base"
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/compliance"
                  className="text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md text-sm md:text-base"
                >
                  Compliance
                </Link>
              </p>
            </div>
          </div>
        </section>

        {/* Section 5: Supported file categories */}
        <section className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Supported file categories
            </h2>
            <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
              Live viewers grouped by category. Each format links to its viewer
              page.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
              {categoryGroups.map((group) => {
                const allTools = group.categories.flatMap((c) => c.tools);
                if (allTools.length === 0) return null;
                return (
                  <div
                    key={group.heading}
                    className="p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 space-y-4 shadow-sm"
                  >
                    <h3 className="text-lg font-semibold tracking-tight text-on-surface">
                      {group.heading}
                    </h3>
                    <ul className="flex flex-wrap gap-2">
                      {allTools.map((tool) => (
                        <li key={tool.path}>
                          <Link
                            href={tool.path}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant/30 hover:border-primary/40 hover:text-primary transition-colors text-sm font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            {tool.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="pt-4">
              <Link
                href="/categories"
                className="inline-flex items-center gap-2 text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md text-sm md:text-base"
              >
                View All Supported Formats
                <MdArrowForward className="text-base" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Section 6: How the viewers are tested */}
        <section className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              How the viewers are tested
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub viewers are tested with representative sample
                files, malformed files and format-specific edge cases where
                practical.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed font-semibold text-on-surface">
                Testing may include:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-on-surface-variant text-sm md:text-base leading-relaxed">
                {testingItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed pt-2">
                File formats can vary between applications and software
                versions. A supported extension does not guarantee that every
                possible file variation can be displayed.
              </p>
            </div>
          </div>
        </section>

        {/* Section 7: Security and privacy approach */}
        <section className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Security and privacy approach
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Uploaded files are treated as untrusted input. FileViewerHub
                viewers are designed to avoid executing scripts, active content
                or external resources found inside supported files.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                The website applies format validation, file-size limits and
                format-specific safety checks where appropriate. Archive, XML,
                database, notebook, email and map viewers may apply additional
                restrictions based on the risks associated with those formats.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Users should open files only from sources they trust and review
                exported information before sharing it.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {securityItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-sm text-on-surface-variant"
                  >
                    <MdLock
                      className="text-primary flex-none mt-0.5 text-base"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="flex flex-wrap gap-4 pt-4">
                <Link
                  href="/privacy"
                  className="text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md text-sm md:text-base"
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/compliance"
                  className="text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md text-sm md:text-base"
                >
                  Compliance
                </Link>
                <Link
                  href="/contact"
                  className="text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md text-sm md:text-base"
                >
                  Contact
                </Link>
              </p>
            </div>
          </div>
        </section>

        {/* Section 8: How our guides are created */}
        <section className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              How our guides are created
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub guides are written to help users understand, open
                and troubleshoot supported file formats.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Research and writing tools may assist with preparing drafts, but
                articles are reviewed before publication. Technical claims
                should be checked against official documentation, reliable
                sources or practical testing.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Publication and modification dates are updated only when
                meaningful changes are made.
              </p>
            </div>
          </div>
        </section>

        {/* Section 9: Independent service */}
        <section className="py-[36px] md:py-12 bg-surface border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Independent service
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub is an independent file-viewing website. It is not
                affiliated with or endorsed by the software vendors, financial
                institutions or technology companies referenced on the website.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Product names, file-format names and trademarks are used only to
                identify relevant formats, applications and compatibility
                information.
              </p>
            </div>
          </div>
        </section>

        {/* Section 10: Viewer limitations */}
        <section className="py-[36px] md:py-12 bg-surface-container-low border-b border-outline-variant/10">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Viewer limitations
            </h2>
            <div className="space-y-4">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Browser-based file viewing has practical limits. Results can
                depend on the file&rsquo;s size, structure, encoding,
                compression, embedded resources and available device memory.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                FileViewerHub is intended for file inspection and light data
                exploration. It is not a replacement for professional
                accounting, database, GIS, forensic, development or
                data-engineering software when advanced editing or large-scale
                processing is required.
              </p>
            </div>
          </div>
        </section>

        {/* Section 11: Contact FileViewerHub */}
        <section className="py-[36px] md:py-12 bg-surface">
          <div className="max-w-[1120px] mx-auto px-3 md:px-8 text-center space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
              Contact FileViewerHub
            </h2>
            <div className="space-y-4 max-w-2xl mx-auto">
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Found a file that does not open correctly, a broken page or
                inaccurate information? Send a report containing the viewer
                name, browser and a general description of the issue.
              </p>
              <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                Do not send confidential files, passwords, account information
                or private customer data.
              </p>
            </div>
            <div className="pt-4">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 bg-primary text-on-primary hover:brightness-110 active:scale-[0.98] transition-all px-6 py-3 rounded-xl font-bold text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface-container-low"
              >
                <MdMail className="text-lg" aria-hidden="true" />
                Contact FileViewerHub
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
