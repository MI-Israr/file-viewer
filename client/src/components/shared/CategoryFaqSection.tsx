"use client";

import { useState } from "react";
import { MdExpandMore } from "react-icons/md";

export interface FaqItem {
  question: string;
  answer: string;
}

interface CategoryFaqSectionProps {
  faqs: FaqItem[];
  title?: string;
}

export default function CategoryFaqSection({
  faqs,
  title = "Frequently Asked Questions",
}: CategoryFaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="w-full max-w-5xl mb-16">
      <h2 className="text-xl font-bold text-on-surface mb-6">
        {title}
      </h2>
      <div className="space-y-4">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <details
              key={index}
              open={isOpen}
              className="glass-card rounded-xl border border-outline-variant/40 [html.light_&]:border-[#e6eaf0] p-5 md:p-6 group transition-all duration-300 bg-surface-container [html.light_&]:bg-white"
            >
              <summary
                onClick={(e) => {
                  e.preventDefault();
                  setOpenIndex((prev) => (prev === index ? null : index));
                }}
                className="flex justify-between items-center cursor-pointer font-sans text-base md:text-lg font-semibold select-none list-none [&::-webkit-details-marker]:hidden text-on-surface"
              >
                <h3 className="font-sans text-base md:text-lg font-semibold text-on-surface m-0 text-left flex-grow">
                  {faq.question.replace(/^###\s+/, "")}
                </h3>
                <MdExpandMore
                  className={`transition-transform duration-200 text-on-surface text-xl ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </summary>
              <div className="mt-4 text-on-surface-variant font-body-md text-sm md:text-base leading-relaxed text-left">
                {faq.answer}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
