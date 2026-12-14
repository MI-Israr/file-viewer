"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

/**
 * Loads the support assistant, but not everywhere and not eagerly.
 *
 * Two constraints:
 *  - The widget must not appear on /embed or /s. Those render inside other
 *    people's pages, and dropping a support bubble onto a customer's site is
 *    exactly the behaviour that made the third-party widget a problem.
 *  - It must not cost anything on first paint. This is an SEO-driven site, so
 *    the assistant is code-split and client-only; the launcher appears once
 *    the bundle arrives.
 */
const SupportWidget = dynamic(() => import("./SupportWidget"), { ssr: false });

export default function SupportWidgetMount() {
  const pathname = usePathname();

  if (pathname.startsWith("/embed") || pathname.startsWith("/s/")) {
    return null;
  }
  // The admin area has its own ticket queue; a help bubble there is noise.
  if (pathname.startsWith("/admin")) return null;

  return <SupportWidget />;
}
