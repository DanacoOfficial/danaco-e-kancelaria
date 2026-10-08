"use client";

import { useState, useMemo } from "react";
import { categories, subtypes, questions as questionsData } from "@/data/categories";
import DeadlineCard from "@/components/case/DeadlineCard";
import DocumentChecklist from "@/components/case/DocumentChecklist";
import CaseStrengthMeter from "@/components/case/CaseStrengthMeter";
import { zgodyKompletne, type KluczZgody, type ZgodyFormularza } from "@/lib/zgody";
import { otworzDokumentPrawny } from "@/components/layout/legal-hub-zdarzenie";

interface StepSummaryProps {
  categoryId: string;
  subtypeId: string;
  answers: Record<string, string>;
  fileCount: number;
  email: string;
  onEmailChange: (email: string) => void;
  consents: ZgodyFormularza;
  onConsentChange: (key: KluczZgody, val: boolean) => void;
  isDemo?: boolean;
  /** Zlecenie z panelu konta: adres konta, bez możliwości zmiany (wynik trafia do konta). */
  emailZablokowany?: boolean;
}

export default function StepSummary({
  categoryId,
  subtypeId,
  answers,
  fileCount,
  email,
  onEmailChange,
  consents,
  onConsentChange,
  isDemo = false,
  emailZablokowany = false,
}: StepSummaryProps) {
  const [emailTouched, setEmailTouched] = useState(false);
  const category = categories.find((c) => c.id === categoryId);
  const subtype = subtypes[categoryId]?.find((s) => s.id === subtypeId);
  const emailValid = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);

  // Mapowanie klucza pytania → ludzka etykieta (z data/categories)
  const questionLabelMap = useMemo(() => {
    const list = questionsData[subtypeId] || questionsData._default || [];
    const map: Record<string, string> = {};
    for (const q of list) {
      map[q.id] = q.label;
    }
    return map;
  }, [subtypeId]);

  const answerEntries = Object.entries(answers);

  return (
    <div>
      <h2 className="text-xl md:text-2xl font-bold mb-2 font-display">
        Podsumowanie zgłoszenia
      </h2>
      <p className="text-sm text-[var(--color-text-secondary)] mb-6">
        Sprawdź dane przed przejściem do wyboru pakietu.
      </p>

      {/* Summary */}
      <div className="space-y-3 mb-6 p-4 rounded-[var(--radius-card)] bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
        <div className="flex justify-between text-sm">
          <span className="text-[var(--color-text-muted)]">Kategoria:</span>
          <span className="font-medium">{category?.label}</span>
        </div>
        {subtype && (
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-muted)]">Podtyp:</span>
            <span className="font-medium">{subtype.label}</span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-[var(--color-text-muted)]">Dokumenty:</span>
          <span className="font-medium">{fileCount}</span>
        </div>
      </div>

      {/* Answers review */}
      {answerEntries.length > 0 && (
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
            Twoje odpowiedzi
          </p>
          <div className="space-y-2 p-4 rounded-[var(--radius-card)] bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
            {answerEntries.map(([key, value]) => {
              const isMulti = value.includes("|||");
              const display = isMulti
                ? value.split("|||").join(", ")
                : value;
              const label = questionLabelMap[key] || key;
              return (
                <div key={key} className="text-sm">
                  <p className="text-[var(--color-text-muted)] text-xs mb-0.5">{label}</p>
                  <p className="text-[var(--color-text-primary)]">
                    {display.length > 200 ? display.slice(0, 200) + "..." : display}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Case strength + Deadline + Document checklist */}
      <div className="space-y-4 mb-6">
        <CaseStrengthMeter answers={answers} fileCount={fileCount} subtypeId={subtypeId} />
        <DeadlineCard subtypeId={subtypeId} />
        <DocumentChecklist subtypeId={subtypeId} />
      </div>

      <p className="text-xs text-[var(--color-text-muted)] mb-6 p-3 rounded-lg bg-[var(--color-brand-50)]">
        Cenę zobaczysz w następnym kroku po wyborze pakietu analizy.
      </p>

      {/* Email */}
      <div className="mb-6">
        <label htmlFor="pole-0" className="block text-sm font-medium mb-2">
          Twój email <span className="text-[var(--color-error)]">*</span>
        </label>
        <input id="pole-0"
          type="email"
          value={email}
          readOnly={emailZablokowany}
          onChange={(e) => {
            onEmailChange(e.target.value);
            if (!emailTouched) setEmailTouched(true);
          }}
          onBlur={() => setEmailTouched(true)}
          placeholder="jan.kowalski@email.pl"
          aria-invalid={emailTouched && !emailValid}
          aria-describedby={emailTouched && !emailValid ? "email-error" : "email-hint"}
          className={`w-full px-4 py-3 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-surface)] focus:outline-none ${
            emailTouched && !emailValid
              ? "border-[var(--color-error)]"
              : "border-[var(--color-border-default)] focus:border-[var(--color-brand-primary)]"
          }`}
        />
        {emailTouched && !emailValid && (
          <p id="email-error" className="text-xs text-[var(--color-error)] mt-1">
            Podaj prawidłowy adres email (np. jan@email.pl)
          </p>
        )}
        <p id="email-hint" className="text-xs text-[var(--color-text-muted)] mt-1">
          {emailZablokowany
            ? "Adres Twojego konta: wynik analizy trafi do panelu konta i na ten adres."
            : "Na ten adres wyślemy wynik analizy."}
        </p>
      </div>

      {/* Consents */}
      <div className="space-y-3">
        {[
          {
            key: "regulamin" as const,
            label: "Akceptuję",
            linkText: "Regulamin",
            slug: "regulamin",
            required: true,
          },
          {
            key: "owu" as const,
            label: "Akceptuję",
            linkText: "Ogólne Warunki Umowy (OWU)",
            slug: "owu",
            required: true,
          },
          {
            key: "rodo" as const,
            label: "Wyrażam zgodę na przetwarzanie danych osobowych zgodnie z",
            linkText: "Klauzulą RODO",
            slug: "rodo",
            required: true,
          },
        ].map((consent) => (
          <label key={consent.key} className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
            <input
              type="checkbox"
              checked={consents[consent.key]}
              onChange={(e) => onConsentChange(consent.key, e.target.checked)}
              className="mt-0.5 w-6 h-6 rounded accent-[var(--color-brand-primary)] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2"
            />
            <span className="text-[var(--color-text-secondary)]">
              {consent.label}{" "}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  otworzDokumentPrawny(consent.slug);
                }}
                className="underline text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)]"
              >
                {consent.linkText}
              </button>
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
            odstąpienia wygasa po dostarczeniu wyniku (art. 38 pkt 13 ustawy o prawach konsumenta,{" "}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                otworzDokumentPrawny("regulamin");
              }}
              className="underline text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)]"
            >
              § 11 Regulaminu
            </button>
            ). Potwierdzenie oświadczeń wyślemy e-mailem po zakupie.
          </p>
          {[
            {
              key: "zadanieSwiadczenia" as const,
              tekst: "Żądam rozpoczęcia świadczenia, czyli przygotowania i dostarczenia analizy, przed upływem 14-dniowego terminu do odstąpienia od umowy.",
            },
            {
              key: "utrataOdstapienia" as const,
              tekst: "Przyjmuję do wiadomości, że po pełnym wykonaniu świadczenia, czyli udostępnieniu mi wyniku analizy, utracę prawo odstąpienia od umowy.",
            },
          ].map((z) => (
            <label key={z.key} className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
              <input
                type="checkbox"
                checked={consents[z.key]}
                onChange={(e) => onConsentChange(z.key, e.target.checked)}
                className="mt-0.5 w-6 h-6 shrink-0 rounded accent-[var(--color-brand-primary)] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2"
              />
              <span className="text-[var(--color-text-secondary)]">
                {z.tekst} <span className="text-[var(--color-error)]" aria-hidden="true">*</span>
              </span>
            </label>
          ))}
        </fieldset>

        {/* Newsletter — opcjonalny */}
        <label className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
          <input
            type="checkbox"
            checked={consents.newsletter}
            onChange={(e) => onConsentChange("newsletter", e.target.checked)}
            className="mt-0.5 w-6 h-6 rounded accent-[var(--color-brand-primary)] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2"
          />
          <span className="text-[var(--color-text-secondary)]">
            Chcę dostawać newsletter z poradami prawnymi i informacjami o platformie.
            Wypisuję się jednym kliknięciem.
            {isDemo && (
              <span className="block text-xs text-[var(--color-text-muted)] mt-1">
                Dla darmowego demo zapis na newsletter jest warunkiem korzystania z tej usługi.
              </span>
            )}
          </span>
        </label>

        <label className="flex items-start gap-3 text-sm cursor-pointer py-2 -my-2">
          <input
            type="checkbox"
            checked={consents.przypomnienie}
            onChange={(e) => onConsentChange("przypomnienie", e.target.checked)}
            className="mt-0.5 w-6 h-6 rounded accent-[var(--color-brand-primary)] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2"
          />
          <span className="text-[var(--color-text-secondary)]">
            Jeśli nie dokończę zgłoszenia, przypomnijcie mi o nim jednym e-mailem (adres usuwamy po 30 dniach).
          </span>
        </label>
      </div>

      {(() => {
        const missing = !zgodyKompletne(consents) || (isDemo && !consents.newsletter);
        return missing ? (
          <p className="text-xs text-[var(--color-text-muted)] mt-3">
            {isDemo
              ? "Zaznacz wszystkie zgody (w tym newsletter — warunek darmowego demo), aby przejść dalej."
              : "Zaznacz wymagane zgody i oba oświadczenia o rozpoczęciu analizy, aby przejść dalej."}
          </p>
        ) : null;
      })()}
    </div>
  );
}
