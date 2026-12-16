"use client";

import { useEffect, useRef } from "react";
import { trackAppEvent, type EventInput } from "@/lib/analytics/events";
export default function PageEvent(props: EventInput) {
  const fired = useRef<string | null>(null);
  const key = `${props.name}:${props.label ?? ""}:${props.viewerId ?? ""}`;

  useEffect(() => {
    if (fired.current === key) return;
    fired.current = key;
    trackAppEvent(props);
  }, [key]);

  return null;
}
