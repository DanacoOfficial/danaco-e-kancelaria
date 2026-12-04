// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { ZGODY_WYMAGANE, type KluczZgody, type ZgodyFormularza } from "@/lib/zgody";
import { otworzDokumentPrawny } from "@/components/layout/legal-hub-zdarzenie";
import { czyPoprawnyEmail } from "@/components/produkty/email-zamowienia";

export function emailValid(email: string): boolean {
  return czyPoprawnyEmail(email.trim());
}

export function missingConsents(consents: ZgodyFormularza): KluczZgody[] {
  return ZGODY_WYMAGANE.filter((k) => consents[k] !== true);
}

interface CheckoutDetailsProps {
  email: string;
  onEmailChange: (email: string) => void;
  emailLocked?: boolean;
  consents: ZgodyFormularza;
  onConsentChange: (key: KluczZgody, value: boolean) => void;
  showErrors: boolean;
}

const checkbox = "mt-0.5 w-6 h-6 shrink-0 rounded accent-[var(--color-brand-primary)] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2";

// Treść zgód i oświadczeń bez zmian względem dotychczasowego kroku „Szczegóły” (zmiana wyłącznie oznaczeń).
const DOCUMENTS = [
  { key: "regulamin" as const, label: "Akceptuję", linkText: "Regulamin", slug: "regulamin", required: true },
  { key: "owu" as const, label: "Akceptuję", linkText: "Ogólne Warunki Umowy (OWU)", slug: "owu", required: true },
  { key: "rodo" as const, label: "Wyrażam zgodę na przetwarzanie danych osobowych zgodnie z", linkText: "Klauzulą RODO", slug: "rodo", required: false },
];

const STATEMENTS = [
  {
    key: "zadanieSwiadczenia" as const,
    text: "Żądam rozpoczęcia świadczenia, czyli przygotowania i dostarczenia analizy, przed upływem 14-dniowego terminu do odstąpienia od umowy.",
  },
  {
    key: "utrataOdstapienia" as const,
    text: "Przyjmuję do wiadomości, że po pełnym wykonaniu świadczenia, czyli udostępnieniu mi wyniku analizy, utracę prawo odstąpienia od umowy.",
  },
];

export default function CheckoutDetails({
  email, onEmailChange, emailLocked = false, consents, onConsentChange, showErrors,
}: CheckoutDetailsProps) {
  const [touched, setTouched] = useState(false);
  const emailError = (touched || showErrors) && !emailValid(email);
  const missing = missingConsents(consents);
  const consentError = (key: KluczZgody) => showErrors && missing.includes(key);

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="pole-0" className="block text-sm font-medium mb-2">
          Twój e-mail
        </label>
        <input
          id="pole-0"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          readOnly={emailLocked}
          onChange={(e) => { onEmailChange(e.target.value); setTouched(true); }}
          onBlur={() => setTouched(true)}
          placeholder="jan.kowalski@email.pl"
          aria-invalid={emailError || undefined}
          aria-describedby={emailError ? "email-error email-hint" : "email-hint"}
          className={`w-full px-4 py-3 rounded-[var(--radius-input)] border text-base bg-[var(--color-bg-surface)] focus:outline-none ${
            emailError ? "border-[var(--color-error)]" : "border-[var(--color-border-default)] focus:border-[var(--color-brand-primary)]"
          }`}
        />
        {emailError && (
          <p id="email-error" className="text-xs text-[var(--color-error)] mt-1">
            Podaj poprawny adres e-mail (np. jan@email.pl) — wyślemy na niego wynik i potwierdzenie zakupu.
          </p>
        )}
        <p id="email-hint" className="text-xs text-[var(--color-text-muted)] mt-1">
          {emailLocked
            ? "Adres Twojego konta: wynik analizy trafi do panelu konta i na ten adres."
            : "Na ten adres wyślemy wynik analizy i potwierdzenie zakupu. To jedyne pole potrzebne do zakupu."}
        </p>
      </div>

      <div className="space-y-3">
        <p className="text-xs text-[var(--color-text-muted)]">
          Do zakupu potrzebne są akceptacja Regulaminu i OWU oraz oba oświadczenia o rozpoczęciu analizy
          (wymóg ustawy o prawach konsumenta). Pozostałe zgody są opcjonalne.
        </p>
        {DOCUMENTS.map((d) => (
          <label key={d.key} className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
            <input
              type="checkbox"
              checked={consents[d.key]}
              aria-required={d.required}
              aria-invalid={consentError(d.key) || undefined}
              onChange={(e) => onConsentChange(d.key, e.target.checked)}
              className={checkbox}
            />
            <span className={consentError(d.key) ? "text-[var(--color-error)]" : "text-[var(--color-text-secondary)]"}>
              {d.label}{" "}
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); otworzDokumentPrawny(d.slug); }}
                className="underline text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)]"
              >
                {d.linkText}
              </button>
              {!d.required && <span className="text-[var(--color-text-muted)]"> (opcjonalnie)</span>}
            </span>
          </label>
        ))}

        <fieldset className="mt-2 p-4 rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-2)] space-y-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Rozpoczęcie analizy przed upływem 14 dni
          </legend>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            Konsument może odstąpić od umowy zawartej na odległość w ciągu 14 dni. Analizę zaczynamy
            od razu po płatności, dlatego potrzebujemy Twojego żądania i potwierdzenia, że prawo
            odstąpienia wygasa po dostarczeniu wyniku (art. 38 ust. 1 pkt 13 ustawy o prawach konsumenta,{" "}
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); otworzDokumentPrawny("regulamin"); }}
              className="underline text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)]"
            >
              § 11 Regulaminu
            </button>
            ). Potwierdzenie oświadczeń wyślemy e-mailem po zakupie.
          </p>
          {STATEMENTS.map((z) => (
            <label key={z.key} className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
              <input
                type="checkbox"
                checked={consents[z.key]}
                aria-required="true"
                aria-invalid={consentError(z.key) || undefined}
                onChange={(e) => onConsentChange(z.key, e.target.checked)}
                className={checkbox}
              />
              <span className={consentError(z.key) ? "text-[var(--color-error)]" : "text-[var(--color-text-secondary)]"}>{z.text}</span>
            </label>
          ))}
        </fieldset>

        <label className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
          <input type="checkbox" checked={consents.newsletter} onChange={(e) => onConsentChange("newsletter", e.target.checked)} className={checkbox} />
          <span className="text-[var(--color-text-secondary)]">
            Chcę dostawać newsletter z poradami prawnymi i informacjami o platformie.
            Wypisuję się jednym kliknięciem.
          </span>
        </label>

        <label className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
          <input type="checkbox" checked={consents.przypomnienie} onChange={(e) => onConsentChange("przypomnienie", e.target.checked)} className={checkbox} />
          <span className="text-[var(--color-text-secondary)]">
            Jeśli nie dokończę zgłoszenia, przypomnijcie mi o nim jednym e-mailem (adres usuwamy po 30 dniach).
          </span>
        </label>

        {showErrors && missing.length > 0 && (
          <p role="alert" className="text-xs text-[var(--color-error)]">
            Zaznacz akceptację Regulaminu i OWU oraz oba oświadczenia o rozpoczęciu analizy — bez nich nie możemy przyjąć zamówienia.
          </p>
        )}
      </div>
    </div>
  );
}
