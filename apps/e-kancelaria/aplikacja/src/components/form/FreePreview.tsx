// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useMemo } from "react";
import { Sparkles, AlertTriangle, FileCheck2, Scale, Clock } from "lucide-react";
import { categories, subtypes } from "@/data/categories";
import { DEADLINES, DOCUMENT_CHECKLISTS } from "@/utils/caseDetector";
import { CZAS_KONSULTACJI, KROTKO_CZAS_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";
import {
  BASE_PLANS, NAJTANSZY_PAKIET_Z_PISMEM, NAJTANSZY_PAKIET_ZE_STRATEGIA, PREMIUM_PLAN, type Plan,
} from "@/data/plans";

interface FreePreviewProps {
  categoryId: string;
  subtypeId: string;
  answers: Record<string, string>;
  /** Wybrany pakiet: lista „otrzymasz” pochodzi z jego cech. Bez niego pozycje wyższych pakietów są oznaczone. */
  planId?: string | null;
}

const najtanszyZ = (wzor: RegExp): Plan | undefined =>
  BASE_PLANS.filter((p) => p.features.some((f) => wzor.test(f))).reduce<Plan | undefined>(
    (min, p) => (!min || p.price < min.price ? p : min), undefined,
  );

/** Pozycje listy „co otrzymasz”: cechy wybranego pakietu albo lista ogólna z dopiskami „od pakietu …”. */
export function pozycjeCoOtrzymasz(planId?: string | null): string[] {
  const plan = planId ? [...BASE_PLANS, PREMIUM_PLAN].find((p) => p.id === planId) : undefined;
  if (plan) return plan.features;
  const strategia = NAJTANSZY_PAKIET_ZE_STRATEGIA.name;
  const orzecznictwo = najtanszyZ(/orzecznictw|wyroki sn/i)?.name ?? strategia;
  return [
    "Analiza prawna sprawy z podstawami prawnymi",
    "Rekomendowane następne kroki",
    `Ocena szans i warianty strategii (od pakietu ${strategia})`,
    `Orzecznictwo z sygnaturami (od pakietu ${orzecznictwo})`,
    `Gotowe pismo procesowe (od pakietu ${NAJTANSZY_PAKIET_Z_PISMEM.name}, ${NAJTANSZY_PAKIET_Z_PISMEM.price} zł netto)`,
  ];
}

// Wstępna ocena przed płatnością (typ sprawy, termin, dokumenty, zakres wyniku), liczona w przeglądarce bez API.
export default function FreePreview({ categoryId, subtypeId, answers, planId }: FreePreviewProps) {
  const pozycje = pozycjeCoOtrzymasz(planId);
  const nazwaPakietu = [...BASE_PLANS, PREMIUM_PLAN].find((p) => p.id === planId)?.name;
  const konsultacja = planId === PREMIUM_PLAN.id;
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
        <div className="mb-4 p-3 rounded-[var(--radius-input)] bg-[var(--color-error-bg,#fef2f2)] border border-[var(--color-error)]/30 flex items-start gap-3">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--color-error)]" />
          <div>
            <p className="text-sm font-semibold text-[var(--color-error)] mb-0.5">
              UWAGA — pilny termin
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              <strong>{urgentDeadline.action}</strong> &mdash; masz {urgentDeadline.okres} od doręczenia.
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
          {nazwaPakietu ? `W pakiecie „${nazwaPakietu}” otrzymasz` : "W pełnej analizie otrzymasz"}
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-[var(--color-text-secondary)]">
          {pozycje.map((pozycja) => (
            <li key={pozycja} className="flex items-start gap-2">
              <span className="text-[var(--color-brand-primary)] mt-0.5 shrink-0">✓</span>
              <span>{pozycja}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--color-brand-gold)]/20 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
        <Clock size={12} />
        {konsultacja
          ? <span>Odpowiedź eksperta <strong>{CZAS_KONSULTACJI.odpowiedz}</strong></span>
          : <span>Wynik pełnej analizy <strong>{KROTKO_CZAS_ANALIZY}</strong> {POCZATEK_LICZENIA}</span>}
      </div>
    </div>
  );
}
