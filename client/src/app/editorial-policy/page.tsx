import type { Metadata } from "next";
import Link from "next/link";

import TopNavBar from "@/components/layout/TopNavBar";
import Footer from "@/components/layout/Footer";
import BlogBreadcrumb from "@/components/blog/BlogBreadcrumb";
import { buildEditorialPolicyMetadata } from "@/lib/blog/blogMetadata";

export const metadata: Metadata = buildEditorialPolicyMetadata();

export default function EditorialPolicyPage() {
  return (
    <>
      <TopNavBar />
      <BlogBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Editorial Policy" }]}
      />

      <main className="max-w-3xl mx-auto px-margin-mobile md:px-margin-desktop pt-8 md:pt-10 pb-16">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-on-surface">
          Editorial Policy
        </h1>

        <div className="prose prose-lg dark:prose-invert max-w-none mt-8 prose-a:text-primary prose-a:no-underline hover:prose-a:underline">
          <p>
            FileViewerHub guides are created to help users open, inspect,
            troubleshoot and understand supported file formats.
          </p>

          <p>
            Articles may be prepared with assistance from research and writing
            tools, but content is reviewed before publication. Technical claims
            should be checked against official documentation, reliable sources
            or practical viewer testing.
          </p>

          <p>
            Where relevant, guides identify the operating systems, browsers or
            viewer features used during testing.
          </p>

          <p>
            Publication and modification dates are updated only when meaningful
            changes are made.
          </p>

          <p>
            FileViewerHub does not publish fabricated reviews, ratings, test
            results, credentials or compatibility claims.
          </p>

          <p>
            Content may contain limitations because file formats can vary
            between software versions and producers. Users should review the
            relevant viewer page for current support details.
          </p>

          <h2>Privacy and testing</h2>
          <p>
            Supported file contents are processed locally in your browser for
            standard viewing and are not uploaded to FileViewerHub servers.
            Limited technical diagnostics may be processed when a viewer fails,
            without including filenames or file contents.
          </p>

          <h2>Related pages</h2>
          <ul>
            <li>
              <Link href="/about">About FileViewerHub</Link>
            </li>
            <li>
              <Link href="/contact">Contact</Link>
            </li>
            <li>
              <Link href="/privacy">Privacy Policy</Link>
            </li>
            <li>
              <Link href="/blog">Blog</Link>
            </li>
          </ul>
        </div>
      </main>

      <Footer />
    </>
  );
}
