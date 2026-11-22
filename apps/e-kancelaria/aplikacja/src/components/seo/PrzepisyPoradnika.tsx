// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { AKTY_PRZEPISOW, adresArtykulu, numerCzytelny } from "@/data/przepisy";
import { przepisyPoradnika } from "@/data/przepisy-porad";
import { poradyPowiazane, precedensyPoradnika } from "@/data/powiazania-tresci";
import PowiazaneTresci from "@/components/seo/PowiazaneTresci";
import { POMOC_PORADNIKA, stronaPomocy } from "@/data/landing-pomoc";

/** Odsyłacze z poradnika do brzmienia przepisów, orzeczeń z Biblioteki Precedensów i poradników pokrewnych. */
export default function PrzepisyPoradnika({ slug }: { slug: string }) {
  const przepisy = przepisyPoradnika(slug);
  const orzeczenia = precedensyPoradnika(slug);
  const porady = poradyPowiazane(slug);
  const pomoc = POMOC_PORADNIKA[slug] ? stronaPomocy(POMOC_PORADNIKA[slug]) : undefined;
  if (przepisy.length === 0 && orzeczenia.length === 0 && porady.length === 0 && !pomoc) return null;

  return (
    <section className="mx-auto max-w-[var(--container-text)] px-6 py-10 space-y-6">
      {pomoc && (
        <PowiazaneTresci
          naglowek="Potrzebujesz analizy?"
          odsylacze={[{ href: `/pomoc/${pomoc.slug}`, tytul: pomoc.h1, opis: pomoc.lead }]}
        />
      )}
      {przepisy.length > 0 && (
      <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
          Przepisy omówione w poradniku
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {przepisy.map((p) => (
            <li key={`${p.akt}-${p.numer}`}>
              <Link
                href={adresArtykulu(p.akt, p.numer)}
                className="block rounded-xl border border-[var(--color-border)] p-3.5 hover:border-[var(--color-brand-gold)] transition-colors h-full"
              >
                <span className="block text-sm font-semibold text-[var(--color-brand-primary)]">
                  Art. {numerCzytelny(p.numer)} {AKTY_PRZEPISOW.find((a) => a.slug === p.akt)?.nazwaDopelniacz ?? p.skrot}
                </span>
                <span className="block text-sm text-[var(--color-text-secondary)] mt-0.5">{p.opis}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      )}
      {(orzeczenia.length > 0 || porady.length > 0) && (
        <div className="grid gap-6 sm:grid-cols-2">
          <PowiazaneTresci naglowek="Orzecznictwo w tej sprawie" odsylacze={orzeczenia} />
          <PowiazaneTresci naglowek="Powiązane poradniki" odsylacze={porady} />
        </div>
      )}
    </section>
  );
}
