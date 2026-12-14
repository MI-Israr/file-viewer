import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";
import Link from "next/link";
import { MdChevronRight } from "react-icons/md";
import { FaLinkedinIn, FaGithub, FaXTwitter } from "react-icons/fa6";

const teamSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://fileviewerhub.com/#organization",
      name: "FileViewerHub",
      url: "https://fileviewerhub.com/",
      logo: "https://fileviewerhub.com/icon.svg",
      description:
        "FileViewerHub provides privacy-first browser-based file viewers for supported file formats.",
    },
    {
      "@type": "WebSite",
      "@id": "https://fileviewerhub.com/#website",
      name: "FileViewerHub",
      alternateName: "File Viewer Hub",
      url: "https://fileviewerhub.com/",
      description:
        "FileViewerHub is a private online file viewer for supported file formats with zero server uploads.",
      publisher: { "@id": "https://fileviewerhub.com/#organization" },
    },
    {
      "@type": "Organization",
      "@id": "https://fileviewerhub.com/team#wise-technologies",
      name: "Wise Technologies",
      url: "https://fileviewerhub.com/",
      founder: { "@id": "https://fileviewerhub.com/team#ibrar-ayyub" },
      address: {
        "@type": "PostalAddress",
        addressRegion: "Punjab",
        addressLocality: "Rahim Yar Khan",
        addressCountry: "PK",
      },
      member: [
        { "@id": "https://fileviewerhub.com/team#ibrar-ayyub" },
        { "@id": "https://fileviewerhub.com/team#muhammad-israr" },
      ],
    },
    {
      "@type": "Person",
      "@id": "https://fileviewerhub.com/team#ibrar-ayyub",
      name: "Ibrar Ayyub",
      jobTitle: "Founder & Owner, Wise Technologies",
      worksFor: { "@id": "https://fileviewerhub.com/team#wise-technologies" },
      sameAs: ["https://www.linkedin.com/in/ibrar-ayyub-096b5517/"],
    },
    {
      "@type": "Person",
      "@id": "https://fileviewerhub.com/team#muhammad-israr",
      name: "Muhammad Israr",
      jobTitle: "Full-Stack Developer & Technical Maintainer",
      worksFor: { "@id": "https://fileviewerhub.com/team#wise-technologies" },
      sameAs: [
        "https://www.linkedin.com/in/mi-israr/",
        "https://github.com/MI-Israr",
        "https://x.com/DevIsrar",
      ],
    },
    {
      "@type": "WebPage",
      "@id": "https://fileviewerhub.com/team#webpage",
      url: "https://fileviewerhub.com/team",
      name: "Meet the Team | FileViewerHub",
      description:
        "Meet the people and company behind FileViewerHub and learn how the platform is developed and maintained.",
      isPartOf: { "@id": "https://fileviewerhub.com/#website" },
      publisher: { "@id": "https://fileviewerhub.com/#organization" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://fileviewerhub.com/team#breadcrumb",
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
          name: "Meet the Team",
          item: "https://fileviewerhub.com/team",
        },
      ],
    },
  ],
};

// Reusable social-link styling. Small, outlined, teal-accent icon
// buttons that match the icon buttons used elsewhere on FileViewerHub
// (e.g. ArticleShareAndTags). Keeps the row visually secondary to the
// name and role above it.
const SOCIAL_LINK_CLASS =
  "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-outline-variant/30 hover:border-primary/40 hover:text-primary transition-colors text-xs font-semibold text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface-container-low";

function SocialLink({
  href,
  label,
  icon,
  children,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={SOCIAL_LINK_CLASS}
    >
      <span aria-hidden="true" className="text-base leading-none">
        {icon}
      </span>
      <span>{children}</span>
    </a>
  );
}

export const metadata = {
  title: "Meet the Team | FileViewerHub",
  description:
    "Meet the people and company behind FileViewerHub and learn how the platform is developed and maintained.",
  alternates: {
    canonical: "https://fileviewerhub.com/team",
  },
  openGraph: {
    title: "Meet the Team | FileViewerHub",
    description:
      "Meet the people and company behind FileViewerHub and learn how the platform is developed and maintained.",
    url: "https://fileviewerhub.com/team",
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
    title: "Meet the Team | FileViewerHub",
    description:
      "Meet the people and company behind FileViewerHub and learn how the platform is developed and maintained.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

export default function TeamPage() {
  return (
    <>
      <JsonLd schema={teamSchema} />
      <TopNavBar />

      <main className="flex-grow max-w-4xl mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-20 text-on-surface">
        <div className="space-y-8 md:space-y-12">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center justify-start w-full gap-2 text-xs md:text-sm text-on-surface-variant/80 select-none"
          >
            <Link
              href="/"
              className="hover:text-primary transition-colors no-underline"
            >
              Home
            </Link>
            <MdChevronRight
              className="text-[14px] text-on-surface-variant/40 select-none"
              aria-hidden="true"
            />
            <span className="text-on-surface-variant font-medium">
              Meet the Team
            </span>
          </nav>

          {/* Header */}
          <div className="border-b border-outline-variant/30 pb-6">
            <h1 className="font-sans text-3xl md:text-5xl font-bold tracking-tight text-on-surface mb-4">
              Meet the Team Behind FileViewerHub
            </h1>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is a browser-based file viewing platform developed
              to make it easier to inspect and work with a growing range of file
              formats directly from the web.
            </p>
            <p className="text-on-surface-variant leading-relaxed pt-3">
              The platform is backed by Wise Technologies, based in Rahim Yar
              Khan, Punjab, Pakistan. Since its initial development,
              FileViewerHub has continued to grow into a broader browser-based
              viewing platform, with new viewers and file formats added
              regularly.
            </p>
          </div>

          {/* Section 1: The Company Behind FileViewerHub */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              The Company Behind FileViewerHub
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is backed by Wise Technologies, a technology company
              based in Rahim Yar Khan, Punjab, Pakistan.
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20">
                <dt className="text-xs font-mono uppercase tracking-wide text-on-surface-variant/70 mb-1">
                  Company
                </dt>
                <dd className="text-on-surface font-semibold text-base">
                  Wise Technologies
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20">
                <dt className="text-xs font-mono uppercase tracking-wide text-on-surface-variant/70 mb-1">
                  Location
                </dt>
                <dd className="text-on-surface font-semibold text-base">
                  Rahim Yar Khan, Punjab, Pakistan
                </dd>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20">
                <dt className="text-xs font-mono uppercase tracking-wide text-on-surface-variant/70 mb-1">
                  Founder &amp; Owner
                </dt>
                <dd className="text-on-surface font-semibold text-base">
                  Ibrar Ayyub
                </dd>
              </div>
            </dl>
          </section>

          {/* Section 2: Our Team */}
          <section className="space-y-6">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              Our Team
            </h2>

            {/* Team Member 1: Ibrar Ayyub */}
            <article className="p-6 rounded-2xl bg-surface-container-low border border-outline-variant/20 space-y-3">
              <header className="space-y-1">
                <h3 className="text-lg md:text-xl font-bold tracking-tight text-on-surface">
                  Ibrar Ayyub
                </h3>
                <p className="text-sm font-mono text-primary">
                  Founder &amp; Owner, Wise Technologies
                </p>
              </header>
              <div className="space-y-3 text-on-surface-variant leading-relaxed text-sm md:text-base">
                <p>
                  Ibrar Ayyub is the Founder and Owner of Wise Technologies, the
                  company behind FileViewerHub. He brings extensive experience
                  in web development, IT operations, software systems, and
                  technical project management. He provides the business and
                  technical direction behind Wise Technologies and supports the
                  continued development and growth of FileViewerHub.
                </p>
                <p>
                  He holds a Master&rsquo;s degree in Computer Science from
                  Bahauddin Zakariya University.
                </p>
              </div>
              <ul className="flex flex-wrap gap-2 pt-1">
                <li>
                  <SocialLink
                    href="https://www.linkedin.com/in/ibrar-ayyub-096b5517/"
                    label="Visit Ibrar Ayyub on LinkedIn"
                    icon={<FaLinkedinIn />}
                  >
                    LinkedIn
                  </SocialLink>
                </li>
              </ul>
            </article>

            {/* Team Member 2: Muhammad Israr */}
            <article className="p-6 rounded-2xl bg-surface-container-low border border-outline-variant/20 space-y-3">
              <header className="space-y-1">
                <h3 className="text-lg md:text-xl font-bold tracking-tight text-on-surface">
                  Muhammad Israr
                </h3>
                <p className="text-sm font-mono text-primary">
                  Full-Stack Developer &amp; Technical Maintainer
                </p>
              </header>
              <div className="space-y-3 text-on-surface-variant leading-relaxed text-sm md:text-base">
                <p>
                  Muhammad Israr is a full-stack developer who developed
                  FileViewerHub from scratch and continues to maintain and
                  expand the platform. His work includes developing new file
                  viewers, integrating viewer functionality, maintaining
                  existing features, resolving technical issues, improving
                  performance, and supporting the continued growth of the
                  platform.
                </p>
                <p>
                  His technical work covers modern full-stack web development,
                  including the current technologies used to build and run
                  FileViewerHub, along with the related tooling and practices
                  that support its continued growth.
                </p>
                <p>
                  He has helped build and scale FileViewerHub from the ground
                  up, contributing to the development and integration of
                  specialized viewers across an expanding range of file formats.
                </p>
              </div>
              <ul className="flex flex-wrap gap-2 pt-1">
                <li>
                  <SocialLink
                    href="https://www.linkedin.com/in/mi-israr/"
                    label="Visit Muhammad Israr on LinkedIn"
                    icon={<FaLinkedinIn />}
                  >
                    LinkedIn
                  </SocialLink>
                </li>
                <li>
                  <SocialLink
                    href="https://github.com/MI-Israr"
                    label="Visit Muhammad Israr on GitHub"
                    icon={<FaGithub />}
                  >
                    GitHub
                  </SocialLink>
                </li>
                <li>
                  <SocialLink
                    href="https://x.com/DevIsrar"
                    label="Visit Muhammad Israr on X"
                    icon={<FaXTwitter />}
                  >
                    X
                  </SocialLink>
                </li>
              </ul>
            </article>
          </section>

          {/* Section 3: Built and Maintained In-House */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              Built and Maintained In-House
            </h2>
            <div className="space-y-4 text-on-surface-variant leading-relaxed">
              <p>
                FileViewerHub was developed from scratch with a focus on
                providing practical browser-based tools for viewing different
                file formats.
              </p>
              <p>
                As the platform has grown, its functionality has continued to
                expand and be maintained to support an increasing number of
                specialized viewers, while keeping the experience simple and
                accessible.
              </p>
              <p>
                Development and ongoing technical maintenance are handled by
                Muhammad Israr.
              </p>
            </div>
          </section>

          {/* Section 4: Platform Milestone */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              Platform Milestone
            </h2>
            <div className="p-6 md:p-8 rounded-2xl bg-surface-container-low border border-outline-variant/30">
              <div className="space-y-2">
                <h3 className="text-base md:text-lg font-bold text-on-surface">
                  A Growing Collection of Specialized File Viewers
                </h3>
                <p className="text-on-surface-variant text-sm md:text-base leading-relaxed">
                  FileViewerHub&rsquo;s viewer suite continues to expand over
                  time. New viewers and supported formats are added regularly,
                  and existing viewers are maintained and improved to keep the
                  experience reliable for everyday file inspection.
                </p>
              </div>
            </div>
          </section>

          {/* Section 5: Our Approach */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              Our Approach
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              FileViewerHub is built around a small set of practical principles
              that guide how new viewers are added and how existing ones are
              maintained.
            </p>
            <ul className="space-y-3 pt-2">
              <li className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-1">
                <h3 className="text-on-surface font-semibold text-base">
                  Practical File Viewing
                </h3>
                <p className="text-on-surface-variant leading-relaxed text-sm md:text-base">
                  We focus on making different file formats easier to inspect
                  through dedicated browser-based viewers.
                </p>
              </li>
              <li className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-1">
                <h3 className="text-on-surface font-semibold text-base">
                  Ongoing Development
                </h3>
                <p className="text-on-surface-variant leading-relaxed text-sm md:text-base">
                  Existing viewers are maintained and improved while support for
                  additional formats can be introduced over time.
                </p>
              </li>
              <li className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-1">
                <h3 className="text-on-surface font-semibold text-base">
                  Privacy-Conscious Design
                </h3>
                <p className="text-on-surface-variant leading-relaxed text-sm md:text-base">
                  Where supported by the viewer, file processing is designed
                  around browser-based functionality rather than unnecessary
                  server uploads.
                </p>
              </li>
              <li className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 space-y-1">
                <h3 className="text-on-surface font-semibold text-base">
                  Clear Information
                </h3>
                <p className="text-on-surface-variant leading-relaxed text-sm md:text-base">
                  We aim to explain what each viewer supports, how it works, and
                  any relevant limitations clearly.
                </p>
              </li>
            </ul>
          </section>

          {/* Section 6: Contact */}
          <section className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-primary">
              Questions About FileViewerHub?
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              For questions about FileViewerHub, its file viewers, technical
              issues, or general enquiries, please use our contact options.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 bg-primary text-on-primary hover:brightness-110 active:scale-[0.98] transition-all px-6 py-3 rounded-xl font-bold text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
              >
                Contact Us
              </Link>
              <a
                href="mailto:support@fileviewerhub.com"
                className="text-primary hover:underline font-semibold focus:outline-none focus:ring-2 focus:ring-primary rounded-md text-sm md:text-base"
              >
                support@fileviewerhub.com
              </a>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
