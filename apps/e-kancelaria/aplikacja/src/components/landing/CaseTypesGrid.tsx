// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import Link from "next/link";
import { X, ArrowRight,
  HardHat, ShieldAlert, Car, Gavel, Scale, Heart,
  Baby, Banknote, Building2, ShoppingCart, Briefcase, Landmark,
} from "lucide-react";
import type { LucideProps } from "lucide-react";
import { useModal } from "@/hooks/useModal";

interface GridCaseType {
  icon: React.ComponentType<LucideProps>;
  title: string;
  desc: string;
  details: string;
  examples: string[];
}

const caseTypes: GridCaseType[] = [
  {
    icon: HardHat,
    title: "Prawo budowlane i BHP",
    desc: "Pozwolenia na budowę, samowola budowlana, odbiory techniczne, bezpieczeństwo i higiena pracy",
    details: "Analizujemy decyzje administracyjne dotyczące pozwoleń na budowę, spory z inspektorami nadzoru budowlanego, kary za samowolę budowlaną oraz naruszenia przepisów BHP. Przygotujemy odwołania i pisma procesowe.",
    examples: ["Odwołanie od decyzji PINB", "Legalizacja samowoli budowlanej", "Spór z wykonawcą budowlanym"],
  },
  {
    icon: Car,
    title: "Wypadki i odszkodowania",
    desc: "Szkody komunikacyjne, OC, zadośćuczynienie, błędy medyczne, wypadki przy pracy",
    details: "Pomagamy w dochodzeniu odszkodowań za wypadki komunikacyjne, błędy medyczne i wypadki przy pracy. Analizujemy polisy OC/AC, wyliczamy wysokość roszczeń i przygotowujemy pisma do ubezpieczycieli.",
    examples: ["Odwołanie od decyzji ubezpieczyciela", "Wezwanie do zapłaty odszkodowania", "Zadośćuczynienie za błąd medyczny"],
  },
  {
    icon: ShieldAlert,
    title: "Prawo karne i postępowanie",
    desc: "Obrona w sprawach karnych, zarzuty, przesłuchania, tymczasowe aresztowanie, apelacje",
    details: "Analizujemy akta sprawy karnej, oceniamy zasadność zarzutów, przygotowujemy linię obrony. Pomagamy na każdym etapie — od przesłuchania po apelację od wyroku.",
    examples: ["Analiza aktu oskarżenia", "Przygotowanie do przesłuchania", "Apelacja od wyroku karnego"],
  },
  {
    icon: Scale,
    title: "Prawo cywilne i postępowanie",
    desc: "Nakazy zapłaty, windykacja, sprzeciwy, umowy, zobowiązania, spory cywilne",
    details: "Obsługujemy pełne spektrum spraw cywilnych — od sprzeciwów od nakazów zapłaty, przez analizę umów, po spory o niewykonanie zobowiązań. Pakiety z pismem zawierają gotowe pismo procesowe.",
    examples: ["Sprzeciw od nakazu zapłaty", "Pozew o zapłatę", "Analiza umowy pod kątem klauzul abuzywnych"],
  },
  {
    icon: Heart,
    title: "Prawo rodzinne i nieletnich",
    desc: "Rozwód, separacja, władza rodzicielska, kontakty z dzieckiem, sprawy nieletnich",
    details: "Analizujemy sytuację prawną w sprawach rodzinnych — rozwody, ustalanie kontaktów z dzieckiem, ograniczenie władzy rodzicielskiej. Przygotowujemy pisma i strategię postępowania.",
    examples: ["Pozew o rozwód", "Wniosek o ustalenie kontaktów", "Ograniczenie władzy rodzicielskiej"],
  },
  {
    icon: Banknote,
    title: "Alimenty i sprawy majątkowe",
    desc: "Alimenty, podział majątku, rozdzielność majątkowa, zachowek, spadki, darowizny",
    details: "Pomagamy w sprawach alimentacyjnych, podziale majątku po rozwodzie, zachowku i sprawach spadkowych. Wyliczamy kwoty, analizujemy dokumenty i przygotowujemy pisma.",
    examples: ["Pozew o alimenty", "Wniosek o podział majątku", "Roszczenie o zachowek"],
  },
  {
    icon: Building2,
    title: "Prawo spółek handlowych",
    desc: "Rejestracja spółek, KRS, umowy wspólników, odpowiedzialność zarządu, przekształcenia",
    details: "Analizujemy umowy spółek, regulaminy zarządów, odpowiedzialność członków organów. Pomagamy w sporach korporacyjnych i procesach przekształceniowych.",
    examples: ["Analiza umowy spółki", "Spór wspólników", "Odpowiedzialność zarządu za zobowiązania"],
  },
  {
    icon: ShoppingCart,
    title: "Prawo konsumenckie",
    desc: "Reklamacje, odstąpienie od umowy, gwarancja, nieuczciwe praktyki sprzedawców",
    details: "Chronimy prawa konsumentów — analizujemy reklamacje, pomagamy w odstąpieniu od umowy, walczymy z nieuczciwymi praktykami sprzedawców i usługodawców.",
    examples: ["Reklamacja towaru", "Odstąpienie od umowy zawartej na odległość", "Skarga na nieuczciwe praktyki"],
  },
  {
    icon: Briefcase,
    title: "Prawo pracy i socjalne",
    desc: "Wypowiedzenie umowy, mobbing, wynagrodzenie, świadczenia socjalne, ZUS, zasiłki",
    details: "Analizujemy wypowiedzenia, umowy o pracę, roszczenia o mobbing i dyskryminację. Pomagamy też w sprawach ZUS, zasiłkach i świadczeniach socjalnych.",
    examples: ["Odwołanie od wypowiedzenia", "Roszczenie o zaległe wynagrodzenie", "Odwołanie od decyzji ZUS"],
  },
  {
    icon: Landmark,
    title: "Prawo skarbowe",
    desc: "Kontrole skarbowe, podatki, odwołania od decyzji US, postępowanie podatkowe, VAT",
    details: "Pomagamy w sporach z urzędem skarbowym, analizujemy decyzje podatkowe, przygotowujemy odwołania. Obsługujemy sprawy PIT, CIT, VAT i postępowania egzekucyjne.",
    examples: ["Odwołanie od decyzji US", "Sprzeciw wobec kontroli skarbowej", "Korekta deklaracji podatkowej"],
  },
  {
    icon: Baby,
    title: "Prawo opiekuńcze",
    desc: "Opieka, kuratela, ubezwłasnowolnienie, adopcja, piecza zastępcza",
    details: "Analizujemy sprawy dotyczące opieki prawnej, kurateli, ubezwłasnowolnienia i adopcji. Przygotowujemy wnioski do sądu opiekuńczego z pełnym uzasadnieniem prawnym.",
    examples: ["Wniosek o ubezwłasnowolnienie", "Ustanowienie opieki prawnej", "Wniosek adopcyjny"],
  },
  {
    icon: Gavel,
    title: "Inne sprawy prawne",
    desc: "Ochrona dóbr osobistych, mediacje, prawo administracyjne, skargi, wnioski",
    details: "Nie ma tu Twojej kategorii? Opisz sprawę własnymi słowami — nasz system przeanalizuje ją niezależnie od kategorii i znajdzie odpowiednie przepisy oraz orzecznictwo.",
    examples: ["Ochrona dóbr osobistych", "Skarga do WSA", "Wniosek o mediację"],
  },
];

export default function CaseTypesGrid() {
  const [selected, setSelected] = useState<GridCaseType | null>(null);
  const kontenerRef = useModal<HTMLDivElement>(selected !== null, () => setSelected(null));

  return (
    <section id="jakie-sprawy" className="py-24 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        {/* Gold label */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
          <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
            Jakie sprawy
          </span>
        </div>

        <h2
          className="text-5xl md:text-6xl font-bold mb-5 font-display"
        >
          Rodzaje spraw
        </h2>
        <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-14">
          Wybierz kategorię najbliższą Twojej sytuacji — resztą zajmiemy się my.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {caseTypes.map((ct, i) => (
            <div
              key={ct.title}
              className="group p-6 pt-8 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1.5 hover:border-[var(--color-brand-primary)]/30 relative overflow-hidden text-left"
            >
              {/* Mini logo top-right */}
              <div className="absolute top-3 right-4 z-10 text-xs font-bold opacity-30 group-hover:opacity-50 transition-opacity znak-marki" aria-hidden="true" />

              {/* Gold top accent line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--color-brand-gold)]/0 via-[var(--color-brand-gold)]/40 to-[var(--color-brand-gold)]/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

              {/* Background index number */}
              <div
                aria-hidden="true"
                data-numer={String(i + 1).padStart(2, "0")}
                className="numer-tla absolute -bottom-4 -right-2 text-[7rem] font-bold text-[var(--color-brand-primary)]/[0.04] leading-none transition-all duration-700 group-hover:text-[var(--color-brand-gold)]/[0.08] group-hover:scale-110 font-display"
              />

              {/* Hover glow */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />

              {/* Icon with gradient bg */}
              <div className="relative z-10 w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--color-brand-primary)]/10 to-[var(--color-brand-primary)]/5 flex items-center justify-center mb-5 transition-all duration-500 group-hover:from-[var(--color-brand-primary)]/20 group-hover:to-[var(--color-brand-gold)]/10 group-hover:scale-110 group-hover:shadow-md">
                <ct.icon size={22} className="text-[var(--color-brand-primary)] transition-transform duration-500 group-hover:scale-110" />
              </div>

              <h3 className="relative z-10 text-xl font-bold mb-2 transition-colors duration-300 group-hover:text-[var(--color-brand-primary)]">
                {ct.title}
              </h3>
              <p className="relative z-10 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {ct.desc}
              </p>

              {/* Szczegóły w HTML (bez JS i dla wyszukiwarek); okno jest tylko dodatkiem */}
              <details className="relative z-10 mt-4 text-sm">
                <summary className="cursor-pointer text-xs font-semibold text-[var(--color-brand-primary)]">Przykładowe sprawy</summary>
                <p className="mt-2 text-[var(--color-text-secondary)] leading-relaxed">{ct.details}</p>
                <ul className="mt-2 space-y-1 text-[var(--color-text-primary)]">
                  {ct.examples.map((ex) => (
                    <li key={ex} className="flex items-center gap-2">
                      <ArrowRight size={12} className="text-[var(--color-brand-primary)] shrink-0" aria-hidden="true" />
                      {ex}
                    </li>
                  ))}
                </ul>
              </details>

              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setSelected(ct)}
                className="relative z-10 mt-4 flex items-center gap-1 text-xs font-medium text-[var(--color-brand-primary)] cursor-pointer"
              >
                Dowiedz się więcej<span className="sr-only">: {ct.title}</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
                  <path d="M2 6h7m0 0L6 3m3 3L6 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          ))}
        </div>

        <p className="text-sm text-[var(--color-text-muted)] mt-10 max-w-xl">
          Nie widzisz swojej sprawy? Opisz sytuację w zgłoszeniu — nasz system
          przeanalizuje ją niezależnie od kategorii.
        </p>
      </div>

      {/* Detail popup */}
      {selected && (
        <div
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setSelected(null)}
        >
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            ref={kontenerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rodzaj-sprawy-tytul"
            className="relative w-full max-w-lg bg-[var(--color-bg-surface)] rounded-2xl shadow-2xl animate-scale-in overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center gap-4 px-7 pt-7 pb-4">
              <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-primary)]/10 flex items-center justify-center">
                <selected.icon size={24} className="text-[var(--color-brand-primary)]" />
              </div>
              <h3
                id="rodzaj-sprawy-tytul"
                className="text-xl font-bold flex-1 font-display"
              >
                {selected.title}
              </h3>
              <button
                type="button"
                aria-label="Zamknij szczegóły"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="px-7 pb-4">
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-5">
                {selected.details}
              </p>

              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brand-gold-ink)] mb-3">
                Przykładowe sprawy
              </p>
              <ul className="space-y-2 mb-6">
                {selected.examples.map((ex) => (
                  <li key={ex} className="flex items-center gap-2 text-sm text-[var(--color-text-primary)]">
                    <ArrowRight size={14} className="text-[var(--color-brand-primary)] shrink-0" />
                    {ex}
                  </li>
                ))}
              </ul>
            </div>

            {/* CTA */}
            <div className="px-7 pb-7">
              <Link
                href="/zgloszenie"
                className="block w-full py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-center font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                onClick={() => setSelected(null)}
              >
                Uzyskaj pomoc w tej sprawie &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
