"use client";

import React from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";

const steps = [
  {
    num: 1,
    title: "Choose a File",
    body: "Drop a supported file or select one from your device.",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    num: 2,
    title: "Open It",
    body: "FileViewerHub loads the appropriate browser-based viewer.",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
  {
    num: 3,
    title: "Work With It",
    body: "Search, inspect, extract, export, or sanitize when supported.",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
  },
];

export default function HowItWorksSection() {
  const header = useScrollAnimation<HTMLDivElement>();
  const grid = useScrollAnimation<HTMLDivElement>();

  return (
    <section
      id="how-it-works"
      className="py-[48px] bg-surface-container transition-colors duration-300 border-t border-outline-variant/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <div
          ref={header.ref}
          className={`text-center max-w-2xl mx-auto mb-10 md:mb-12 scroll-fade-up ${
            header.isVisible ? "scroll-visible" : ""
          }`}
        >
          <h2 className="font-display-lg text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-bold tracking-tight text-on-surface leading-tight">
            Three Steps, No Friction
          </h2>
        </div>

        <div
          ref={grid.ref}
          className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6"
        >
          {steps.map((step, i) => (
            <div
              key={step.num}
              className={`relative py-7 px-6 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-xs scroll-fade-up stagger-${
                i + 1
              } ${grid.isVisible ? "scroll-visible" : ""}`}
            >
              <span className="absolute top-5 right-5 text-2xl font-bold leading-none text-on-surface-variant/15 select-none pointer-events-none font-mono">
                0{step.num}
              </span>

              <span className="inline-grid place-items-center w-11 h-11 rounded-xl bg-primary/10 text-primary mb-4">
                {step.icon}
              </span>

              <h3 className="text-lg font-semibold tracking-tight text-on-surface leading-snug">
                {step.title}
              </h3>

              <p className="mt-2 text-xs md:text-sm text-on-surface-variant leading-relaxed">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
