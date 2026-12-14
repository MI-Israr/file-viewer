import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The VPS deploy builds into a side directory and swaps it in only once the
  // build succeeds, so the live site keeps serving the previous build while
  // the new one compiles. `next start` never sets this, so it reads `.next`.
  distDir: process.env.NEXT_BUILD_DIR || ".next",
  // Use a leaner TypeScript config for production builds. Vitest still
  // uses the full `tsconfig.json` (so tests continue to be type-checked
  // by `npm test`). The production build's TypeScript pass no longer
  // scans test files or stale generated build directories, which were
  // the main contributors to the post-merge 6+ minute type-check spike.
  typescript: {
    tsconfigPath: "tsconfig.build.json",
    ignoreBuildErrors: false,
  },
  allowedDevOrigins: ["192.168.100.146"],
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/favicon.ico",
        destination: "/icon.svg",
      },
      {
        source: "/duckdb-browser-eh.worker.js.map",
        destination: "/wasm/duckdb/duckdb-browser-eh.worker.js.map",
      },
      {
        source: "/duckdb-browser-mvp.worker.js.map",
        destination: "/wasm/duckdb/duckdb-browser-mvp.worker.js.map",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/images/blog/:slug/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/samples/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex",
          },
        ],
      },
      {
        source: "/wasm/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Embeds are meant to be framed by other sites.
      {
        source: "/embed/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *",
          },
          {
            key: "X-Robots-Tag",
            value: "noindex",
          },
        ],
      },
      // Shared-file pages are handed out by link, not indexed.
      {
        source: "/s/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex",
          },
        ],
      },
      // Everything else must not be framable, so a hostile page cannot
      // overlay the viewers or the account area. Listed last and scoped
      // with a negative lookahead so it never overrides /embed above.
      {
        source: "/((?!embed).*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'",
          },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "wise-technologies-0b",

  project: "javascript-nextjs",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Source-map upload for client bundles. Set to false to skip the wider
  // client-file upload pass, which is the biggest contributor to
  // `runAfterProductionCompile` build time. Server-side source maps
  // are still uploaded by default, which is enough for production
  // error reporting and symbolication. See:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options
  widenClientFileUpload: false,

  // Uncomment to route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  // tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
