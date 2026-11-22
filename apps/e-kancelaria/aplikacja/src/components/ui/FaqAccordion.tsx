// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
}

interface FaqAccordionProps {
  items: FaqItem[];
}

export default function FaqAccordion({ items }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const prefiks = useId();

  return (
    <div className="divide-y divide-[var(--color-border-subtle)]">
      {items.map((item, i) => (
        <div key={i}>
          <button
            type="button"
            id={`${prefiks}-p${i}`}
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            className="w-full flex items-center justify-between py-5 text-left group cursor-pointer"
            aria-expanded={openIndex === i}
            aria-controls={`${prefiks}-o${i}`}
          >
            <span
              className="text-base font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-primary)] transition-colors pr-4"
            >
              {item.q}
            </span>
            <ChevronDown
              aria-hidden="true"
              size={20}
              className={`shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${
                openIndex === i ? "rotate-180 text-[var(--color-brand-primary)]" : ""
              }`}
            />
          </button>
          <div
            id={`${prefiks}-o${i}`}
            role="region"
            aria-labelledby={`${prefiks}-p${i}`}
            aria-hidden={openIndex !== i}
            className={`overflow-hidden transition-all duration-300 ease-in-out ${
              openIndex === i ? "max-h-96 pb-5" : "max-h-0"
            }`}
          >
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              {item.a}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
