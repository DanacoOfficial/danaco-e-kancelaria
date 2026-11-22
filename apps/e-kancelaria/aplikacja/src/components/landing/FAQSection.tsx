// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { ChevronDown, MessageCircle, BookOpen, Scale, Info, HelpCircle, Building, ArrowRight } from "lucide-react";
import { faqItems } from "@/data/faq";
import { otworzDokumentPrawny } from "@/components/layout/legal-hub-zdarzenie";

const INFO_CATEGORIES = [
  { label: "Dokumenty prawne",          desc: "Regulamin, OWU, polityki, RODO",            panel: "regulamin",     icon: Scale },
  { label: "Informacje o firmie",       desc: "O nas, kontakt, kariera, bezpieczeństwo",   panel: "o-nas",         icon: Info },
  { label: "FAQ — najczęstsze pytania", desc: "Usługa, cennik, analiza, bezpieczeństwo",   panel: "faq-usluga",    icon: HelpCircle },
  { label: "Danaco Core (B2B)",         desc: "Dla kancelarii i firm prawniczych",         panel: "faq-b2b-platforma", icon: Building },
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [infoExpanded, setInfoExpanded] = useState(false);

  const openLegalPanel = (panel: string) => {
    otworzDokumentPrawny(panel);
  };

  const openChat = () => {
    window.dispatchEvent(new CustomEvent("chat:open"));
  };

  return (
    <section id="faq" className="py-24 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
          {/* Left */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">FAQ</span>
            </div>
            <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.1] mb-5">
              Częste pytania
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-6">
              Brak odpowiedzi na Twoje pytanie? Zapytaj — jesteśmy dostępni całą dobę.
            </p>
            <div className="space-y-3">
              <button
                type="button"
                onClick={openChat}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[var(--color-brand-primary)]/30 text-sm font-semibold text-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary)] hover:text-white transition-colors cursor-pointer"
              >
                <MessageCircle size={16} />
                Napisz do nas
              </button>
              <button
                type="button"
                onClick={() => setInfoExpanded(!infoExpanded)}
                aria-expanded={infoExpanded}
                aria-controls="info-categories"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-sm font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]/30 hover:text-[var(--color-brand-primary)] transition-colors cursor-pointer"
              >
                <BookOpen size={16} />
                Centrum Informacji — 50+ pytań
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-300 ${infoExpanded ? "rotate-180" : ""}`}
                />
              </button>

              {infoExpanded && (
                <div id="info-categories" className="space-y-1 pt-1 animate-fade-in">
                  {INFO_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.panel}
                        type="button"
                        onClick={() => openLegalPanel(cat.panel)}
                        className="group w-full flex items-start gap-3 p-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:border-[var(--color-brand-gold)]/40 hover:bg-[var(--color-brand-gold)]/[0.04] transition-all text-left cursor-pointer"
                      >
                        <Icon size={18} className="text-[var(--color-brand-gold)] mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[var(--color-text-primary)] flex items-center gap-1.5">
                            {cat.label}
                            <ArrowRight size={12} className="text-[var(--color-text-muted)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                          </p>
                          <p className="text-xs text-[var(--color-text-muted)] leading-snug">
                            {cat.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right — accordion */}
          <div className="space-y-0 divide-y divide-[var(--color-border-subtle)]">
            {faqItems.map((item, i) => (
              <div key={i}>
                <button
                  type="button"
                  id={`faq-question-${i}`}
                  onClick={() => setOpenIndex(openIndex === i ? null : i)}
                  className="w-full flex items-center justify-between py-5 text-left group"
                  aria-expanded={openIndex === i}
                  aria-controls={`faq-answer-${i}`}
                >
                  <span className="text-lg font-semibold pr-4 group-hover:text-[var(--color-brand-primary)] transition-colors">
                    {item.q}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${openIndex === i ? "rotate-180" : ""}`}
                  />
                </button>
                <div
                  id={`faq-answer-${i}`}
                  role="region"
                  aria-labelledby={`faq-question-${i}`}
                  aria-hidden={openIndex !== i}
                  className={`overflow-hidden transition-all duration-250 ${openIndex === i ? "max-h-96 pb-5" : "max-h-0"}`}
                >
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{item.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
