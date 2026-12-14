import type { Metadata } from "next";

const ogTitle = "Email File Viewers - Open EML, MSG & MBOX Files Online | FileViewerHub";
const ogDescription =
  "Open EML, MSG, and MBOX email files online with browser-based viewers designed for private, local file processing.";
const ogUrl = "https://fileviewerhub.com/email-file-viewers";
const ogImage = "https://fileviewerhub.com/eml-viewer-online-browser-preview-dark.webp";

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
