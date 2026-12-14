"use client";

import React, { useState } from "react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";
import { MdExpandMore } from "react-icons/md";

interface FaqItem {
  question: string;
  answer: string;
}

const faqs: FaqItem[] = [
  {
    question: "Do I need to install anything?",
    answer:
      "No. FileViewerHub runs directly in your modern web browser. Some advanced viewers load browser-side WebAssembly when needed, but no desktop software or browser extensions are required.",
  },
  {
    question: "Are my files uploaded to a server?",
    answer:
      "Supported file contents are processed locally in your browser for standard viewing and are not uploaded to FileViewerHub servers. Limited technical diagnostics may be processed when a viewer fails, without capturing file contents.",
  },
  {
    question: "Which file formats are supported?",
    answer:
      "FileViewerHub supports specialized formats across email, contacts, databases, structured data, maps and GPS, finance, images, developer files, documents, and 3D models. Use the viewer browser above to explore all supported extensions.",
  },
  {
    question: "Can I search and query file contents?",
    answer:
      "Yes. Viewers provide interactive tools tailored to each format, such as text search, table filters, SQL query consoles for SQLite, and GPS elevation profiles.",
  },
  {
    question: "Can I extract or export data from files?",
    answer:
      "Yes. Depending on the viewer, you can copy text and table rows, extract email attachments, convert images (e.g. HEIC to JPEG), or export structured data to CSV and JSON formats.",
  },
  {
    question: "Does FileViewerHub work on Windows, Mac and mobile?",
    answer:
      "Yes. Because viewers run in standard modern web browsers (Chrome, Safari, Firefox, Edge), FileViewerHub works seamlessly across macOS, Windows, Linux, iOS, and Android.",
  },
  {
    question: "Is FileViewerHub free to use?",
    answer:
      "Yes. FileViewerHub is free to use for viewing, searching, and analyzing supported files with no sign-up or subscription required.",
  },
  {
    question: "Do I need Microsoft Outlook or other desktop software?",
    answer:
      "No. FileViewerHub functions independently, allowing you to open Outlook MSG files, MBOX archives, Access databases, and other proprietary formats without installing the original software.",
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const headerAnim = useScrollAnimation<HTMLDivElement>();
  const listAnim = useScrollAnimation<HTMLDivElement>();

  return (
    <section
      id="faq"
      className="py-[48px] bg-surface-container-low/40 transition-colors duration-300 border-t border-outline-variant/20"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "@id": "https://fileviewerhub.com/#faq",
            isPartOf: {
              "@id": "https://fileviewerhub.com/#webpage",
            },
            mainEntity: faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })),
          }),
        }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Centered Section Intro (No Eyebrow) */}
        <div
          ref={headerAnim.ref}
          className={`text-center max-w-2xl mx-auto mb-10 md:mb-14 scroll-fade-up ${
            headerAnim.isVisible ? "scroll-visible" : ""
          }`}
        >
          <h2 className="font-display-lg text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-bold tracking-tight text-on-surface leading-tight">
            Frequently Asked Questions
          </h2>
        </div>

        {/* Larger & More Prominent Accordion Container (max-w-5xl) */}
        <div
          ref={listAnim.ref}
          className="max-w-5xl mx-auto space-y-4"
        >
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`glass-card rounded-2xl border border-outline-variant/35 [html.light_&]:border-[#e2e7ec] p-5 sm:p-6 md:p-6 transition-all duration-200 group scroll-fade-up stagger-${
                  (index % 4) + 1
                } ${listAnim.isVisible ? "scroll-visible" : ""}`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenIndex((prev) => (prev === index ? null : index))
                  }
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${index}`}
                  id={`faq-question-${index}`}
                  className="flex w-full justify-between items-center cursor-pointer font-sans text-base md:text-[1.1rem] font-semibold select-none text-on-surface text-left focus:outline-none gap-4"
                >
                  <span className="leading-snug">{faq.question}</span>
                  <MdExpandMore
                    className={`transition-transform duration-200 text-on-surface-variant text-2xl flex-shrink-0 ${
                      isOpen ? "rotate-180 text-primary" : ""
                    }`}
                  />
                </button>
                <div
                  id={`faq-answer-${index}`}
                  role="region"
                  aria-labelledby={`faq-question-${index}`}
                  hidden={!isOpen}
                  className="mt-3.5 pt-3 border-t border-outline-variant/15 text-on-surface-variant text-sm md:text-[15px] leading-relaxed text-left font-sans"
                >
                  {faq.answer}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
