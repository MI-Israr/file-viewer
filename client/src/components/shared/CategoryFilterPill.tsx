"use client";

import React from "react";
import Link from "next/link";

export interface CategoryFilterPillProps {
  /** Label text for the category */
  label: string;
  /** Optional count badge to display next to the label */
  count?: number;
  /** Active state for highlighting the current selected category */
  isActive?: boolean;
  /** Optional URL if the pill should function as a link */
  href?: string;
  /** Click handler when used as a button/tab */
  onClick?: (e: React.MouseEvent) => void;
  /** Optional ARIA role (e.g. 'tab') */
  role?: string;
  /** Optional ARIA selected state */
  ariaSelected?: boolean;
  /** Optional ARIA pressed state */
  ariaPressed?: boolean;
  /** Optional tooltip or accessible title */
  title?: string;
  /** Additional custom class names */
  className?: string;
}

/**
 * Reusable CategoryFilterPill component.
 * Renders either a Next.js `<Link>` (when `href` is provided) or an accessible `<button>`
 * with unified pill styling, count badge, and smooth active/hover states.
 */
export default function CategoryFilterPill({
  label,
  count,
  isActive = false,
  href,
  onClick,
  role,
  ariaSelected,
  ariaPressed,
  title,
  className = "",
}: CategoryFilterPillProps) {
  const baseClasses = `cursor-pointer group inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary whitespace-nowrap select-none no-underline ${
    isActive
      ? "bg-primary text-on-primary shadow-sm hover:bg-[#00b596] hover:shadow-md hover:-translate-y-0.5"
      : "bg-surface-container [html.light_&]:bg-white text-on-surface-variant border border-outline-variant/40 [html.light_&]:border-[#e6eaf0] hover:text-primary hover:border-primary/30 hover:bg-primary/5 hover:shadow-sm hover:-translate-y-0.5"
  } ${className}`.trim();

  const badgeClasses = `text-[11px] font-bold px-1.5 py-0.5 rounded-full transition-colors ${
    isActive
      ? "bg-on-primary/20 text-on-primary"
      : "bg-surface-variant/50 [html.light_&]:bg-[#f0f3f2] text-on-surface-variant group-hover:bg-primary/10 group-hover:text-primary"
  }`;

  const content = (
    <>
      <span>{label}</span>
      {count !== undefined && <span className={badgeClasses}>{count}</span>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={baseClasses}
        role={role}
        aria-selected={ariaSelected}
        aria-pressed={ariaPressed}
        title={title}
        onClick={onClick}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={baseClasses}
      role={role}
      aria-selected={ariaSelected}
      aria-pressed={ariaPressed ?? (role === "tab" ? undefined : isActive)}
      title={title}
    >
      {content}
    </button>
  );
}
