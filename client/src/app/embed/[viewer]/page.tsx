import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import EmbedViewerHost from "@/components/embed/EmbedViewerHost";
import { getLiveViewers, getViewerById } from "@/config/viewerRegistry";

/** Pre-render an embed shell for every live viewer. */
export function generateStaticParams() {
  return getLiveViewers().map((viewer) => ({
    viewer: viewer.slug.replace(/^\//, ""),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ viewer: string }>;
}): Promise<Metadata> {
  const { viewer: segment } = await params;
  const viewer = getViewerById(segment.replace(/-viewer$/, ""));
  return {
    title: viewer ? `${viewer.name} (embedded)` : "Embedded viewer",
    robots: { index: false, follow: false },
  };
}

/**
 * Blank, chrome-less viewer for embedding on another site. A visitor drops
 * their own file and it is parsed in their browser, exactly as on the main
 * viewer page — nothing is uploaded to the host site or to us.
 */
export default async function EmbedViewerPage({
  params,
}: {
  params: Promise<{ viewer: string }>;
}) {
  const { viewer: segment } = await params;
  const viewer = getViewerById(segment.replace(/-viewer$/, ""));

  if (!viewer || viewer.status !== "live") notFound();

  return (
    <Suspense
      fallback={<div className="h-screen w-full bg-background" />}
    >
      <EmbedViewerHost viewer={viewer} />
    </Suspense>
  );
}
