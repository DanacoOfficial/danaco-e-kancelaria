// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { PORADY } from "@/data/porady";
import { precedensyBySlug } from "@/data/precedensy";
import { citiesBySlug } from "@/data/cities";
import { topicsBySlug } from "@/data/topics";
import {
  PRIORYTET_MIASTA_TEMATY,
  PRIORYTET_PORADY,
  PRIORYTET_PRECEDENSY,
} from "@/data/priorytet-indeksacji";

const link = "text-sm text-[var(--color-text-primary)] underline underline-offset-2 decoration-[var(--color-border-default)] hover:decoration-[var(--color-brand-primary)]";

function etykietaMiasta(sciezka: string): string {
  const [temat, miasto] = sciezka.split("/").filter(Boolean);
  const t = topicsBySlug[temat];
  const c = citiesBySlug[miasto];
  return t && c ? `${t.shortName} ${c.nameLocative}` : sciezka;
}

export default function WazneStrony() {
  const porady = PRIORYTET_PORADY.map((slug) => PORADY.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  const precedensy = PRIORYTET_PRECEDENSY.map((slug) => precedensyBySlug[slug]).filter((p) => p !== undefined);
  return (
    <section aria-labelledby="wazne-strony" className="py-16 lg:py-20">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <h2 id="wazne-strony" className="text-2xl md:text-3xl font-bold font-display text-[var(--color-text-primary)] mb-2">
          Poradniki, orzecznictwo i sprawy w miastach
        </h2>
        <p className="text-[var(--color-text-secondary)] mb-6 max-w-2xl">
          Praktyczne omówienia najczęstszych spraw, wybrane orzeczenia i strony o sprawach prowadzonych w konkretnych miastach.
        </p>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--color-brand-primary)] mb-2">Poradniki</h3>
            <ul className="space-y-1.5">
              {porady.map((p) => (
                <li key={p.slug}>
                  <Link href={`/porady/${p.slug}`} className={link}>{p.tytul}</Link>
                </li>
              ))}
              <li>
                <Link href="/porady" className={`${link} font-semibold`}>Wszystkie poradniki →</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--color-brand-primary)] mb-2">Orzecznictwo</h3>
            <ul className="space-y-1.5">
              {precedensy.map((p) => (
                <li key={p.slug}>
                  <Link href={`/precedensy/${p.slug}`} className={link}>{p.title}</Link>
                </li>
              ))}
              <li>
                <Link href="/precedensy" className={`${link} font-semibold`}>Biblioteka precedensów →</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--color-brand-primary)] mb-2">W miastach</h3>
            <ul className="space-y-1.5">
              {PRIORYTET_MIASTA_TEMATY.map((sciezka) => (
                <li key={sciezka}>
                  <Link href={sciezka} className={link}>{etykietaMiasta(sciezka)}</Link>
                </li>
              ))}
              <li>
                <Link href="/konsultacja" className={link}>Konsultacja ekspercka</Link>
              </li>
              <li>
                <Link href="/miasta" className={`${link} font-semibold`}>Wszystkie miasta →</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
