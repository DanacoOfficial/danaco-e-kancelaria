// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import type { ZgodyFormularza } from "@/lib/zgody";

interface ZgodyZamowieniaProps {
  zgody: ZgodyFormularza;
  onZmiana: (klucz: keyof ZgodyFormularza, wartosc: boolean) => void;
  disabled?: boolean;
  /** Treść oświadczeń: analiza (domyślnie) albo plan konta i kredyty wyszukiwarki AI. */
  przedmiot?: "analiza" | "konto";
}

// Bez „*” (polecenie Danaco Official 27.10.2026): wymagane są Regulamin, OWU i oba oświadczenia, RODO jest opcjonalne.
const DOKUMENTY = [
  { key: "regulamin" as const, label: "Akceptuję", linkText: "Regulamin", href: "/regulamin", wymagana: true },
  { key: "owu" as const, label: "Akceptuję", linkText: "Ogólne Warunki Umowy (OWU)", href: "/owu", wymagana: true },
  { key: "rodo" as const, label: "Wyrażam zgodę na przetwarzanie danych osobowych zgodnie z", linkText: "Klauzulą RODO", href: "/rodo", wymagana: false },
];

const OSWIADCZENIA = [
  { key: "zadanieSwiadczenia" as const, tekst: "Żądam rozpoczęcia świadczenia, czyli przygotowania i dostarczenia analizy, przed upływem 14-dniowego terminu do odstąpienia od umowy." },
  { key: "utrataOdstapienia" as const, tekst: "Przyjmuję do wiadomości, że po pełnym wykonaniu świadczenia, czyli udostępnieniu mi wyniku analizy, utracę prawo odstąpienia od umowy." },
];

// Plan konta i kredyty (Regulamin § 8d i § 11 ust. 8–9): świadczenie rusza od razu po płatności.
const OSWIADCZENIA_KONTA = [
  { key: "zadanieSwiadczenia" as const, tekst: "Żądam rozpoczęcia świadczenia, czyli udostępnienia planu konta albo zakupionych kredytów i zapytań do asystenta, przed upływem 14-dniowego terminu do odstąpienia od umowy." },
  { key: "utrataOdstapienia" as const, tekst: "Przyjmuję do wiadomości, że w razie odstąpienia od umowy zapłacę za świadczenie spełnione do chwili odstąpienia, a po pełnym wykonaniu świadczenia utracę prawo odstąpienia od umowy." },
];

/** Zgody zamówienia dokupionego po wyniku — te same co w kreatorze (art. 38 pkt 13 upk). */
export default function ZgodyZamowienia({ zgody, onZmiana, disabled = false, przedmiot = "analiza" }: ZgodyZamowieniaProps) {
  const oswiadczenia = przedmiot === "konto" ? OSWIADCZENIA_KONTA : OSWIADCZENIA;
  const pole = "mt-0.5 w-6 h-6 shrink-0 rounded accent-[var(--color-brand-primary)] cursor-pointer";
  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--color-text-muted)]">
        Do zamówienia potrzebne są akceptacja Regulaminu i OWU oraz oba oświadczenia o rozpoczęciu świadczenia.
      </p>
      {DOKUMENTY.map((d) => (
        <label key={d.key} className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" checked={zgody[d.key]} disabled={disabled} onChange={(e) => onZmiana(d.key, e.target.checked)} aria-required={d.wymagana} className={pole} />
          <span className="text-[var(--color-text-secondary)]">
            {d.label}{" "}
            <Link href={d.href} target="_blank" className="underline text-[var(--color-text-link)]">{d.linkText}</Link>
            {!d.wymagana && <span className="text-[var(--color-text-muted)]"> (opcjonalnie)</span>}
          </span>
        </label>
      ))}
      <fieldset className="p-4 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-2)] space-y-3">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          {przedmiot === "konto" ? "Rozpoczęcie świadczenia przed upływem 14 dni" : "Rozpoczęcie analizy przed upływem 14 dni"}
        </legend>
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          {przedmiot === "konto" ? (
            <>
              Konsument może odstąpić od umowy zawartej na odległość w ciągu 14 dni. Plan konta albo
              zakupione zapytania udostępniamy od razu po płatności, dlatego potrzebujemy Twojego żądania;
              przy odstąpieniu płacisz za świadczenie spełnione do tej chwili (art. 35 ustawy o prawach konsumenta,{" "}
              <Link href="/regulamin" target="_blank" className="underline text-[var(--color-text-link)]">§ 11 Regulaminu</Link>
              ). Potwierdzenie oświadczeń wyślemy e-mailem po zakupie.
            </>
          ) : (
            <>
              Konsument może odstąpić od umowy zawartej na odległość w ciągu 14 dni. Analizę zaczynamy
              od razu po płatności, dlatego potrzebujemy Twojego żądania i potwierdzenia, że prawo
              odstąpienia wygasa po dostarczeniu wyniku (art. 38 ust. 1 pkt 13 ustawy o prawach konsumenta,{" "}
              <Link href="/regulamin" target="_blank" className="underline text-[var(--color-text-link)]">§ 11 Regulaminu</Link>
              ). Potwierdzenie oświadczeń wyślemy e-mailem po zakupie.
            </>
          )}
        </p>
        {oswiadczenia.map((z) => (
          <label key={z.key} className="flex items-start gap-3 text-sm cursor-pointer">
            <input type="checkbox" checked={zgody[z.key]} disabled={disabled} onChange={(e) => onZmiana(z.key, e.target.checked)} aria-required="true" className={pole} />
            <span className="text-[var(--color-text-secondary)]">
              {z.tekst}
            </span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
