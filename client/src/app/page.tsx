import type { Metadata } from "next";
import TopNavBar from "@/components/layout/TopNavBar";
import HeroSection from "@/components/home/HeroSection";
import TrustStrip from "@/components/home/TrustStrip";
import SamplePreviewSection from "@/components/home/SamplePreviewSection";
import FullToolboxSection from "@/components/home/FullToolboxSection";
import BuiltForDifficultFilesSection from "@/components/home/BuiltForDifficultFilesSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import FaqSection from "@/components/home/FaqSection";
import HomeLatestGuides from "@/components/home/HomeLatestGuides";
import FinalCtaSection from "@/components/home/FinalCtaSection";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: {
    absolute: "Free Online File Viewers - Open Files in Your Browser | FileViewerHub",
  },
  description:
    "Open email, database, data, map, image, document, developer, finance, and 3D model files online with browser-based FileViewerHub tools. No software install or account required.",
  alternates: {
    canonical: "https://fileviewerhub.com/",
  },
  openGraph: {
    title: "Free Online File Viewers - Open Files in Your Browser | FileViewerHub",
    description:
      "Open email, database, data, map, image, document, developer, finance, and 3D model files online with browser-based FileViewerHub tools.",
    url: "https://fileviewerhub.com/",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/default-social-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "FileViewerHub - Free Online File Viewers",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Online File Viewers - Open Files in Your Browser | FileViewerHub",
    description:
      "Open email, database, data, map, image, document, developer, finance, and 3D model files online with browser-based FileViewerHub tools.",
    images: ["https://fileviewerhub.com/default-social-preview-dark.webp"],
  },
};

const homeSchemas = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://fileviewerhub.com/#organization",
      name: "FileViewerHub",
      url: "https://fileviewerhub.com/",
      logo: "https://fileviewerhub.com/icon.svg",
      description:
        "FileViewerHub provides browser-based file viewers for email, database, data, map, image, developer, and document files.",
    },
    {
      "@type": "WebSite",
      "@id": "https://fileviewerhub.com/#website",
      name: "FileViewerHub",
      alternateName: "File Viewer Hub",
      url: "https://fileviewerhub.com/",
      description:
        "FileViewerHub is a browser-based online file viewer platform for opening, inspecting, and analyzing difficult file formats locally in the browser.",
      publisher: {
        "@id": "https://fileviewerhub.com/#organization",
      },
    },
    {
      "@type": "WebPage",
      "@id": "https://fileviewerhub.com/#webpage",
      url: "https://fileviewerhub.com/",
      name: "Free Online File Viewers - Open Files in Your Browser | FileViewerHub",
      description:
        "Open email, database, data, map, image, document, developer, finance, and 3D model files online with browser-based FileViewerHub tools. No software install or account required.",
      isPartOf: {
        "@id": "https://fileviewerhub.com/#website",
      },
      about: {
        "@id": "https://fileviewerhub.com/#organization",
      },
    },
  ],
};

export default function Home() {
  return (
    <>
      <JsonLd schema={homeSchemas} />
      <TopNavBar />
      <main className="flex-grow">
        {/* 1. Hero + Universal File Drop */}
        <HeroSection />

        {/* 2. Trust / Processing Strip */}
        <TrustStrip />

        {/* 3. Interactive Sample Previews */}
        <SamplePreviewSection />

        {/* 5. Three Steps, No Friction */}
        <HowItWorksSection />

        {/* 4. Browse File Viewers (+ Search, Categories, Cards, View More) */}
        <FullToolboxSection />

        {/* 4. Built for Difficult File Formats (Email, Databases, Maps/GPS) */}
        <BuiltForDifficultFilesSection />

        {/* 6. File Format Guides */}
        <HomeLatestGuides />

        {/* 7. Frequently Asked Questions */}
        <FaqSection />

        {/* 8. Final CTA */}
        <FinalCtaSection />
      </main>
      {/* 9. Footer */}
      <Footer />
    </>
  );
}
