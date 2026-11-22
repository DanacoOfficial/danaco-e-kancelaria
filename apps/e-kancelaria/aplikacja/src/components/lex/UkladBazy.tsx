// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import type { ReactNode } from "react";
import { Database } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { adresStrefy } from "@/lib/strefa-klienta";

/** Ogniwo ścieżki. Ostatnie ogniwo podaje się bez adresu. */
export interface Ogniwo {
  etykieta: string;
  adres?: string;
}

/**
 * Wspólny układ stron strefy bazy Danaco LEX: ścieżka, nagłówek, treść.
 * Wszystkie strefy bazy wyglądają tak samo, więc żadne wejście nie sprawia
 * wrażenia obcej wyspy — § 6 wymaga jednej struktury, nie zbioru widoków.
 */
export default function UkladBazy({
  sciezka,
  tytul,
  podtytul,
  children,
}: {
  sciezka: Ogniwo[];
  tytul: string;
  podtytul?: string;
  children: ReactNode;
}) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-20">
        <div className="mx-auto max-w-5xl px-6">
          <nav aria-label="Ścieżka" className="text-sm text-[var(--color-text-muted)] mb-6">
            {sciezka.map((o, i) => (
              <span key={`${o.etykieta}-${i}`}>
                {i > 0 ? " · " : ""}
                {o.adres ? (
                  <Link href={o.adres} className="hover:underline">
                    {o.etykieta}
                  </Link>
                ) : (
                  o.etykieta
                )}
              </span>
            ))}
          </nav>

          <div className="flex items-start gap-3 mb-8">
            <div className="hidden sm:inline-flex w-11 h-11 rounded-full bg-[var(--color-brand-50)] items-center justify-center shrink-0">
              <Database size={20} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-display leading-tight">{tytul}</h1>
              {podtytul ? (
                <p className="text-[var(--color-text-secondary)] mt-1.5">{podtytul}</p>
              ) : null}
            </div>
          </div>

          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}

/**
 * Zaproszenie dla osoby bez konta (§ 8): brak konta nigdy nie kończy się
 * błędem — zawsze baner z odnośnikami do rejestracji i do logowania, z frazą
 * zapamiętaną w ścieżce powrotu.
 */
export function ZaproszenieBazy({ sciezkaPowrotu, co }: { sciezkaPowrotu: string; co: string }) {
  const powrot = encodeURIComponent(sciezkaPowrotu);
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/35 bg-[var(--color-bg-surface)] p-8 text-center">
      <Database size={28} className="mx-auto text-[var(--color-brand-gold)] mb-4" aria-hidden="true" />
      <h2 className="font-display text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
        {co} — dostęp bezpłatny, wymaga konta
      </h2>
      <p className="text-base text-[var(--color-text-secondary)] max-w-xl mx-auto mb-6">
        Załóż konto, żeby korzystać z bazy Danaco LEX. Bez opłat i bez hasła — wystarczy adres
        e-mail, na który przyjdzie odsyłacz. Po zalogowaniu wrócisz dokładnie tutaj.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href={adresStrefy(`/rejestracja?powrot=${powrot}`)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm"
        >
          Załóż bezpłatne konto
        </Link>
        <Link
          href={adresStrefy(`/zaloguj?powrot=${powrot}`)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium text-[var(--color-text-secondary)]"
        >
          Mam już konto — zaloguj mnie
        </Link>
      </div>
    </div>
  );
}

/** Komunikat o niedostępnym odczycie. Treści niepełnej nie pokazujemy nigdy. */
export function BladOdczytu({ co }: { co: string }) {
  return (
    <p className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
      Baza nie odpowiedziała na to zapytanie ({co}). Spróbuj ponownie za chwilę — treści
      w wersji niepełnej nie pokazujemy.
    </p>
  );
}

/** Przejście między stronami wykazu. Adres bazowy niesie już filtry. */
export function Stronicowanie({
  adresBazowy,
  strona,
  razem,
  naStrone,
}: {
  adresBazowy: string;
  strona: number;
  razem: number;
  naStrone: number;
}) {
  const stron = Math.max(1, Math.ceil(razem / naStrone));
  if (stron <= 1) return null;
  const laczyk = adresBazowy.includes("?") ? "&" : "?";
  return (
    <nav aria-label="Strony wykazu" className="flex gap-3 mt-6 text-sm">
      {strona > 1 && (
        <Link href={`${adresBazowy}${laczyk}strona=${strona - 1}`} className="hover:underline">
          ← Poprzednie
        </Link>
      )}
      <span className="text-[var(--color-text-muted)]">
        Strona {strona} z {stron}
      </span>
      {strona < stron && (
        <Link href={`${adresBazowy}${laczyk}strona=${strona + 1}`} className="hover:underline">
          Następne →
        </Link>
      )}
    </nav>
  );
}
