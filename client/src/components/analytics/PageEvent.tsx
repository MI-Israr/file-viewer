"use client";

import { useEffect, useRef } from "react";
import { trackAppEvent, type EventInput } from "@/lib/analytics/events";

/**
 * Records one event when a page mounts.
 *
 * A component rather than a hook call because the pages that need it are
 * Server Components (the blog is statically generated, and must stay that
 * way for SEO). Dropping this in keeps the page static while still recording
 * the visit.
 *
 * Fires once per mount, guarded against React's double-invoked effects in
 * development so a single read is not counted twice.
 */
export default function PageEvent(props: EventInput) {
  const fired = useRef<string | null>(null);
  const key = `${props.name}:${props.label ?? ""}:${props.viewerId ?? ""}`;

  useEffect(() => {
    if (fired.current === key) return;
    fired.current = key;
    trackAppEvent(props);
    // The event is described entirely by `key`; re-firing on any other prop
    // identity change would double-count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
