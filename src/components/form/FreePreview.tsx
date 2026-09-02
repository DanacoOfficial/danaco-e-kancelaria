"use client";

import { useMemo } from "react";
import { Sparkles, AlertTriangle, FileCheck2, Scale, Clock } from "lucide-react";
import { categories, subtypes } from "@/data/categories";
import { DEADLINES, DOCUMENT_CHECKLISTS } from "@/utils/caseDetector";

interface FreePreviewProps {
  categoryId: string;
  subtypeId: string;
  answers: Record<string, string>;
}

/**
 * Free preview — pokazuje wstępną ocenę sprawy ZANIM klient zapłaci.
 *
 * Audyt 2026-05-30: brak free preview był jednym z głównych blockerów konwersji.
 * Klient nie wiedział czego się spodziewa po zapłaceniu — psychologiczne ryzyko
 * było zbyt wysokie dla pierwszej sprzedaży.
 *
 * Free preview:
 *   1. Auto-categorized typ sprawy (zaufanie do precyzji systemu)
 *   2. Krytyczny deadline (jeśli dotyczy) — pokazuje że system rozumie sprawę
 *   3. Lista dokumentów do dołączenia (czego potrzeba do analizy)
 *   4. „Co dostaniesz w pełnej analizie" — buduje wartość pakietu
 *
 * Wszystko client-side, bez API call — natychmiastowy feedback.
 */
export default function FreePreview({ categoryId, subtypeId, answers }: FreePreviewProps) {
  const preview = useMemo(() => {
    const category = categories.find((c) => c.id === categoryId);
    const subtype = subtypes[categoryId]?.find((s) => s.id === subtypeId);
    const deadlines = DEADLINES[subtypeId] || [];
    const docs = DOCUMENT_CHECKLISTS[subtypeId] || [];
    const requiredDocs = docs.filter((d) => d.required);
    const optionalDocs = docs.filter((d) => !d.required);

    // Wstępna ocena na podstawie odpowiedzi (lekkie heuristics)
    const answerCount = Object.keys(answers).filter((k) => answers[k]?.trim()).length;

    return {
      category,
      subtype,
      deadlines,
      requiredDocs,
      optionalDocs,
      answerCount,
    };
  }, [categoryId, subtypeId, answers]);

  if (!preview.category) return null;

  const urgentDeadline = preview.deadlines.find((d) => d.urgent);

  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/40 bg-gradient-to-br from-[var(--color-brand-gold)]/[0.06] to-transparent p-5 md:p-6">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={16} className="text-[var(--color-brand-gold)]" />
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand-gold)]">
          Wstępna ocena Twojej sprawy
        </span>
      </div>

      <h3 className="text-lg md:text-xl font-bold mb-1 font-display text-[var(--color-text-primary)]">
        {preview.subtype?.label || preview.category.label}
      </h3>
      <p className="text-sm text-[var(--color-text-secondary)] mb-5">
        Kategoria: <strong>{preview.category.label}</strong>
        {preview.answerCount > 0 && (
          <> &middot; Odpowiedzi: <strong>{preview.answerCount}</strong></>
        )}
      </p>

      {/* Pilny termin — jeśli dotyczy */}
      {urgentDeadline && (
        <div className="mb-4 p-3 rounded-[var(--radius-input)] bg-[var(--color-error-bg,#fef2f2)] border border-[var(--color-error,#dc2626)]/30 flex items-start gap-3">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--color-error,#dc2626)]" />
          <div>
            <p className="text-sm font-semibold text-[var(--color-error,#dc2626)] mb-0.5">
              UWAGA — pilny termin
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              <strong>{urgentDeadline.action}</strong> &mdash; masz {urgentDeadline.days} dni od doręczenia.
              Przekroczenie oznacza utratę prawa do działania.
            </p>
          </div>
        </div>
      )}

      {/* Dokumenty wymagane */}
      {preview.requiredDocs.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
            <FileCheck2 size={13} />
            Dokumenty potrzebne do analizy
          </p>
          <ul className="space-y-1">
            {preview.requiredDocs.map((d, i) => (
              <li key={i} className="text-sm text-[var(--color-text-secondary)] flex items-start gap-2">
                <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">&bull;</span>
                <span>{d.doc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Co dostaniesz */}
      <div className="pt-4 border-t border-[var(--color-brand-gold)]/20">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
          <Scale size={13} />
          W pełnej analizie otrzymasz
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-[var(--color-text-secondary)]">
          <li className="flex items-start gap-2">
            <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">✓</span>
            <span>Ocena szans wygrania</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">✓</span>
            <span>Konkretne podstawy prawne</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">✓</span>
            <span>Rekomendowane następne kroki</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">✓</span>
            <span>Aktualne orzecznictwo z sygnaturami</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">✓</span>
            <span>Wskazanie właściwego sądu</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">✓</span>
            <span>Gotowe pismo procesowe (pakiet od 249 zł)</span>
          </li>
        </ul>
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--color-brand-gold)]/20 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
        <Clock size={12} />
        <span>Wynik pełnej analizy do <strong>15 minut</strong> po opłaceniu pakietu</span>
      </div>
    </div>
  );
}
