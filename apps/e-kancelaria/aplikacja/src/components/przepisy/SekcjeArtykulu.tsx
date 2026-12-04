// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import type { ReactNode } from "react";
import type { KartaOrzeczenia } from "@/lib/przepisy-tresc";
import type { PytanieArtykulu } from "@/data/przepisy-praktyka/typ";

const NAGLOWEK = "text-lg font-semibold mb-3";
const AKAPIT = "text-[var(--color-text-secondary)] leading-relaxed";

export function SkutekArtykulu({ akapity, dodatek }: { akapity: string[]; dodatek?: ReactNode }) {
  if (!akapity.length) return null;
  return (
    <section id="praktyczny-skutek" className="mt-10">
      <h2 className={NAGLOWEK}>Praktyczny skutek: co z tego przepisu wynika</h2>
      <div className="space-y-3">
        {akapity.map((a) => (
          <p key={a.slice(0, 40)} className={AKAPIT}>{a}</p>
        ))}
      </div>
      {dodatek}
    </section>
  );
}

export function OrzecznictwoArtykulu({
  wstep,
  karty,
  uwaga,
  adresWyszukiwarki,
}: {
  wstep: string;
  karty: KartaOrzeczenia[];
  uwaga: string | null;
  adresWyszukiwarki: string;
}) {
  return (
    <section id="orzecznictwo" className="mt-10">
      <h2 className={NAGLOWEK}>Jak to rozumie orzecznictwo</h2>
      <p className={`${AKAPIT} mb-4`}>{wstep}</p>
      {karty.length > 0 && (
        <ul className="space-y-4">
          {karty.map((k) => (
            <li key={k.naglowek} className="rounded-xl border border-[var(--color-border)] p-4">
              <h3 className="text-sm font-semibold">{k.naglowek}</h3>
              <blockquote className="mt-2 border-l-2 border-[var(--color-brand-gold)] pl-3 leading-relaxed text-[var(--color-text-secondary)]">
                „{k.teza}”
              </blockquote>
              <p className="mt-2 text-xs text-[var(--color-text-muted)]">{k.rodzajTezy}</p>
              {k.autorytet && <p className="mt-1 text-xs text-[var(--color-text-muted)]">{k.autorytet}</p>}
              {k.uwaga && <p className="mt-1 text-xs text-[var(--color-text-muted)]">{k.uwaga}</p>}
              <Link href={k.adres} rel="nofollow" prefetch={false} className="mt-2 inline-block text-xs text-[var(--color-brand-primary)] underline underline-offset-2">
                Karta orzeczenia w serwisie (dla zalogowanych)
              </Link>
            </li>
          ))}
        </ul>
      )}
      {uwaga && <p className="mt-3 text-xs text-[var(--color-text-muted)]">{uwaga}</p>}
      <p className="mt-3 text-sm">
        <Link href={adresWyszukiwarki} rel="nofollow" prefetch={false} className="text-[var(--color-brand-primary)] underline underline-offset-2">
          Szukaj dalszego orzecznictwa do tego przepisu w wyszukiwarce bazy (po założeniu bezpłatnego konta)
        </Link>
      </p>
    </section>
  );
}

export function LiteraturaArtykulu({ akapity }: { akapity: string[] }) {
  if (!akapity.length) return null;
  return (
    <section id="literatura" className="mt-10">
      <h2 className={NAGLOWEK}>Komentarze i linie orzecznicze w bazie</h2>
      <div className="space-y-3">
        {akapity.map((a) => (
          <p key={a.slice(0, 40)} className={AKAPIT}>{a}</p>
        ))}
      </div>
    </section>
  );
}

export function PytaniaArtykulu({ pytania, naglowek = "Najczęstsze pytania" }: { pytania: PytanieArtykulu[]; naglowek?: string }) {
  if (!pytania.length) return null;
  return (
    <section id="pytania" className="mt-10">
      <h2 className={NAGLOWEK}>{naglowek}</h2>
      <div className="space-y-5">
        {pytania.map((p) => (
          <div key={p.q}>
            <h3 className="font-medium mb-1">{p.q}</h3>
            <p className={AKAPIT}>{p.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
