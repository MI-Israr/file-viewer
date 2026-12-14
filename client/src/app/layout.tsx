import type { Metadata } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { FileProvider } from "@/context/FileContext";
import { AuthProvider } from "@/context/AuthContext";
import ThirdPartyScripts from "@/components/layout/ThirdPartyScripts";
import SupportWidgetMount from "@/components/support/SupportWidgetMount";
import ImpersonationBanner from "@/components/admin/ImpersonationBanner";

import "./globals.css";

const inter = localFont({
  src: [
    {
      path: "./fonts/Inter-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Inter-500.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/Inter-600.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/Inter-700.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--next-font-inter",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    {
      path: "./fonts/JetBrainsMono-500.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--next-font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://fileviewerhub.com"),

  title: {
    default:
      "FileViewerHub - Private Online File Viewer for EML, MSG, MBOX, VCF, SQLite, CSV and HEIC files",
    template: "%s | FileViewerHub",
  },

  description:
    "Open EML, MSG, MBOX, VCF, SQLite, HEIC, and CSV files privately in your browser. Files are processed locally and never uploaded unless you choose to save one to an account. No signup required.",

  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },

  openGraph: {
    title:
      "FileViewerHub - Private Online File Viewer for EML, MSG, MBOX, VCF, SQLite, CSV and HEIC files",
    description:
      "Open EML, MSG, MBOX, VCF, SQLite, HEIC, and CSV files privately in your browser. Files are processed locally and never uploaded unless you choose to save one to an account. No signup required.",
    url: "https://fileviewerhub.com/",
    siteName: "FileViewerHub",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "https://fileviewerhub.com/eml-viewer-online-browser-preview-dark.webp",
        width: 1200,
        height: 630,
        alt: "FileViewerHub private online file viewer for EML, MSG, MBOX, VCF, SQLite, CSV and HEIC files",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title:
      "FileViewerHub - Private Online File Viewer for EML, MSG, MBOX, VCF, SQLite, CSV and HEIC files",
    description:
      "Open EML, MSG, MBOX, VCF, SQLite, HEIC, and CSV files privately in your browser. Files are processed locally and never uploaded unless you choose to save one to an account. No signup required.",
    images: [
      "https://fileviewerhub.com/eml-viewer-online-browser-preview-dark.webp",
    ],
  },
};

// Inline script to prevent flash of unstyled content (FOUC)
const themeInitScript = `
  (function() {
    try {
      var saved = localStorage.getItem('fvh-theme');
      var theme = saved || 'system';
      var resolved = theme;
      if (theme === 'system') {
        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.documentElement.classList.add(resolved);
    } catch(e) {
      document.documentElement.classList.add('dark');
    }
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} bg-background text-on-background typo-body-md min-h-screen flex flex-col`}
      >
        {/* Analytics + chatbot, skipped on embed surfaces. */}
        <ThirdPartyScripts />
        <ThemeProvider>
          <AuthProvider>
            <FileProvider>
              {/* Above everything: an admin must never lose track of the
                  fact that they are acting as somebody else. */}
              <ImpersonationBanner />
              {children}
              <SupportWidgetMount />
            </FileProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
