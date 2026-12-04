// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { AKTY_PRZEPISOW, adresArtykulu, numerCzytelny } from "@/data/przepisy";
import { przepisyWSprawach } from "@/data/przepisy-kontekst";

type Wlasciwosci = {
  tytul?: string;
  /** Klasy sekcji — strony mają różne tła i szerokości kontenera. */
  className?: string;
};

/**
 * Blok linków HTML do strefy /przepisy ze stron często skanowanych przez Google
 * (strona główna, porady, usługi). Googlebot nie pobrał żadnego adresu /przepisy/*
 * w 13 dniach (SEO-GOOGLE-1, -4): artykuły były osiągalne prawie wyłącznie z mapy.
 */
export default function PrzepisyWSprawach({ tytul = "Przepisy w najczęstszych sprawach", className = "" }: Wlasciwosci) {
  const grupy = przepisyWSprawach();
  return (
    <section aria-labelledby="przepisy-w-sprawach" className={className}>
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <h2 id="przepisy-w-sprawach" className="text-2xl md:text-3xl font-bold font-display text-[var(--color-text-primary)] mb-2">
          {tytul}
        </h2>
        <p className="text-[var(--color-text-secondary)] mb-6 max-w-2xl">
          Pełne brzmienie przepisów, na które powołujemy się w analizach — z metryką aktu z bazy Danaco LEX.
        </p>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {grupy.map(({ temat, przepisy }) => (
            <div key={temat.slug}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--color-brand-primary)] mb-2">{temat.nazwa}</h3>
              <ul className="space-y-1.5">
                {przepisy.map((p) => (
                  <li key={`${p.akt}-${p.numer}`}>
                    <Link href={adresArtykulu(p.akt, p.numer)} className="text-sm text-[var(--color-text-primary)] underline underline-offset-2 decoration-[var(--color-border-default)] hover:decoration-[var(--color-brand-primary)]">
                      Art. {numerCzytelny(p.numer)} {p.skrot}
                    </Link>
                    <span className="text-sm text-[var(--color-text-secondary)]"> — {p.opis}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Kodeksy w bazie przepisów">
          {AKTY_PRZEPISOW.map((a) => (
            <li key={a.slug}>
              <Link href={`/przepisy/${a.slug}`} className="inline-block rounded-full border border-[var(--color-border-subtle)] px-3.5 py-2 text-sm hover:border-[var(--color-brand-primary)] transition-colors">
                {a.nazwa}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/przepisy" className="inline-block rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--color-brand-primary)] underline underline-offset-2">
              Wszystkie przepisy →
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
