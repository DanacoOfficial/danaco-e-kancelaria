// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import type { JednostkiMiasta } from "@/lib/jednostki-miasta";

type Props = { dane: JednostkiMiasta | null; miastoMiejscownik: string; miastoNazwa: string };

export default function InstytucjeMiasta({ dane, miastoMiejscownik, miastoNazwa }: Props) {
  if (!dane || (dane.sady.length === 0 && dane.komornicy.length === 0)) return null;
  return (
    <section className="mt-14" id="instytucje-w-miescie">
      <h2 className="text-2xl md:text-3xl font-bold mb-5 text-[var(--color-text-primary)] font-display">
        Sądy i komornicy {miastoMiejscownik}
      </h2>
      {dane.sady.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 text-[var(--color-text-primary)]">Sądy z siedzibą {miastoMiejscownik}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {dane.sady.map((j) => (
              <li key={j.id}>
                <Link href={`/instytucje/jednostka/${j.id}`} className="block rounded-xl border border-[var(--color-border)] p-3.5 text-sm hover:border-[var(--color-brand-gold)] transition-colors h-full">
                  {j.nazwa}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {dane.komornicy.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 text-[var(--color-text-primary)]">
            Kancelarie komornicze {miastoMiejscownik} (wybór: {dane.komornicy.length})
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2 text-sm">
            {dane.komornicy.map((j) => (
              <li key={j.id}>
                <Link href={`/instytucje/jednostka/${j.id}`} className="hover:underline">{j.nazwa}</Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
            Pełny wykaz: <Link href={`/instytucje?q=${encodeURIComponent(miastoNazwa)}`} className="underline">repozytorium instytucji — {miastoNazwa}</Link>.
          </p>
        </div>
      )}
    </section>
  );
}
