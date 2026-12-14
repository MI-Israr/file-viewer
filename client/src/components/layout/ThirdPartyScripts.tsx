"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

/**
 * Third-party analytics.
 *
 * Kept in a Client Component so the pathname check costs nothing: reading
 * headers() in the root layout would opt every page out of static
 * rendering, which this SEO-driven site depends on.
 *
 * Skipped entirely on /embed and /s routes — those render inside other
 * people's pages, where duplicate pageviews are wrong.
 *
 * The chatgrain widget that used to load here has been removed: FileViewerHub
 * now has its own assistant (components/support/SupportWidget), which answers
 * from the viewer registry and raises tickets into this app's own admin area.
 *
 * NOTE: this removal has been lost to a branch merge once already. If a
 * third-party chat bubble reappears on the site, check here first.
 */
export default function ThirdPartyScripts() {
  const pathname = usePathname();

  if (pathname.startsWith("/embed") || pathname.startsWith("/s/")) {
    return null;
  }

  return (
    <>
      <Script
        src="https://analytics.ahrefs.com/analytics.js"
        data-key="QRUYNLwatcflafFVI1X0Bw"
        strategy="afterInteractive"
      />
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-1P15LWXE0M"
        strategy="lazyOnload"
      />
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-0D1JW0JBEE"
        strategy="lazyOnload"
      />
      <Script id="google-analytics" strategy="lazyOnload">
        {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-1P15LWXE0M');
            gtag('config', 'G-0D1JW0JBEE');
          `}
      </Script>
    </>
  );
}
