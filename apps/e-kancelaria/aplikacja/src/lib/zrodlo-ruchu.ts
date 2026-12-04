// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
export type KanalRuchu = "ads" | "kampania" | "organic" | "odsylacz" | "bezposrednio";

export interface ZrodloRuchu {
  kanal: KanalRuchu;
  zrodlo?: string;
  kampania?: string;
}

const WYSZUKIWARKI = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|yandex|brave)\./i;
const PARAMETRY_ADS = ["gclid", "gbraid", "wbraid", "gad_source", "gad_campaignid"];

// Tylko znaki bezpieczne dla identyfikatorów w zdarzeniach; adres, parametry osobowe i identyfikator kliknięcia nie wychodzą.
function czysty(v: string | null | undefined): string | undefined {
  const c = (v ?? "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40);
  return c || undefined;
}

export function zrodloRuchu(adresStrony: string, odsylacz: string): ZrodloRuchu {
  let q: URLSearchParams;
  try {
    q = new URL(adresStrony, "https://e-kancelaria.app").searchParams;
  } catch {
    q = new URLSearchParams();
  }
  const medium = (q.get("utm_medium") ?? "").toLowerCase();
  if (PARAMETRY_ADS.some((p) => q.has(p)) || ["cpc", "ppc", "paid", "paidsearch"].includes(medium)) {
    return { kanal: "ads", zrodlo: czysty(q.get("utm_source")) ?? "google", kampania: czysty(q.get("gad_campaignid") ?? q.get("utm_campaign")) };
  }
  if (q.has("utm_source")) {
    return { kanal: "kampania", zrodlo: czysty(q.get("utm_source")), kampania: czysty(q.get("utm_campaign")) };
  }
  let host = "";
  try {
    host = odsylacz ? new URL(odsylacz).hostname : "";
  } catch { /* odsyłacz nieczytelny */ }
  if (!host || host === "e-kancelaria.app" || host === "www.e-kancelaria.app") return { kanal: "bezposrednio" };
  return { kanal: WYSZUKIWARKI.test(host) ? "organic" : "odsylacz", zrodlo: czysty(host.replace(/^www\./, "")) };
}

export const KLUCZ_ZRODLA = "ek_zrodlo";

type PamiecZrodla = Pick<Storage, "getItem" | "setItem">;

let zrodloWejscia: ZrodloRuchu | null = null;

// Strona wejścia (pełne załadowanie): źródło zostaje w pamięci karty do czasu zgody analitycznej (SALES-06).
export function zapamietajWejscie(adres: string, odsylacz: string): void {
  zrodloWejscia = zrodloRuchu(adres, odsylacz);
}

// Źródło strony wejścia tylko z pamięci karty (bez zapisu w przeglądarce) — dla anonimowego licznika lejka bez zgody.
export function zrodloWejsciaZPamieci(): ZrodloRuchu | null {
  return zrodloWejscia;
}

// Po zgodzie: zapis źródła sesji. Przejście wewnętrzne ani powrót z płatności nie nadpisują zapisu; nowa reklama lub kampania tak.
export function utrwalZrodlo(pamiec: PamiecZrodla | null): void {
  if (!pamiec || !zrodloWejscia) return;
  try {
    const nowe = zrodloWejscia.kanal === "ads" || zrodloWejscia.kanal === "kampania";
    if (pamiec.getItem(KLUCZ_ZRODLA) && !nowe) return;
    pamiec.setItem(KLUCZ_ZRODLA, JSON.stringify(zrodloWejscia));
  } catch { /* pamięć sesji niedostępna */ }
}

export function zrodloZapisane(pamiec: PamiecZrodla | null): ZrodloRuchu | null {
  try {
    const zapis = pamiec?.getItem(KLUCZ_ZRODLA);
    return zapis ? (JSON.parse(zapis) as ZrodloRuchu) : null;
  } catch {
    return null;
  }
}
