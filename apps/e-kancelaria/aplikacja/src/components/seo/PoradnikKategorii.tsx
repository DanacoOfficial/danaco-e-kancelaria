// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { BookOpen, FileText, Scale } from "lucide-react";
import { PORADY_DLA_KATEGORII } from "@/data/porady";
import { precedensyKategorii } from "@/data/powiazania-tresci";
import { POMOC_TEMATU_MIEJSKIEGO, stronaPomocy } from "@/data/landing-pomoc";
import { WZORY_KATEGORII, wzorPoSlugu } from "@/data/tresci";

/**
 * Wiaze strone miasto x kategoria z klastrem poradnikowym.
 *
 * Do 02.09.2026 105 stron miejskich prowadzilo do 12 artykulow zerem
 * odsylaczy — dwa silosy nie mialy ze soba ani jednej krawedzi.
 */
export default function PoradnikKategorii({
  topicSlug,
  topicName,
  limit = 3,
}: {
  topicSlug: string;
  topicName: string;
  limit?: number;
}) {
  const porady = (PORADY_DLA_KATEGORII[topicSlug] ?? []).slice(0, limit);
  const orzeczenia = precedensyKategorii(topicSlug);
  const pomoc = POMOC_TEMATU_MIEJSKIEGO[topicSlug] ? stronaPomocy(POMOC_TEMATU_MIEJSKIEGO[topicSlug]) : undefined;
  const wzory = (WZORY_KATEGORII[topicSlug] ?? []).map(wzorPoSlugu).filter((w): w is NonNullable<typeof w> => Boolean(w));
  if (porady.length === 0 && orzeczenia.length === 0 && !pomoc && wzory.length === 0) return null;

  return (
    <div className="mt-10 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
        Poradnik: {topicName}
      </p>
      <ul className="space-y-2">
        {porady.map((p) => (
          <li key={p.slug} className="flex items-start gap-2">
            <BookOpen size={15} className="mt-1 shrink-0 text-[var(--color-brand-primary)] opacity-70" />
            <Link
              href={`/porady/${p.slug}`}
              className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] hover:underline"
            >
              {p.tytul}
            </Link>
          </li>
        ))}
      </ul>
      {wzory.length > 0 && (
        <>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mt-5 mb-3">
            Instrukcja i wzór pisma
          </p>
          <ul className="space-y-2">
            {wzory.map((w) => (
              <li key={w.slug} className="flex items-start gap-2">
                <FileText size={15} className="mt-1 shrink-0 text-[var(--color-brand-primary)] opacity-70" />
                <Link
                  href={`/wzory/${w.slug}`}
                  className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] hover:underline"
                >
                  {w.nazwa}: jak napisać samodzielnie
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {pomoc && (
        <p className="mt-5 text-sm">
          <span className="text-[var(--color-text-muted)]">Sprawa niezależna od miasta: </span>
          <Link href={`/pomoc/${pomoc.slug}`} className="text-[var(--color-brand-primary)] hover:underline">
            {pomoc.h1}
          </Link>
        </p>
      )}
      {orzeczenia.length > 0 && (
        <>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mt-5 mb-3">
            Orzecznictwo: {topicName}
          </p>
          <ul className="space-y-2">
            {orzeczenia.map((o) => (
              <li key={o.href} className="flex items-start gap-2">
                <Scale size={15} className="mt-1 shrink-0 text-[var(--color-brand-primary)] opacity-70" />
                <Link
                  href={o.href}
                  className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] hover:underline"
                >
                  {o.tytul}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
