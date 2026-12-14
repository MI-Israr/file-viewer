"use client";

import React from "react";
import Link from "next/link";
import {
  getViewerBySlug,
  getViewersByCategory,
  getCategoryById,
} from "@/config/viewerRegistry";

interface RelatedToolsProps {
  currentSlug: string;
}

export default function RelatedTools({ currentSlug }: RelatedToolsProps) {
  const currentViewer = getViewerBySlug(currentSlug);
  if (!currentViewer) return null;

  const category = getCategoryById(currentViewer.categoryKey);
  const related = getViewersByCategory(currentViewer.categoryKey).filter(
    (v) => v.slug !== currentViewer.slug,
  );

  if (related.length === 0) return null;

  return (
    <section
      id="related-viewers"
      className="py-9 md:py-12 bg-surface-container-low border-b border-outline-variant/10"
    >
      <div className="max-w-280 mx-auto px-3 md:px-8 space-y-6">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-on-surface">
          Related {category?.label || "Category"} Viewers
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
          {related.map((tool) => (
            <Link
              key={tool.slug}
              href={tool.slug}
              className="bg-surface-container [html.light_&]:bg-white hover:bg-surface-container-high [html.light_&]:hover:bg-[#f8fafc]/50 border border-outline-variant/40 [html.light_&]:border-[#e6eaf0] p-6 rounded-xl shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between group no-underline"
            >
              <div className="space-y-2">
                <h3 className="font-semibold text-on-surface text-base group-hover:text-primary transition-colors font-sans">
                  {tool.name}
                </h3>
                <p className="text-on-surface-variant text-xs md:text-sm leading-relaxed">
                  {tool.description || tool.purpose || tool.short}
                </p>
              </div>
              <span className="text-primary text-xs font-semibold mt-4 inline-flex items-center gap-1">
                Open &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
