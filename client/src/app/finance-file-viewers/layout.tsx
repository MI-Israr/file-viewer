import type { Metadata } from "next";

const ogTitle = "Finance File Viewers – OFX, QBO, QFX & QIF | FileViewerHub";
const ogDescription =
  "Open OFX, QBO, QFX, and QIF files online to inspect financial transactions and account data directly in your browser.";
const ogUrl = "https://fileviewerhub.com/finance-file-viewers";
const ogImage = "https://fileviewerhub.com/qbo-viewer-online-browser-preview-dark.webp"; // Using an existing relevant image, or fallback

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
