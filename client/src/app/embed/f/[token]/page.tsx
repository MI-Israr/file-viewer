import { Suspense } from "react";
import type { Metadata } from "next";
import SharedFileViewer from "@/components/embed/SharedFileViewer";
import { resolveSharedFile, bumpSharedFileViews } from "@/lib/account/sharedFiles";
import { getViewerById } from "@/config/viewerRegistry";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Embedded file - FileViewerHub",
  robots: { index: false, follow: false },
};

function Unavailable({ message }: { message: string }) {
  return (
    <div className="h-screen w-full flex items-center justify-center p-6 bg-background">
      <p className="text-sm text-on-surface-variant text-center max-w-xs">
        {message}
      </p>
    </div>
  );
}

/**
 * Renders one shared file inside its viewer, for embedding on another site.
 * Every access gate (visibility, expiry, password, embed flag) is applied
 * server-side by resolveSharedFile.
 */
export default async function EmbedFilePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await resolveSharedFile(token, { forEmbed: true });
  const meta = result.ok ? result.meta : result.meta;

  if (!result.ok && result.reason !== "password-required") {
    const messages: Record<string, string> = {
      "not-found": "This file is no longer shared.",
      expired: "This share link has expired.",
      "embedding-disabled": "Embedding is turned off for this file.",
      unavailable: "This file is not available right now.",
      "wrong-password": "This file is password protected.",
    };
    return <Unavailable message={messages[result.reason] ?? "Not available."} />;
  }

  const viewer = meta ? getViewerById(meta.viewerId) : undefined;
  if (!meta || !viewer) {
    return <Unavailable message="This file is not available right now." />;
  }

  if (result.ok) await bumpSharedFileViews(meta.id);

  return (
    <Suspense fallback={<div className="h-screen w-full bg-background" />}>
      <SharedFileViewer
        token={token}
        viewer={viewer}
        filename={meta.filename}
        mimeType={meta.mimeType}
        initialUrl={result.ok ? result.url : null}
        forEmbed
      />
    </Suspense>
  );
}
