import type { Metadata } from "next";

const ogTitle = "Image File Viewers - Open HEIC & HEIF Photos Online | FileViewerHub";
const ogDescription =
  "Open supported image files online to preview photos, inspect metadata, and convert compatible formats directly in your browser.";
const ogUrl = "https://fileviewerhub.com/image-file-viewers";
const ogImage = "https://fileviewerhub.com/heic-viewer-online-browser-preview-dark.webp";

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
