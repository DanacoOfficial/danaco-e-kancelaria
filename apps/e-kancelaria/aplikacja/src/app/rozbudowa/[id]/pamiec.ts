// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Pamięć sesji strony rozbudowy: token sprawy-rodzica i utworzona sprawa dokupienia przeżywają przeładowanie
// oraz powrót z przerwanej płatności (cancel_url nie niesie tokenu). Storage jest opcjonalny – błędy są połykane.

export interface UtworzoneRozszerzenie {
  caseId: string;
  accessToken: string;
  kategoria?: string;
  email?: string;
  kwota?: number;
}

type Magazyn = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const domyslny = (): Magazyn | null => {
  try { return typeof sessionStorage === "undefined" ? null : sessionStorage; } catch { return null; }
};

export const kluczTokenu = (sprawa: string) => `lexai_token_${sprawa}`;
export const kluczDokupienia = (sprawa: string, wybor: string) => `ek_dokupienie_${sprawa}_${wybor}`;

export function zapiszToken(sprawa: string, token: string, magazyn: Magazyn | null = domyslny()): void {
  if (!magazyn || !token) return;
  try { magazyn.setItem(kluczTokenu(sprawa), token); } catch { /* storage jest opcjonalny */ }
}

export function odczytajToken(sprawa: string, magazyn: Magazyn | null = domyslny()): string {
  if (!magazyn) return "";
  try { return magazyn.getItem(kluczTokenu(sprawa)) ?? ""; } catch { return ""; }
}

export function zapiszDokupienie(
  sprawa: string, wybor: string, nowa: UtworzoneRozszerzenie, magazyn: Magazyn | null = domyslny(),
): void {
  if (!magazyn) return;
  try { magazyn.setItem(kluczDokupienia(sprawa, wybor), JSON.stringify(nowa)); } catch { /* storage jest opcjonalny */ }
}

/** Surowy zapis (do useSyncExternalStore: migawka musi być wartością prostą). */
export function surowoDokupienie(sprawa: string, wybor: string, magazyn: Magazyn | null = domyslny()): string | null {
  if (!magazyn) return null;
  try { return magazyn.getItem(kluczDokupienia(sprawa, wybor)); } catch { return null; }
}

export function parsujDokupienie(surowe: string | null): UtworzoneRozszerzenie | null {
  if (!surowe) return null;
  try {
    const d = JSON.parse(surowe) as Partial<UtworzoneRozszerzenie> | null;
    if (!d || typeof d.caseId !== "string" || typeof d.accessToken !== "string") return null;
    return {
      caseId: d.caseId,
      accessToken: d.accessToken,
      kategoria: typeof d.kategoria === "string" ? d.kategoria : undefined,
      email: typeof d.email === "string" ? d.email : undefined,
      kwota: typeof d.kwota === "number" ? d.kwota : undefined,
    };
  } catch { return null; }
}

export function odczytajDokupienie(
  sprawa: string, wybor: string, magazyn: Magazyn | null = domyslny(),
): UtworzoneRozszerzenie | null {
  return parsujDokupienie(surowoDokupienie(sprawa, wybor, magazyn));
}
