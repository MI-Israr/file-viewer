import React from "react";
import Link from "next/link";
import { MdArrowForward } from "react-icons/md";
import { getLatestPosts } from "@/lib/blog/blogLoader";
import BlogCard from "@/components/blog/BlogCard";

export default function HomeLatestGuides() {
  const latest = getLatestPosts(3);
  if (latest.length < 3) return null;

  return (
    <section className="py-[48px] bg-surface transition-colors duration-300 border-t border-outline-variant/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Centered Section Intro (No Eyebrow) */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
          <h2 className="font-display-lg text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-bold tracking-tight text-on-surface leading-tight">
            File Format Guides
          </h2>
          <p className="mt-3 text-sm md:text-base text-on-surface-variant leading-relaxed">
            Practical guides for opening, troubleshooting, and working with difficult
            file formats.
          </p>
        </div>

        {/* 3 Guide Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {latest.map((guide) => (
            <BlogCard key={guide.slug} article={guide} />
          ))}
        </div>

        {/* Centered Link Below Cards */}
        <div className="mt-10 text-center">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/40 hover:border-primary/50 text-sm font-semibold text-primary transition-all duration-200 group/link"
          >
            <span>Browse All Guides</span>
            <MdArrowForward className="w-4 h-4 transition-transform group-hover/link:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
