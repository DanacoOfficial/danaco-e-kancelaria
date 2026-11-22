// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createElement } from "react";
import Link from "next/link";
import {
  Briefcase,
  ChevronRight,
  FilePen,
  FileText,
  Gavel,
  HeartCrack,
  KeyRound,
  Lock,
  Scale,
  ScrollText,
  Server,
  ShieldCheck,
  ShoppingCart,
  SquareParking,
  Trash2,
  Users,
  Wallet,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import { animacje, type Animacja } from "@/data/media";

/** Ikona tematu: karta na /pomoc i znacznik w nagłówku strony tematu. */
export const IKONY_TEMATOW: Record<string, LucideIcon> = {
  "nakaz-zaplaty": Gavel,
  "wezwanie-parking": SquareParking,
  "windykacja-komornik": Wallet,
  "pismo-procesowe": FileText,
  rozwod: HeartCrack,
  alimenty: Users,
  spadek: ScrollText,
  "wypowiedzenie-praca": Briefcase,
  umowa: FilePen,
  najem: KeyRound,
  konsument: ShoppingCart,
};

/** Ikona tematu jako element (bez tworzenia komponentu w trakcie renderowania). */
export function IkonaTematu({ slug, ...wlasciwosci }: { slug: string } & LucideProps) {
  return createElement(IKONY_TEMATOW[slug] ?? Scale, wlasciwosci);
}

/** Animacja marki przy sekcji „Co dostajesz w raporcie” (te same pliki co w poradnikach i na stronach miejskich). */
export const ANIMACJA_TEMATU: Record<string, Animacja> = {
  "nakaz-zaplaty": animacje.nakazZaplaty,
  "wezwanie-parking": animacje.mandatyParking,
  "windykacja-komornik": animacje.komornik,
  "pismo-procesowe": animacje.pismoZSadu,
  rozwod: animacje.rozwod,
  alimenty: animacje.alimenty,
  spadek: animacje.spadki,
  "wypowiedzenie-praca": animacje.prawoPracy,
  umowa: animacje.umowa,
  najem: animacje.codzienne,
  konsument: animacje.codzienne,
};

/** Tło nagłówka jak w poradnikach: siatka i złota poświata. */
export function TloNaglowka() {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.015] pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 47px, var(--color-text-light) 47px, var(--color-text-light) 48px), repeating-linear-gradient(90deg, transparent, transparent 47px, var(--color-text-light) 47px, var(--color-text-light) 48px)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -top-32 left-1/3 w-[600px] max-w-full h-[400px] rounded-full pointer-events-none opacity-50"
        style={{ background: "radial-gradient(ellipse at center, var(--color-brand-gold-muted) 0%, transparent 70%)" }}
      />
    </>
  );
}

const ODSYLACZ_OKRUSZKA =
  "inline-flex min-h-6 items-center py-1 text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] hover:underline transition-colors";

/** Okruszek w zapisie poradników: „Strona główna › Pomoc › temat”, bieżąca strona wyróżniona. */
export function OkruszekPomocy({ biezaca }: { biezaca?: string }) {
  return (
    <nav aria-label="Nawigacja okruszkowa" className="mb-8 text-sm">
      <ol className="flex flex-wrap items-center gap-x-2">
        <li>
          <Link href="/" className={ODSYLACZ_OKRUSZKA}>Strona główna</Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight size={14} className="text-[var(--color-text-light-muted)]" />
        </li>
        <li>
          {biezaca ? (
            <Link href="/pomoc" className={ODSYLACZ_OKRUSZKA}>Pomoc</Link>
          ) : (
            <span aria-current="page" className="text-[var(--color-text-light-secondary)]">Pomoc</span>
          )}
        </li>
        {biezaca && (
          <>
            <li aria-hidden="true">
              <ChevronRight size={14} className="text-[var(--color-text-light-muted)]" />
            </li>
            <li>
              <span aria-current="page" className="text-[var(--color-text-light-secondary)]">{biezaca}</span>
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}

const ZAUFANIE: Array<{ Ikona: LucideIcon; tekst: string }> = [
  { Ikona: Lock, tekst: "Połączenie szyfrowane SSL/TLS" },
  { Ikona: ShieldCheck, tekst: "Dane przetwarzane zgodnie z RODO" },
  { Ikona: Server, tekst: "Aplikacja w UE" },
  { Ikona: Trash2, tekst: "Sprawa bez konta usuwana po 30 dniach" },
];

/** Pasek zaufania pod nagłówkiem stron /pomoc. */
export function PasekZaufania() {
  return (
    <div className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
      <ul className="mx-auto max-w-[var(--container-wide)] px-6 py-4 flex flex-wrap gap-x-8 gap-y-2" aria-label="Bezpieczeństwo danych">
        {ZAUFANIE.map(({ Ikona, tekst }) => (
          <li key={tekst} className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
            <Ikona size={16} className="shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
            {tekst}
          </li>
        ))}
      </ul>
    </div>
  );
}
