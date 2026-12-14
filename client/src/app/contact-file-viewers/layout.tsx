import type { Metadata } from "next";

const ogTitle = "Contact File Viewers - Open vCard & VCF Files Online | FileViewerHub";
const ogDescription =
  "Explore free online contact file viewers. Open, search, and export VCF and vCard contact cards directly in your browser with privacy-first client-side parsing.";
const ogUrl = "https://fileviewerhub.com/contact-file-viewers";
const ogImage = "https://fileviewerhub.com/vcf-viewer-online-browser-preview-dark.webp";

export const metadata: Metadata = {
  title: { absolute: ogTitle },
  description: ogDescription,
  alternates: {
    canonical: ogUrl,
  },
  openGraph: {
    title: ogTitle,
    description: ogDescription,
    url: ogUrl,
    siteName: "FileViewerHub",
    type: "website",
    images: [{ url: ogImage, width: 1200, height: 630, alt: ogTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: ogTitle,
    description: ogDescription,
    images: [ogImage],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
