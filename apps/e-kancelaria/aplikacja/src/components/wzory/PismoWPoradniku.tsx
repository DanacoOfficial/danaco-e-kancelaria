// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import WzorTekst from "@/components/wzory/WzorTekst";
import PanelUslugi from "@/components/wzory/PanelUslugi";
import { sprawaZPismami, wzorPoSlugu } from "@/data/tresci";

const NAGLOWEK = "text-2xl md:text-3xl font-bold mt-14 mb-5 font-display text-[var(--color-text-primary)]";

/**
 * Części B i C poradnika sprawy (architektura 12.10.2026): „Jak samodzielnie przygotować pismo” (kroki)
 * i „Przykładowy wzór” (na końcu), z odsyłaczem do pełnej instrukcji i wzoru pod `/wzory/<pismo>`.
 * Część A (problem) jest treścią samego poradnika. Nic nie jest wyświetlane, gdy sprawa nie ma wzorów w rejestrze.
 */
export default function PismoWPoradniku({ slug }: { slug: string }) {
  const sprawa = sprawaZPismami(slug);
  if (!sprawa) return null;
  const glowne = wzorPoSlugu(sprawa.pisma[0]);
  if (!glowne) return null;
  const inne = sprawa.pisma.slice(1).map(wzorPoSlugu).filter((w): w is NonNullable<typeof w> => Boolean(w));

  return (
    <section aria-label="Jak przygotować pismo i przykładowy wzór" className="mx-auto max-w-3xl px-6 pb-6">
      <h2 id="pismo-krok-po-kroku" className={`${NAGLOWEK} scroll-mt-32`}>
        Jak samodzielnie przygotować pismo: {glowne.nazwa.toLowerCase()}
      </h2>
      <p className="mb-6 text-base leading-relaxed text-[var(--color-text-secondary)]">{sprawa.wprowadzenie}</p>
      <ol className="space-y-4 mb-6">
        {glowne.kroki.map((k, i) => (
          <li key={k.tytul} className="flex gap-4">
            <span
              aria-hidden="true"
              className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-brand-primary)] text-white font-semibold text-sm flex items-center justify-center"
            >
              {i + 1}
            </span>
            <div>
              <p className="font-semibold mb-1 text-[var(--color-text-primary)]">{k.tytul}</p>
              <p className="text-[var(--color-text-secondary)] leading-relaxed">{k.opis}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mb-2 text-base text-[var(--color-text-secondary)]">
        <Link href={`/wzory/${glowne.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[var(--color-brand-primary)] underline underline-offset-2">
          Pełna instrukcja i wzór z objaśnieniami pól
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </p>

      <PanelUslugi wzor={glowne} poziom={3} />

      <h2 id="wzor" className={`${NAGLOWEK} scroll-mt-32`}>
        Przykładowy wzór: {glowne.nazwa.toLowerCase()}
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-[var(--color-text-muted)]">
        To wzór ogólny z fikcyjnymi albo pustymi danymi. Wyróżnione pola uzupełniasz własnymi faktami; nie jest to pismo w Twojej sprawie.
      </p>
      <WzorTekst wiersze={glowne.wzor} ucietyDo={glowne.fragment} />
      <p className="mt-4">
        <Link href={`/wzory/${glowne.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[var(--color-brand-primary)] underline underline-offset-2">
          <FileText size={16} aria-hidden="true" />
          {glowne.fragment > 0 && glowne.fragment < glowne.wzor.length ? "Cały wzór z objaśnieniami pól" : "Wzór z objaśnieniami pól"}
        </Link>
      </p>

      {inne.length > 0 && (
        <div className="mt-8 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
          <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
            Inne pisma w tej sprawie
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {inne.map((w) => (
              <li key={w.slug}>
                <Link
                  href={`/wzory/${w.slug}`}
                  className="block h-full rounded-xl border border-[var(--color-border)] p-3.5 hover:border-[var(--color-brand-gold)] transition-colors"
                >
                  <span className="block text-sm font-semibold text-[var(--color-brand-primary)]">{w.nazwa}</span>
                  <span className="block text-sm text-[var(--color-text-secondary)] mt-0.5">Instrukcja i wzór</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
