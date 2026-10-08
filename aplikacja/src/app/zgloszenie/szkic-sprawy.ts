// Szkic zgłoszenia: zapisana sprawa jest wznawiana tylko przy niezmienionej treści analizy (UI02).

import { BASE_PLANS, PREMIUM_PLAN } from "@/data/plans";

// Pakiety z elementem „pismo” w silniku (danaco-core-lexai-pro/silnik/pakiety.py: PRO, PAKIET_SPRAWY).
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
  /** Identyfikatory plików z przestrzeni konta kopiowanych do sprawy (zlecenie z panelu). */
  plikiKonta?: readonly string[];
}

export function odciskTresci(t: TrescSprawy): string {
  const odpowiedzi = Object.keys(t.answers)
    .sort()
    .filter((k) => (t.answers[k] ?? "").trim() !== "")
    .map((k) => [k, t.answers[k].trim()]);
  const pliki = t.pliki.map((p) => [p.name, p.size, p.lastModified, (p.description ?? "").slice(0, 300)]);
  const konto = [...(t.plikiKonta ?? [])].sort();
  return JSON.stringify([t.categoryId, t.subtypeId, odpowiedzi, t.email.trim().toLowerCase(), pliki, ...(konto.length ? [konto] : [])]);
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
