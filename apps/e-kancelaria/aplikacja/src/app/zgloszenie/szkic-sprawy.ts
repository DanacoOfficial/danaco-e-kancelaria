// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Szkic zgłoszenia: zapisana sprawa jest wznawiana tylko przy niezmienionej treści analizy (UI02).

import { BASE_PLANS, PREMIUM_PLAN } from "@/data/plans";

// Pakiety z elementem „pismo” w engine (services/e-kancelaria/analysis/engine/pakiety.py: PRO, PAKIET_SPRAWY).
const PAKIETY_Z_PISMEM = new Set(["pro", "pakiet-sprawy", PREMIUM_PLAN.id]);

export const KLUCZ_STANU_FORMULARZA = "lexai_form_state_v1";
export const KLUCZ_SPRAWY = "lexai_case_id";
export const kluczTresciSprawy = (caseId: string) => `lexai_case_tresc_${caseId}`;

export interface TrescSprawy {
  categoryId: string | null;
  subtypeId: string | null;
  answers: Record<string, string>;
  email: string;
  pliki: ReadonlyArray<{ name: string; size: number; lastModified: number; description?: string }>;
  plikiKonta?: readonly string[];
  /** Pakiet i dodatki: zmiana pakietu zakłada nową sprawę zgodną z kasą (SPRZ-13). */
  plan?: string | null;
  dodatki?: readonly string[];
}

export function odciskTresci(t: TrescSprawy): string {
  const odpowiedzi = Object.keys(t.answers)
    .sort()
    .filter((k) => (t.answers[k] ?? "").trim() !== "")
    .map((k) => [k, t.answers[k].trim()]);
  const pliki = t.pliki.map((p) => [p.name, p.size, p.lastModified, (p.description ?? "").slice(0, 300)]);
  const konto = [...(t.plikiKonta ?? [])].sort();
  const dodatki = [...(t.dodatki ?? [])].sort();
  // Stałe pozycje: 4 – pliki, 5 – pliki konta, 6 – pakiet, 7 – dodatki.
  return JSON.stringify([t.categoryId, t.subtypeId, odpowiedzi, t.email.trim().toLowerCase(), pliki, konto, t.plan ?? null, dodatki]);
}

export function liczbaPlikowOdcisku(zapisany: string | null): number {
  try {
    const pliki = zapisany ? (JSON.parse(zapisany) as unknown[])[4] : null;
    return Array.isArray(pliki) ? pliki.length : 0;
  } catch {
    return 0;
  }
}

function liczbaPlikowKontaOdcisku(zapisany: string | null): number {
  try {
    const konto = zapisany ? (JSON.parse(zapisany) as unknown[])[5] : null;
    return Array.isArray(konto) ? konto.length : 0;
  } catch {
    return 0;
  }
}

/**
 * Powrót z kasy: pliki (indeks 4) i pliki konta (indeks 5) są już przy zapisanej sprawie, więc odcisk bierze je z niej
 * (bez nowej sprawy bez dokumentów).
 */
export function odciskZPlikamiSprawy(biezacy: string, zapisany: string | null): string {
  if (!liczbaPlikowOdcisku(zapisany) && !liczbaPlikowKontaOdcisku(zapisany)) return biezacy;
  try {
    const odcisk = JSON.parse(biezacy) as unknown[];
    const zapisane = JSON.parse(zapisany as string) as unknown[];
    odcisk[4] = zapisane[4];
    if (zapisane[5] !== undefined) odcisk[5] = zapisane[5];
    return JSON.stringify(odcisk);
  } catch {
    return biezacy;
  }
}

/** Wpis bez odcisku (sprzed tej zmiany) nie potwierdza zgodności, więc też wymaga nowej sprawy. */
export function trescBezZmian(zapisany: string | null, biezacy: string): boolean {
  return zapisany !== null && zapisany === biezacy;
}

/** Koniec szkicu: znika sprawa, jej odcisk i stan formularza; token zostaje dla strony wyniku. */
export function zakonczSzkic(magazyn: Pick<Storage, "getItem" | "removeItem">, caseId?: string): void {
  try {
    const zapisana = magazyn.getItem(KLUCZ_SPRAWY);
    if (caseId && zapisana && zapisana !== caseId) return;
    if (zapisana) magazyn.removeItem(kluczTresciSprawy(zapisana));
    magazyn.removeItem(KLUCZ_SPRAWY);
    magazyn.removeItem(KLUCZ_STANU_FORMULARZA);
  } catch {
    return;
  }
}

export const kluczPakietuSprawy = (caseId: string) => `lexai_case_plan_${caseId}`;

/** Czy pakiet obejmuje pismo procesowe; `null` dla pakietu nieznanego (np. dokupienia). */
export function pakietMaPismo(planId: string | null | undefined): boolean | null {
  if (!planId) return null;
  if (PAKIETY_Z_PISMEM.has(planId)) return true;
  return BASE_PLANS.some((p) => p.id === planId) ? false : null;
}
