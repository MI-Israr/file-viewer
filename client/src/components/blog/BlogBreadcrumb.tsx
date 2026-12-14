/**
 * Lightweight breadcrumb for blog pages. Renders plain text for the category
 * (no category route in the initial release) and Next.js Links for Home/Blog.
 */

import Link from "next/link";
import { MdChevronRight } from "react-icons/md";

export interface BlogBreadcrumbItem {
  label: string;
  href?: string;
}

interface BlogBreadcrumbProps {
  items: BlogBreadcrumbItem[];
}

export default function BlogBreadcrumb({ items }: BlogBreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="max-w-280 mx-auto px-margin-mobile md:px-margin-desktop pt-6 md:pt-8"
    >
      <ol className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index} className="flex items-center gap-1">
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="hover:text-primary focus:outline-none focus:underline transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={isLast ? "text-on-surface font-medium" : ""}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
              {!isLast && (
                <MdChevronRight
                  className="text-on-surface-variant/60 shrink-0"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
