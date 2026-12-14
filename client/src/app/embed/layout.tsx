import type { Metadata } from "next";

export const metadata: Metadata = {
  // Embeds are iframe surfaces, not pages we want in search results — the
  // canonical viewer page is the one that should rank.
  robots: { index: false, follow: false },
};

export default function EmbedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
