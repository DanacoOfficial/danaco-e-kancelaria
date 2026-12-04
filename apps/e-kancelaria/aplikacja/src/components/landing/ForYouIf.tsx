// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { CheckCircle } from "lucide-react";
import { NAJTANSZY_PAKIET } from "@/data/plans";

const scenarios = [
  {
    title: "Mam nakaz zapłaty",
    desc: "Przyszło pismo z sądu i nie wiem co robić. Mam 14 dni na odpowiedź — pomocy.",
  },
  {
    title: "Windykacja dzwoni i pisze",
    desc: "Firma windykacyjna albo wierzyciel żąda pieniędzy. Czy muszę płacić? Co mi grozi?",
  },
  {
    title: "Ktoś z rodziny zmarł",
    desc: "Co z majątkiem, długami, testamentem? Potrzebuję konkretów zanim popełnię błąd.",
  },
  {
    title: "Umowa",
    desc: "Podpisujesz ważną umowę i chcesz wiedzieć jakie są ryzyka.",
  },
  {
    title: "Spadek i rodzina",
    desc: "Testament, podział majątku, alimenty — potrzebujesz konkretów.",
  },
  {
    title: "Chcę wiedzieć zanim zapłacę prawnikowi",
    desc: "Mam sprawę, ale nie wiem czy mam szansę. Chcę analizę przed podjęciem decyzji.",
  },
];

export default function ForYouIf() {
  return (
    <section className="py-24 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-12 lg:gap-20">
          {/* Left — heading */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">
                Dla kogo
              </span>
            </div>
            <h2
              className="text-5xl md:text-6xl font-bold leading-[1.1] mb-5 font-display"
            >
              Dla Ciebie, jeśli
            </h2>
            <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed">
              Nie musisz znać terminów prawnych. Wystarczy, że opiszesz co się
              stało.
            </p>

            {/* CTA pod tekstem */}
            <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-start gap-3">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-md"
              >
                Rozpocznij analizę — od {NAJTANSZY_PAKIET.price} zł netto
              </Link>
              <Link
                href="/przyklad-analizy"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold-ink)]/60 text-[var(--color-brand-gold-ink)] font-semibold hover:bg-[var(--color-brand-gold)]/10 transition-colors"
              >
                Zobacz przykład analizy
              </Link>
            </div>
          </div>

          {/* Right — grid of scenarios */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {scenarios.map((s) => (
              <div
                key={s.title}
                className="group p-6 rounded-[var(--radius-card)] bg-[var(--color-bg-surface)] border border-[var(--color-border-default)] shadow-sm transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/40 cursor-default relative overflow-hidden"
              >
                {/* Shimmer */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />

                <div className="flex items-start gap-3 relative z-10">
                  <CheckCircle
                    size={20}
                    className="text-[var(--color-brand-primary)] mt-0.5 shrink-0 transition-transform duration-500 group-hover:scale-110"
                  />
                  <div>
                    <h3 className="text-lg font-bold mb-1.5 transition-colors duration-300 group-hover:text-[var(--color-brand-primary)]">{s.title}</h3>
                    <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {s.desc}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
