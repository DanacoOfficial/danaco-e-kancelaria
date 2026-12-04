// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, X, FileText, CreditCard, Download, ArrowRight } from "lucide-react";
import { METODY_PLATNOSCI_PASEK, opisMetodPlatnosci } from "@/data/metody-platnosci";
import { useModal } from "@/hooks/useModal";
import { NAJTANSZY_PAKIET, NAJTANSZY_PAKIET_Z_PISMEM, NAJTANSZY_PAKIET_ZE_STRATEGIA } from "@/data/plans";
import { CZAS_ANALIZY, OPIS_CZASU_ANALIZY } from "@/data/czas-realizacji";

const steps = [
  {
    num: "01",
    icon: FileText,
    time: "~2 min",
    title: "Wyślij zgłoszenie",
    desc: "Wybierz rodzaj sprawy, odpowiedz na pytania i dodaj dokumenty. Własnymi słowami — o każdej porze dnia i nocy.",
    accent: false,
    details: "Nasz formularz prowadzi Cię krok po kroku. Wybierasz kategorię sprawy, odpowiadasz na kilka prostych pytań i wgrywasz dokumenty. Nie musisz znać terminów prawnych — opisz sytuację swoimi słowami. System dostosuje pytania do Twojej sprawy.",
    bullets: ["Formularz dostępny 24/7", "Pytania dopasowane do rodzaju sprawy", "Upload dokumentów PDF, JPG, DOCX", "Brak rejestracji — wystarczy email"],
  },
  {
    num: "02",
    icon: CreditCard,
    time: "~1 min",
    title: "Opłać analizę",
    desc: "Kartą, BLIKiem, Google Pay lub Apple Pay. Jedna opłata — bez ukrytych kosztów, bez abonamentu.",
    accent: false,
    details: `Płatność jednorazowa — od ${NAJTANSZY_PAKIET.price} zł netto. Obsługujemy: ${opisMetodPlatnosci()}. Żadnych abonamentów, żadnych ukrytych opłat.`,
    bullets: [METODY_PLATNOSCI_PASEK, `Jedna opłata: od ${NAJTANSZY_PAKIET.price} zł netto`, "Bezpieczne płatności Stripe", "Bez abonamentu i ukrytych kosztów"],
  },
  {
    num: "03",
    icon: Download,
    time: `do ${CZAS_ANALIZY.minuty} min`,
    title: "Pobierz wynik",
    desc: `${OPIS_CZASU_ANALIZY} Analiza w zakresie wybranego pakietu, spersonalizowana do Twojej sprawy.`,
    accent: true,
    details: `${OPIS_CZASU_ANALIZY} Otrzymujesz analizę prawną w zakresie wybranego pakietu: ocenę sytuacji, podstawy prawne i rekomendację kroków. Strategię daje pakiet od ${NAJTANSZY_PAKIET_ZE_STRATEGIA.price} zł netto, gotowe pismo procesowe w PDF — pakiet od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto. Wynik wysyłamy też na email.`,
    bullets: ["Analiza z podstawami prawnymi", `Gotowe pismo procesowe: od ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto`, "Orzecznictwo w pakietach z orzecznictwem", "PDF do pobrania + email"],
  },
];

export default function HowItWorks() {
  const [selected, setSelected] = useState<(typeof steps)[0] | null>(null);
  const kontenerRef = useModal<HTMLDivElement>(selected !== null, () => setSelected(null));

  return (
    <section id="jak-to-dziala" className="py-24 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
          <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
            Jak to działa
          </span>
        </div>
        <div className="mb-14 max-w-lg">
          <h2 className="text-5xl md:text-6xl font-bold leading-[1.1] mb-4 font-display">
            Trzy kroki. Bez komplikacji
          </h2>
          <p className="text-xl text-[var(--color-text-secondary)]">
            Nie musisz zakładać konta ani znać przepisów. Opisz co się stało — resztą zajmiemy się my
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {steps.map((step, i) => (
            <div key={step.num} className="relative flex group">
              <div
                className={`flex-1 p-8 border relative overflow-hidden text-left transition-all duration-500 hover:shadow-xl hover:-translate-y-1 ${
                  step.accent
                    ? "bg-[var(--color-brand-gold)]/50 border-[var(--color-brand-gold)]/35 text-[var(--color-text-primary)] rounded-[1.5rem] hover:bg-[var(--color-brand-gold)]/60"
                    : "bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] rounded-[var(--radius-card)] hover:border-[var(--color-brand-gold)]/30"
                }`}
              >
                <div className="absolute top-3 right-4 z-10 text-xs font-bold opacity-40 group-hover:opacity-60 transition-opacity znak-marki" aria-hidden="true" />
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--color-brand-gold)]/0 via-[var(--color-brand-gold)]/40 to-[var(--color-brand-gold)]/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-white/10 via-transparent to-transparent" />
                <div
                  className={`absolute top-2 right-4 text-[8rem] md:text-[10rem] font-bold leading-none transition-all duration-700 group-hover:scale-110 group-hover:translate-x-1 ${
                    step.accent ? "text-[var(--color-brand-gold-dark)] opacity-30" : "text-[var(--color-brand-gold)] opacity-15 group-hover:opacity-20"
                  }`}
                 
                >
                  {step.num}
                </div>

                <div className="relative z-10 pt-10">
                  {/* Icon */}
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 transition-all duration-500 group-hover:scale-110 ${
                    step.accent ? "bg-[var(--color-brand-gold-dark)]/20" : "bg-[var(--color-brand-primary)]/10"
                  }`}>
                    <step.icon size={20} className={step.accent ? "text-[var(--color-brand-gold-darker)]" : "text-[var(--color-brand-primary)]"} />
                  </div>

                  <h3 className="text-lg font-bold mb-3 transition-colors duration-300 group-hover:text-[var(--color-brand-primary)]">
                    {step.title}
                  </h3>
                  <p className={`text-sm leading-relaxed ${step.accent ? "text-[#0C1F14]/70" : "text-[var(--color-text-secondary)]"}`}>
                    {step.desc}
                  </p>
                  {/* Szczegóły w HTML (bez JS i dla wyszukiwarek); okno jest tylko dodatkiem */}
                  <details className="mt-4 mb-8 text-sm">
                    <summary className="cursor-pointer text-xs font-semibold text-[var(--color-brand-primary)]">Co dokładnie się dzieje</summary>
                    <p className={`mt-2 leading-relaxed ${step.accent ? "text-[#0C1F14]/80" : "text-[var(--color-text-secondary)]"}`}>{step.details}</p>
                    <ul className="mt-2 list-disc pl-5 space-y-1">
                      {step.bullets.map((b) => <li key={b}>{b}</li>)}
                    </ul>
                  </details>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setSelected(step)}
                    className="mb-6 flex items-center gap-1 text-xs font-medium text-[var(--color-brand-primary)] cursor-pointer"
                  >
                    Dowiedz się więcej<span className="sr-only">: {step.title}</span>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
                      <path d="M2 6h7m0 0L6 3m3 3L6 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>

                {/* Time badge — bottom right */}
                <span className={`absolute bottom-4 right-4 text-[11px] font-bold px-2.5 py-1 rounded-full tracking-wide z-10 ${
                  step.accent
                    ? "bg-white/70 text-[var(--color-brand-gold-darker)]"
                    : "bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)]"
                }`}>
                  ⚡ {step.time}
                </span>
              </div>

              {i < steps.length - 1 && (
                <div className="hidden md:flex items-center justify-center absolute -right-3.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-[var(--color-bg-page)] border border-[var(--color-border-default)] text-[var(--color-text-muted)]">
                  <ChevronRight size={14} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* CTA pod krokami */}
        <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-start gap-3">
          <Link
            href="/zgloszenie"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-md"
          >
            Rozpocznij analizę
            <ArrowRight size={16} />
          </Link>
          <Link
            href="/przyklad-analizy"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold-ink)]/60 text-[var(--color-brand-gold-ink)] font-semibold hover:bg-[var(--color-brand-gold)]/10 transition-colors"
          >
            Zobacz przykład analizy
          </Link>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            ref={kontenerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="krok-tytul"
            className="relative w-full max-w-lg bg-[var(--color-bg-surface)] rounded-2xl shadow-2xl animate-scale-in overflow-hidden"
          >
            <div className="flex items-center gap-4 px-7 pt-7 pb-4">
              <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-primary)]/10 flex items-center justify-center">
                <selected.icon size={24} className="text-[var(--color-brand-primary)]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-xs font-bold text-[var(--color-brand-gold-ink)] uppercase tracking-wider">Krok {selected.num}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)]">⚡ {selected.time}</span>
                </div>
                <h3 id="krok-tytul" className="text-xl font-bold">{selected.title}</h3>
              </div>
              <button type="button" aria-label="Zamknij szczegóły" onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)] transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="px-7 pb-7">
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-5">{selected.details}</p>
              <div className="space-y-2.5">
                {selected.bullets.map((b) => (
                  <div key={b} className="flex items-center gap-2.5 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-brand-gold)]" />
                    <span className="font-medium">{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
