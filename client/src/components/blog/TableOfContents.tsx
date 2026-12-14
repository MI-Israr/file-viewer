"use client";

/**
 * TableOfContents: collapsible TOC generated from H2 headings. Uses native
 * <details>/<summary> so it works without JavaScript. Anchor links are
 * crawlable and keyboard accessible.
 */

import { useEffect, useState } from "react";

export interface TocItem {
  id: string;
  text: string;
}

interface TableOfContentsProps {
  items: readonly TocItem[];
}

export default function TableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>("");

  // Track the active heading via IntersectionObserver (progressive enhancement).
  useEffect(() => {
    if (items.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav aria-label="Table of contents" className="not-prose my-6">
      <details className="group md:open:[&>summary]:hidden" open>
        <summary className="cursor-pointer list-none flex items-center justify-between py-2 text-sm font-semibold text-on-surface md:cursor-default md:pointer-events-none">
          <span>On this page</span>
          <span className="md:hidden text-on-surface-variant transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <ol className="mt-3 space-y-1.5 border-l border-outline-variant/30 pl-4 md:pl-3">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={`block text-sm py-1 transition-colors hover:text-primary focus:outline-none focus:text-primary ${
                  activeId === item.id
                    ? "text-primary font-medium"
                    : "text-on-surface-variant"
                }`}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ol>
      </details>
    </nav>
  );
}
