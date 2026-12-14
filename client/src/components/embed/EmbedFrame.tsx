"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTheme } from "@/components/shared/ThemeProvider";
import { SITE_ORIGIN } from "@/lib/embed/snippet";

interface EmbedFrameProps {
  viewerName: string;
  viewerSlug: string;
  /** True once a file is open, which switches to the full-bleed layout. */
  ready: boolean;
  children: React.ReactNode;
}

/**
 * Chrome for embedded viewers: fills the iframe, forces the theme the host
 * page asked for, reports its height to the parent, and carries a single
 * attribution link back to the site.
 */
export default function EmbedFrame({
  viewerName,
  viewerSlug,
  ready,
  children,
}: EmbedFrameProps) {
  const searchParams = useSearchParams();
  const { setTheme } = useTheme();
  const requestedTheme = searchParams.get("theme");

  // Honour ?theme=light|dark from the embed snippet.
  useEffect(() => {
    if (requestedTheme === "light" || requestedTheme === "dark") {
      setTheme(requestedTheme);
    }
  }, [requestedTheme, setTheme]);

  // Let a host page size the iframe to its content if it wants to.
  useEffect(() => {
    if (typeof window === "undefined" || window.parent === window) return;

    const post = () => {
      window.parent.postMessage(
        {
          type: "fileviewerhub:resize",
          height: document.documentElement.scrollHeight,
        },
        "*",
      );
    };

    post();
    const observer = new ResizeObserver(post);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, [ready]);

  const canonical = `${SITE_ORIGIN}${viewerSlug}`;

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden bg-background text-on-surface">
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {children}
      </div>

      <div className="flex-none flex items-center justify-between gap-2 px-3 py-1.5 border-t border-outline-variant/30 bg-surface-container-low text-[11px] text-on-surface-variant">
        <span className="truncate">{viewerName}</span>
        <a
          href={canonical}
          target="_blank"
          rel="noopener"
          className="shrink-0 font-semibold text-primary hover:underline no-underline"
        >
          Powered by FileViewerHub
        </a>
      </div>
    </div>
  );
}
