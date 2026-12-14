import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Supported File Formats & Categories",
  description: "Browse FileViewerHub's supported file viewers by category, including email, data, databases, maps, finance, images, and developer tools.",
  alternates: {
    canonical: "https://fileviewerhub.com/categories",
  },
  openGraph: {
    title: "Supported File Formats & Categories | FileViewerHub",
    description: "Browse FileViewerHub's supported file viewers by category, including email, data, databases, maps, finance, images, and developer tools.",
    url: "https://fileviewerhub.com/categories",
    siteName: "FileViewerHub",
    type: "website",
    images: [
      {
        url: "https://fileviewerhub.com/viewers-categories-pages.webp",
        width: 1200,
        height: 630,
        alt: "Supported File Formats & Categories | FileViewerHub",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Supported File Formats & Categories | FileViewerHub",
    description: "Browse FileViewerHub's supported file viewers by category, including email, data, databases, maps, finance, images, and developer tools.",
    images: ["https://fileviewerhub.com/viewers-categories-pages.webp"],
  },
};

export default function CategoriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
