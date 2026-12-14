"use client";

import { useScrollAnimation } from "@/hooks/useScrollAnimation";

const stats = [
  {
    title: "Local File Processing",
    desc: "Supported contents are processed in your browser.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
        <line x1="2" y1="8" x2="22" y2="8" />
        <line x1="6" y1="21" x2="18" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
  {
    title: "No Server File Upload",
    desc: "Standard viewing requires zero server uploads.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
        <line x1="4" y1="10" x2="20" y2="10" />
        <line x1="4" y1="14" x2="20" y2="14" />
        <line x1="12" y1="7" x2="12" y2="7.01" />
        <line x1="12" y1="17" x2="12" y2="17.01" />
      </svg>
    ),
  },
  {
    title: "No Account Required",
    desc: "Use supported viewers without creating an account.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    title: "Built for Sensitive Files",
    desc: "Designed for personal, business & technical files.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 11 11 13 15 9" />
      </svg>
    ),
  },
];

export default function TrustStrip() {
  const section = useScrollAnimation<HTMLElement>();

  return (
    <section
      ref={section.ref}
      className="bg-surface-container-low py-5 md:py-6 border-y border-outline-variant/20 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4 md:gap-8">
          {stats.map((stat, i) => (
            <div
              key={stat.title}
              className={`flex flex-col items-center text-center scroll-fade-up stagger-${i + 1} ${
                section.isVisible ? "scroll-visible" : ""
              }`}
            >
              <span className="text-primary mb-2.5">
                {stat.icon}
              </span>
              
              <h4 className="text-sm md:text-base font-bold text-on-surface leading-tight tracking-tight">
                {stat.title}
              </h4>
              
              <p className="text-xs md:text-sm text-on-surface-variant mt-1 leading-normal">
                {stat.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
