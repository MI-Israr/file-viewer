import Link from "next/link";
import FileViewerLogo from "../shared/FileViewerLogo";
import {
  getLiveCategories,
  getViewersByCategory,
} from "@/config/viewerRegistry";

export default function Footer() {
  const categories = getLiveCategories().map((cat) => ({
    name: cat.label,
    path: cat.href,
    tools: getViewersByCategory(cat.id).filter((v) => v.showInFooter !== false),
  }));

  return (
    <footer className="w-full bg-surface-container-low border-t border-outline-variant/20 pt-10 md:pt-14 pb-6 md:pb-4 mt-auto">
      <div className="max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop">
        {/* Upper Section: 2-Row Layout (5 columns on desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-x-8 lg:gap-y-10">
          {/* Block 1: Brand Info */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-block focus:outline-none focus:ring-2 focus:ring-primary rounded-md"
              aria-label="Go to home page"
            >
              <FileViewerLogo />
            </Link>
            <p className="font-sans text-sm text-on-surface-variant leading-relaxed">
              FileViewerHub helps you open supported email, contact, archive,
              database, image, map and data files privately in your browser.
            </p>
          </div>

          {/* Blocks 2-10: Viewer Categories (Row 1 & Row 2) */}
          {categories.map((category) => (
            <div key={category.name} className="space-y-3">
              <details
                className="group/accordion border-b border-outline-variant/20 md:border-b-0 pb-2 md:pb-0"
                open
              >
                <summary className="font-sans text-base font-semibold cursor-pointer md:cursor-default list-none flex justify-between items-center py-2 md:py-0 mb-0 md:mb-3 focus:outline-none focus:ring-2 focus:ring-primary rounded-md md:pointer-events-none">
                  <Link
                    href={category.path || "/categories"}
                    className="text-primary hover:text-primary-container focus:outline-none focus:underline transition-colors inline-flex items-center group pointer-events-auto"
                  >
                    <span>{category.name}</span>
                  </Link>
                  <span className="text-on-surface-variant transition-transform group-open/accordion:rotate-180 md:hidden">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </summary>
                <ul className="mt-2 md:mt-0 space-y-2 md:space-y-2.5 pl-2 md:pl-0 pb-2 md:pb-0">
                  {category.tools.map((tool) => (
                    <li key={tool.slug}>
                      <Link
                        href={tool.slug}
                        className="text-on-surface-variant hover:text-on-surface hover:translate-x-0.5 focus:text-primary transition-all duration-150 font-sans text-sm inline-block py-1 md:py-0.5"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          ))}
        </div>

        {/* Divider */}
        <hr className="mt-8 mb-4 md:mt-10 md:mb-4 border-outline-variant/20" />

        {/* Bottom Navigation Row */}
        <nav
          aria-label="Footer Navigation"
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 md:gap-8"
        >
          {/* Left Side */}
          <ul className="flex flex-wrap items-center gap-4 md:gap-6">
            <li>
              <Link
                href="/categories"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                All Viewers
              </Link>
            </li>
            <li>
              <Link
                href="/blog"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Blog
              </Link>
            </li>
            <li>
              <Link
                href="/about"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                About
              </Link>
            </li>
            <li>
              <Link
                href="/contact"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Contact
              </Link>
            </li>
          </ul>

          {/* Right Side */}
          <ul className="flex flex-wrap items-center gap-4 md:gap-6">
            <li>
              <Link
                href="/privacy"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Privacy
              </Link>
            </li>
            <li>
              <Link
                href="/terms"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Terms
              </Link>
            </li>
            <li>
              <Link
                href="/cookie-policy"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Cookies
              </Link>
            </li>
            <li>
              <Link
                href="/compliance"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Compliance
              </Link>
            </li>
            <li>
              <Link
                href="/team"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Team
              </Link>
            </li>
            <li>
              <Link
                href="/editorial-policy"
                className="text-on-surface-variant hover:text-on-surface focus:text-primary transition-colors font-sans text-sm font-medium"
              >
                Editorial Policy
              </Link>
            </li>
          </ul>
        </nav>

        {/* Copyright Row */}
        <div className="mt-4 text-xs md:text-sm text-on-surface-variant/60 font-sans">
          © {new Date().getFullYear()} FileViewerHub. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
