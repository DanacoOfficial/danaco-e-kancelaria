"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { FileText, FileCheck, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { JusticeIcon, ParagraphIcon, ScrollIcon } from "@/components/icons/LegalIcons";

/* Staggered reveal for findings cards — "as if being generated live" */
const findingsContainer = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.35,
      delayChildren: 0.4,
    },
  },
};
const findingItem = {
  hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: "easeOut" as const },
  },
};

export default function WhatYouGet() {
  const [page, setPage] = useState(0);
  const totalPages = 3;

  return (
    <section className="py-24 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-12 lg:gap-20">
          {/* Left — heading + features */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
                Co dostajesz
              </span>
            </div>
            <h2
              className="text-5xl md:text-6xl font-bold leading-[1.05] mb-6 font-display"
            >
              Konkretną analizę, nie ogólniki
            </h2>
            <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-10">
              Każde twierdzenie poparte przepisem lub orzeczeniem sądu. Wynik
              dopasowany do Twojej sprawy — od prostego zapytania po pełną
              analizę z pismem procesowym.
            </p>

            {/* Two feature cards */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="group relative p-5 rounded-2xl border border-[var(--color-brand-primary)]/20 bg-[var(--color-bg-brand-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                <div className="absolute top-3 right-4 text-[9px] font-bold opacity-30 select-none pointer-events-none">
                  <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                  <span className="text-[var(--color-brand-gold-ink)]">.app</span>
                </div>
                <FileText
                  size={20}
                  className="relative text-[var(--color-brand-primary)] mb-3"
                />
                <h3 className="relative text-base md:text-lg font-bold mb-1.5">
                  Pełna analiza sytuacji
                </h3>
                <p className="relative text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  Jakie masz prawa, opcje i ryzyka. Co możesz zrobić, na co
                  uważać, jakie masz terminy.
                </p>
              </div>
              <div className="group relative p-5 rounded-2xl border border-[var(--color-brand-primary)]/20 bg-[var(--color-bg-brand-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 overflow-hidden">
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />
                <div className="absolute top-3 right-4 text-[9px] font-bold opacity-30 select-none pointer-events-none">
                  <span className="text-[var(--color-brand-primary)]">e-kancelaria</span>
                  <span className="text-[var(--color-brand-gold-ink)]">.app</span>
                </div>
                <ScrollIcon
                  size={20}
                  className="relative text-[var(--color-brand-primary)] mb-3"
                />
                <h3 className="relative text-base md:text-lg font-bold mb-1.5">
                  Gotowe pismo procesowe
                </h3>
                <p className="relative text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  Sprzeciw, odwołanie, pozew, wniosek. PDF i DOCX, gotowe do
                  złożenia w sądzie.
                </p>
              </div>
            </div>

            {/* Bullet points */}
            <div className="space-y-4 mb-8">
              <div className="flex items-start gap-3">
                <JusticeIcon
                  size={18}
                  className="text-[var(--color-brand-primary)] mt-0.5 shrink-0"
                />
                <p className="text-sm">
                  <strong>Analiza umowy lub dokumentu</strong> — Klauzule
                  abuzywne, ryzyka, brakujące zabezpieczenia.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <ParagraphIcon
                  size={18}
                  className="text-[var(--color-brand-primary)] mt-0.5 shrink-0"
                />
                <p className="text-sm">
                  <strong>Podstawy prawne i orzecznictwo</strong> — Przepisy i
                  wyroki sądów z sygnaturami.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Clock
                  size={18}
                  className="text-[var(--color-brand-primary)] mt-0.5 shrink-0"
                />
                <p className="text-sm">
                  <strong>Strategia działania krok po kroku</strong> — Terminy,
                  kolejność, kiedy szukać prawnika.
                </p>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="p-4 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
              <p className="text-xs text-[var(--color-text-muted)] leading-relaxed italic">
                Zakres analizy zależy od rodzaju sprawy. Nie każda sprawa wymaga
                pisma procesowego — czasem wystarczy odpowiedź na pytanie lub
                analiza dokumentu.
              </p>
            </div>
          </div>

          {/* Right — mock document preview */}
          <div className="relative">
            <div className="sticky top-28">
              {/* Document card */}
              <div className="bg-[var(--color-bg-surface)] rounded-2xl shadow-2xl border border-[var(--color-border-subtle)] overflow-hidden">

                {page === 0 && (
                <>
                {/* PAGE 1: Analiza — header + content */}
                <div className="px-8 pt-8 pb-4 border-b border-[var(--color-border-subtle)]">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div>
                        <span className="text-sm font-bold text-[var(--color-brand-primary)]">e-kancelaria</span>
                        <span className="text-sm font-bold text-[var(--color-brand-gold-ink)]">.app</span>
                      </div>
                      <p className="text-[10px] text-[var(--color-text-muted)]">Kancelaria pomocy prawnej online 24H</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-[var(--color-text-muted)]">Nr analizy</p>
                      <p className="text-xs font-bold">EK-2026/04/0847</p>
                      <p className="text-[10px] text-[var(--color-text-muted)]">Data: 12.04.2026</p>
                    </div>
                  </div>
                  <h3 className="text-base font-bold mb-1">ANALIZA PRAWNA</h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">Sprzeciw od nakazu zapłaty — syg. akt I Nc 387/26</p>
                </div>
                {/* Parties */}
                <div className="mx-8 my-4 p-3 rounded-lg bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                      Powód
                    </p>
                    <p className="font-semibold">PROFI Inkasso sp. z o.o.</p>
                    <p className="text-[var(--color-text-muted)]">
                      KRS 0000412389 &bull; Wrocław
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                      Sąd
                    </p>
                    <p className="font-semibold">Sąd Rejonowy w Krakowie</p>
                    <p className="text-[var(--color-text-muted)]">
                      I Wydział Cywilny
                    </p>
                  </div>
                </div>

                {/* Assessment */}
                <div className="px-8 pb-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                    I. Ocena sytuacji
                  </p>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-brand-subtle)] border border-[var(--color-brand-primary)]/20 text-xs font-semibold text-[var(--color-brand-primary)] mb-2">
                    <FileCheck size={12} />
                    Masz podstawy do złożenia sprzeciwu
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Roszczenie powoda (4 287 zł + odsetki z umowy cesji) jest
                    częściowo przedawnione. Dodatkowo brakuje dowodów
                    skuteczności cesji oraz wymaganych załączników...
                  </p>
                </div>

                {/* Findings preview — stagger reveal "as if generated live" */}
                <div className="px-8 pb-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      II. Ustalenia — 3 podstawy zaskarżenia
                    </p>
                    <motion.span
                      initial={{ opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ delay: 0.2, duration: 0.4 }}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] text-[9px] font-bold uppercase tracking-wider"
                    >
                      <span className="relative flex w-1.5 h-1.5">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--color-brand-primary)] opacity-60 animate-ping" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[var(--color-brand-primary)]" />
                      </span>
                      Na żywo
                    </motion.span>
                  </div>
                  <motion.div
                    className="space-y-2"
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, amount: 0.3 }}
                    variants={findingsContainer}
                  >
                    <motion.div variants={findingItem} className="p-2.5 rounded-lg border border-[var(--color-border-subtle)] text-xs">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] text-[10px] font-bold">
                          Silny
                        </span>
                        <span className="font-semibold">
                          1. Przedawnienie roszczenia (częściowe)
                        </span>
                      </div>
                      <p className="text-[var(--color-text-muted)] text-xs leading-relaxed">
                        art. 118 KC w zw. z art. 120 §1 KC — termin 3-letni
                        dla roszczeń związanych z działalnością...
                      </p>
                    </motion.div>
                    <motion.div variants={findingItem} className="p-2.5 rounded-lg border border-[var(--color-border-subtle)] text-xs">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-brand-gold)]/15 text-[var(--color-brand-gold)] text-[10px] font-bold">
                          Średni
                        </span>
                        <span className="font-semibold">
                          2. Brak dowodu skutecznej cesji
                        </span>
                      </div>
                      <p className="text-[var(--color-text-muted)] text-xs leading-relaxed">
                        art. 509 §1 KC — powód załączył umowę cesji, lecz
                        brak zawiadomienia dłużnika (art. 512 KC) i wyciągu
                        z księgi funduszu sekurytyzacyjnego. Zarzut braku
                        legitymacji czynnej.
                      </p>
                    </motion.div>
                    <motion.div variants={findingItem} className="p-2.5 rounded-lg border border-[var(--color-border-subtle)] text-xs">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-600 text-[10px] font-bold">
                          Formalny
                        </span>
                        <span className="font-semibold">
                          3. Braki formalne pozwu po przekazaniu z EPU
                        </span>
                      </div>
                      <p className="text-[var(--color-text-muted)] text-xs leading-relaxed">
                        art. 505<sup>37</sup> §1 KPC — po przekazaniu sprawy
                        z e-sądu powód nie uzupełnił pozwu o oryginały
                        dokumentów. Podstawa do wniosku o zawieszenie lub
                        odrzucenie.
                      </p>
                    </motion.div>
                  </motion.div>
                </div>

                {/* Legal basis */}
                <div className="px-8 pb-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                    Powołane orzecznictwo
                  </p>
                  <div className="space-y-1 text-xs text-[var(--color-text-muted)]">
                    <p>Por. wyrok SA w Warszawie z 14.09.2023, V ACa 1043/21.</p>
                    <p>Por. uchwała SN z 29.10.2019, III CZP 45/19.</p>
                    <p>Por. wyrok SO w Krakowie z 12.03.2025, II Ca 456/24.</p>
                  </div>
                </div>

                {/* Action */}
                <div className="mx-8 mb-4 p-3 rounded-lg bg-[var(--color-brand-gold)]/10 border border-[var(--color-brand-gold)]/20">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-1">
                    III. Zalecane działanie
                  </p>
                  <p className="text-xs font-semibold mb-1">
                    Złóż sprzeciw od nakazu zapłaty w terminie{" "}
                    <strong>14 dni od doręczenia</strong> (ok. 26.04.2026).
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Gotowe pismo załączone — wydrukuj, podpisz, złóż w biurze
                    podawczym sądu lub wyślij listem poleconym.
                  </p>
                </div>

                {/* Download buttons */}
                <div className="px-8 pb-4 flex gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-secondary)]">
                    <FileText size={12} />
                    Sprzeciw_I-Nc-387-26.pdf
                    <span className="text-[10px] text-[var(--color-text-muted)]">
                      4 str.
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-secondary)]">
                    <FileText size={12} />
                    Sprzeciw_I-Nc-387-26.docx
                    <span className="text-[10px] text-[var(--color-text-muted)]">
                      edyt.
                    </span>
                  </div>
                </div>
                </>
                )}
                {page === 1 && (
                <>
                {/* PAGE 2: Pismo procesowe */}
                <div className="px-8 py-4">
                  <div className="text-center mb-6">
                    <p className="text-[10px] text-[var(--color-text-muted)] mb-3">
                      Wrocław, dnia 26 kwietnia 2026 r.
                    </p>
                    <p className="text-xs font-bold mb-1">
                      Sąd Rejonowy w Krakowie
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      I Wydział Cywilny
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      ul. Przy Rondzie 7, 31-547 Kraków
                    </p>
                  </div>

                  <div className="mb-4 text-xs">
                    <p className="mb-1"><strong>Sygn. akt:</strong> I Nc 387/26</p>
                    <p className="mb-1"><strong>Pozwany:</strong> Jan Kowalski, zam. Kraków</p>
                    <p><strong>Powód:</strong> PROFI Inkasso sp. z o.o., KRS 0000412389</p>
                  </div>

                  <h3 className="text-base font-bold text-center mb-4 uppercase tracking-wider">
                    Sprzeciw od nakazu zapłaty
                  </h3>

                  <div className="text-xs leading-relaxed space-y-3 text-[var(--color-text-secondary)]">
                    <p>
                      Działając w imieniu własnym, na podstawie art. 503 §1 KPC, wnoszę sprzeciw od nakazu zapłaty wydanego w dniu 9 kwietnia 2026 r. przez Sąd Rejonowy w Krakowie w sprawie o sygn. akt I Nc 387/26 i wnoszę o:
                    </p>
                    <p className="pl-4 font-medium text-[var(--color-text-primary)]">
                      1. oddalenie powództwa w całości,<br/>
                      2. zasądzenie od powoda na rzecz pozwanego kosztów procesu według norm przepisanych.
                    </p>

                    <p className="font-bold text-[var(--color-text-primary)] mt-4 uppercase text-[10px] tracking-wider">
                      Uzasadnienie
                    </p>

                    <p>
                      <strong>I. Zarzut przedawnienia roszczenia (art. 118 KC w zw. z art. 120 §1 KC)</strong>
                    </p>
                    <p>
                      Roszczenie powoda wynika z umowy pożyczki z dnia 12.03.2021 r. zawartej przez pozwanego z pierwotnym wierzycielem. Termin przedawnienia dla roszczeń związanych z działalnością gospodarczą wynosi 3 lata (art. 118 KC). Roszczenie stało się wymagalne w dniu 12.06.2021 r., a zatem uległo przedawnieniu w zakresie kwoty 2 841 zł z dniem 12.03.2025 r. Nie doszło do skutecznego przerwania biegu przedawnienia — powód nie wykazał żadnej czynności z art. 123 §1 KC podjętej przed upływem terminu.
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] italic">
                      Por. wyrok SA w Warszawie z 14.09.2023, V ACa 1043/21 — &ldquo;Sam wniosek o nadanie klauzuli wykonalności bankowemu tytułowi egzekucyjnemu nie przerywa biegu przedawnienia wobec cesjonariusza niebędącego bankiem.&rdquo;
                    </p>

                    <p>
                      <strong>II. Zarzut braku legitymacji czynnej powoda (art. 509 §1 KC)</strong>
                    </p>
                    <p>
                      Powód załączył umowę cesji wierzytelności, lecz nie przedstawił dowodu zawiadomienia dłużnika o przelewie (art. 512 KC) ani wyciągu z księgi funduszu sekurytyzacyjnego potwierdzającego nabycie wierzytelności. Brak tych dokumentów uniemożliwia weryfikację, czy powód skutecznie nabył dochodzoną wierzytelność. Pozwany kwestionuje legitymację czynną powoda w całości. Ciężar dowodu w tym zakresie spoczywa na powodzie zgodnie z art. 6 KC.
                    </p>

                    <p>
                      <strong>III. Braki formalne pozwu po przekazaniu z EPU (art. 505<sup>37</sup> §1 KPC)</strong>
                    </p>
                    <p>
                      Sprawa została pierwotnie wszczęta w elektronicznym postępowaniu upominawczym. Po przekazaniu sprawy z e-sądu powód nie uzupełnił pozwu o oryginały dokumentów w terminie wynikającym z art. 505<sup>37</sup> §1 KPC. Stanowi to podstawę do wniosku o zawieszenie postępowania lub odrzucenie pozwu. Ponadto powód nie złożył odpisu pozwu dla strony pozwanej w formie wymaganej przez art. 128 §1 KPC.
                    </p>

                    <p>
                      Mając powyższe na uwadze, wnoszę jak na wstępie. Sprzeciw jest złożony w ustawowym terminie 14 dni od doręczenia nakazu zapłaty (doręczenie: 12.04.2026 r., termin: 26.04.2026 r.).
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[var(--color-border-subtle)] text-xs">
                    <p className="text-[var(--color-text-muted)] font-semibold mb-2">Załączniki:</p>
                    <p className="text-[var(--color-text-secondary)]">1. Odpis sprzeciwu dla strony przeciwnej</p>
                    <p className="text-[var(--color-text-secondary)]">2. Kopia nakazu zapłaty z dnia 12.04.2026 r.</p>
                    <p className="text-[var(--color-text-secondary)]">3. Potwierdzenie doręczenia nakazu zapłaty</p>
                    <p className="text-[var(--color-text-secondary)]">4. Wydruk z bazy CEIDG dot. pierwotnego wierzyciela</p>
                  </div>

                  <div className="mt-8 text-right text-xs">
                    <p className="text-[var(--color-text-muted)] mb-4">
                      ____________________________
                    </p>
                    <p className="text-[var(--color-text-secondary)] font-medium">
                      Jan Kowalski — podpis pozwanego
                    </p>
                  </div>
                </div>
                </>
                )}
                {page === 2 && (
                <>
                {/* PAGE 3: Sprawa karna — apelacja */}
                <div className="px-8 pt-6 pb-2 border-b border-[var(--color-border-subtle)]">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div>
                        <span className="text-sm font-bold text-[var(--color-brand-primary)]">e-kancelaria</span>
                        <span className="text-sm font-bold text-[var(--color-brand-gold-ink)]">.app</span>
                      </div>
                      <p className="text-[10px] text-[var(--color-text-muted)]">Kancelaria pomocy prawnej online 24H</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-[var(--color-text-muted)]">Nr analizy</p>
                      <p className="text-xs font-bold">EK-2026/04/1203</p>
                      <p className="text-[10px] text-[var(--color-text-muted)]">Data: 12.04.2026</p>
                    </div>
                  </div>
                  <h3 className="text-base font-bold mb-1">ANALIZA PRAWNA — SPRAWA KARNA</h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Apelacja od wyroku — syg. akt II K 847/25
                  </p>
                </div>

                <div className="mx-8 my-4 p-3 rounded-lg bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">Oskarżony</p>
                    <p className="font-semibold">Tomasz Nowak</p>
                    <p className="text-[var(--color-text-muted)]">zam. Wrocław</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">Sąd</p>
                    <p className="font-semibold">Sąd Rejonowy we Wrocławiu</p>
                    <p className="text-[var(--color-text-muted)]">II Wydział Karny</p>
                  </div>
                </div>

                <div className="px-8 pb-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">I. Ocena sytuacji</p>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-brand-subtle)] border border-[var(--color-brand-primary)]/20 text-xs font-semibold text-[var(--color-brand-primary)] mb-2">
                    <FileCheck size={12} />
                    Zidentyfikowano 2 podstawy apelacji
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Wyrok wydany przez sąd nienależycie obsadzony (asesor powołany z udziałem neo-KRS). Dodatkowo zastosowano przepis surowszy wstecznie.
                  </p>
                </div>

                <div className="px-8 pb-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">II. Ustalenia — 2 zarzuty apelacyjne</p>
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg border border-[var(--color-border-subtle)] text-xs">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-600 text-[10px] font-bold">Bezwzględny</span>
                        <span className="font-semibold">1. Nienależyta obsada sądu (art. 439 §1 pkt 2 KPK)</span>
                      </div>
                      <p className="text-[var(--color-text-muted)] text-xs leading-relaxed">
                        Wyrok wydany przez asesor sądowego powołanego w procedurze z udziałem KRS ukształtowanej po zmianach z 2017 r. Wada procedury nominacyjnej ma charakter pierwotny — standard &ldquo;sądu ustanowionego ustawą&rdquo; z orzecznictwa ETPC (Reczkowicz p. Polsce, Guðmundur Andri Ástráðsson p. Islandii).
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg border border-[var(--color-border-subtle)] text-xs">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] text-[10px] font-bold">Silny</span>
                        <span className="font-semibold">2. Obraza art. 4 §1 KK — retroaktywne zastosowanie art. 57b KK</span>
                      </div>
                      <p className="text-[var(--color-text-muted)] text-xs leading-relaxed">
                        Czyn zakończony 21.11.2022 r., art. 57b KK wszedł w życie 01.10.2023 r. Zastosowanie surowszej ustawy późniejszej narusza zasadę lex mitior — kara wymierzona przy wadliwej podstawie prawnej.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-8 pb-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">Powołane orzecznictwo</p>
                  <div className="space-y-1 text-xs text-[var(--color-text-muted)]">
                    <p>ETPC, Reczkowicz p. Polsce, skarga nr 43447/19, wyrok z 22.07.2021</p>
                    <p>ETPC, Wałęsa p. Polsce, wyrok Wielkiej Izby</p>
                    <p>ETPC, Guðmundur Andri Ástráðsson p. Islandii, wyrok WI z 01.12.2020</p>
                  </div>
                </div>

                <div className="mx-8 mb-4 p-3 rounded-lg bg-[var(--color-brand-gold)]/10 border border-[var(--color-brand-gold)]/20">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-brand-gold)] mb-1">III. Zalecane działanie</p>
                  <p className="text-xs font-semibold mb-1">
                    Złóż apelację w terminie <strong>14 dni od doręczenia wyroku z uzasadnieniem</strong>.
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Gotowe pismo z zarzutami załączone. Zarzut z art. 439 §1 pkt 2 KPK jest bezwzględną przyczyną odwoławczą — sąd odwoławczy musi go uwzględnić niezależnie od granic zaskarżenia.
                  </p>
                </div>

                <div className="px-8 pb-4 flex gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-secondary)]">
                    <FileText size={12} />
                    Apelacja_II-K-847-25.pdf
                    <span className="text-[10px] text-[var(--color-text-muted)]">6 str.</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-secondary)]">
                    <FileText size={12} />
                    Apelacja_II-K-847-25.docx
                    <span className="text-[10px] text-[var(--color-text-muted)]">edyt.</span>
                  </div>
                </div>
                </>
                )}

                {/* Pagination bar — prominent */}
                <div className="px-6 py-4 bg-[var(--color-brand-700)] rounded-b-2xl flex items-center justify-between">
                  <span className="text-xs text-[var(--color-text-light-muted)]">
                    {page === 0 ? "Analiza prawna" : page === 1 ? "Pismo procesowe" : "Sprawa karna"}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setPage(Math.max(0, page - 1))}
                      disabled={page === 0}
                      aria-label="Poprzednia strona listy"
                      className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-[var(--color-text-light-muted)] disabled:opacity-20 transition-colors"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                    </button>
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: totalPages }).map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setPage(i)}
                          aria-label={`Strona ${i + 1} z ${totalPages}`}
                          aria-current={page === i ? "true" : undefined}
                          className="grid place-items-center min-w-[24px] min-h-[24px] -mx-1"
                        >
                          <span
                            className={`h-2 rounded-full transition-all ${
                              page === i
                                ? "bg-[var(--color-brand-gold)] w-5"
                                : "bg-white/20 hover:bg-white/40 w-2"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                      disabled={page === totalPages - 1}
                      aria-label="Następna strona listy"
                      className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-[var(--color-text-light-muted)] disabled:opacity-20 transition-colors"
                    >
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <span className="text-xs text-[var(--color-text-light-muted)]">
                    {page + 1} / {totalPages}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-14 flex flex-col sm:flex-row items-start sm:items-center justify-start gap-3">
          <a
            href="/zgloszenie"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-md"
          >
            Rozpocznij analizę — od 149 zł
          </a>
          <a
            href="/przyklad-analizy"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold)]/50 text-[var(--color-brand-gold)] font-semibold hover:bg-[var(--color-brand-gold)]/10 transition-colors"
          >
            Zobacz pełny przykład PDF
          </a>
          <a
            href="/zgloszenie?pakiet=demo"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] text-[var(--color-text-secondary)] font-medium hover:text-[var(--color-brand-primary)] transition-colors text-sm"
          >
            lub wypróbuj Demo — 0 zł
          </a>
        </div>
      </div>
    </section>
  );
}
