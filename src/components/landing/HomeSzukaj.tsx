"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Database, ArrowRight } from "lucide-react";

const PRZYKLADY = [
  "przedawnienie długu",
  "sprzeciw od nakazu zapłaty",
  "rozwód bez orzekania o winie",
  "wypowiedzenie umowy o pracę",
];

/**
 * Wejście do wyszukiwarki Danaco LEX z pierwszej strony. Pole nie szuka na
 * miejscu — przenosi na osobną stronę /przepisy/szukaj z zapytaniem w adresie,
 * gdzie wynik renderuje się w pełni.
 */
export default function HomeSzukaj() {
  const [fraza, setFraza] = useState("");
  const router = useRouter();

  function idz(q: string) {
    const czyste = q.trim();
    router.push(czyste ? `/przepisy/szukaj?q=${encodeURIComponent(czyste)}` : "/przepisy/szukaj");
  }

  return (
    <section className="py-20 bg-[var(--color-bg-surface-2)] border-y border-[var(--color-border-subtle)]">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <span className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)] mb-3">
          <Database size={15} aria-hidden="true" /> Baza prawa Danaco LEX
        </span>
        <h2 className="text-3xl md:text-4xl font-bold font-display mb-3">
          Przeszukaj 3,1 mln orzeczeń i przepisów
        </h2>
        <p className="text-[var(--color-text-secondary)] mb-8">
          Opisz zagadnienie własnymi słowami — baza szuka po znaczeniu, nie tylko po słowach.
          Za darmo, bez konta.
        </p>

        <form
          onSubmit={(e) => { e.preventDefault(); idz(fraza); }}
          className="relative"
        >
          <label htmlFor="home-szukaj" className="sr-only">Szukaj w bazie prawa Danaco LEX</label>
          <Search
            size={20}
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] pointer-events-none"
          />
          <input
            id="home-szukaj"
            value={fraza}
            onChange={(e) => setFraza(e.target.value)}
            placeholder="np. przedawnienie roszczenia z pożyczki"
            className="w-full pl-12 pr-32 py-4 rounded-[var(--radius-input)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-base focus:outline-none focus:border-[var(--color-brand-primary)] transition-colors"
            enterKeyHint="search"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
          >
            Szukaj <ArrowRight size={15} aria-hidden="true" />
          </button>
        </form>

        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {PRZYKLADY.map((p) => (
            <button
              key={p}
              onClick={() => idz(p)}
              className="px-3 py-1.5 rounded-full border border-[var(--color-border-subtle)] text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)] transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
