import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import SharedFileViewer from "@/components/embed/SharedFileViewer";
import { resolveSharedFile, bumpSharedFileViews } from "@/lib/account/sharedFiles";
import { getViewerById } from "@/config/viewerRegistry";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shared file - FileViewerHub",
  // Shared links are handed out deliberately; they should not be crawled.
  robots: { index: false, follow: false },
};

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-sm text-center space-y-3">
        <h1 className="text-lg font-bold text-on-surface">{title}</h1>
        <p className="text-sm text-on-surface-variant leading-relaxed">{body}</p>
        <Link
          href="/"
          className="inline-block mt-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-bold no-underline"
        >
          Open your own file instead
        </Link>
      </div>
    </div>
  );
}

/** Public page for a shared file — the non-iframe counterpart of /embed/f. */
export default async function SharedFilePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await resolveSharedFile(token);
  const meta = result.ok ? result.meta : result.meta;

  if (!result.ok && result.reason !== "password-required") {
    const notices: Record<string, [string, string]> = {
      "not-found": [
        "Link not found",
        "This file is no longer shared, or the link is wrong.",
      ],
      expired: [
        "Link expired",
        "The person who shared this file set an expiry date that has passed.",
      ],
      unavailable: [
        "Not available",
        "This file cannot be opened right now. Try again later.",
      ],
      "wrong-password": [
        "Password needed",
        "This file is password protected.",
      ],
      "embedding-disabled": [
        "Not available",
        "This file cannot be opened right now.",
      ],
    };
    const [title, body] = notices[result.reason] ?? [
      "Not available",
      "This file cannot be opened.",
    ];
    return <Notice title={title} body={body} />;
  }

  const viewer = meta ? getViewerById(meta.viewerId) : undefined;
  if (!meta || !viewer) {
    return <Notice title="Not available" body="This file cannot be opened." />;
  }

  if (result.ok) await bumpSharedFileViews(meta.id);

  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <SharedFileViewer
        token={token}
        viewer={viewer}
        filename={meta.filename}
        mimeType={meta.mimeType}
        initialUrl={result.ok ? result.url : null}
        forEmbed={false}
      />
    </Suspense>
  );
}
