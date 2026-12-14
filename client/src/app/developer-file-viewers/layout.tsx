import type { Metadata } from "next";

const ogTitle =
  "Developer & Diagnostics File Viewers – Open HAR & IPYNB Files Online | FileViewerHub";
const ogDescription =
  "Open, inspect, and analyze developer and diagnostic files online. Preview Jupyter Notebooks and sanitize HTTP network logs locally in your browser.";
const ogUrl = "https://fileviewerhub.com/developer-file-viewers";
const ogImage =
  "https://fileviewerhub.com/default-social-preview-dark.webp";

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
