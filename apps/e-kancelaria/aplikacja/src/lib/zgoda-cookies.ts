// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Wspólne stałe zgody na cookies: baner, pasek CTA, powitanie i blokada analityki czytają ten sam klucz.

export const CIASTKO_ZGODY = "cookie_consent";
export const ZDARZENIE_ZGODY = "cookie-consent:change";
export const ZDARZENIE_USTAWIEN_ZGODY = "cookie-consent:ustawienia";

export const SKRYPT_ZNACZNIKA_ZGODY = `try{if(document.cookie.split("; ").some(function(c){return c.indexOf("${CIASTKO_ZGODY}=")===0}))document.documentElement.setAttribute("data-zgoda","1")}catch(e){}`;

export type WyborZgody = "niezbedne" | "wybrane" | "wszystkie";

// „Tylko niezbędne” i zamknięcie paska zapisują „essential” bez względu na stan przełącznika.
export function wartoscWyboruZgody(wybor: WyborZgody, analityczne: boolean): "all" | "analytics" | "essential" {
  if (wybor === "wszystkie") return "all";
  if (wybor === "wybrane" && analityczne) return "analytics";
  return "essential";
}

export function czyJestZgoda(ciastka: string = typeof document === "undefined" ? "" : document.cookie): boolean {
  return ciastka.split("; ").some((c) => c.startsWith(`${CIASTKO_ZGODY}=`));
}

export function czyZgodaAnalityczna(ciastka: string = typeof document === "undefined" ? "" : document.cookie): boolean {
  return /(?:^|;\s*)cookie_consent=(all|analytics)(?:;|$)/.test(ciastka);
}

// Zgoda wspólna z login.e-kancelaria.app (bez Domain baner wracał przy logowaniu).
export function atrybutDomenyZgody(host: string = typeof location === "undefined" ? "" : location.hostname): string {
  return host === "e-kancelaria.app" || host.endsWith(".e-kancelaria.app") ? "; domain=.e-kancelaria.app" : "";
}

export function zapisZgody(wartosc: string, host?: string): string {
  return `${CIASTKO_ZGODY}=${wartosc}; path=/; max-age=31536000; SameSite=Lax${atrybutDomenyZgody(host)}`;
}

// Wycofanie zgody (art. 7 ust. 3 RODO) ze stopki: usuwa wybór, zawiadamia analitykę i otwiera pasek.
export function otworzUstawieniaCookies(): void {
  try {
    document.cookie = `${CIASTKO_ZGODY}=; path=/; max-age=0; SameSite=Lax`;
    document.cookie = `${CIASTKO_ZGODY}=; path=/; max-age=0; SameSite=Lax${atrybutDomenyZgody()}`;
    document.documentElement.removeAttribute("data-zgoda");
    window.dispatchEvent(new CustomEvent(ZDARZENIE_ZGODY, { detail: { value: "none" } }));
    window.dispatchEvent(new CustomEvent(ZDARZENIE_USTAWIEN_ZGODY));
  } catch { /* przeglądarka bez dostępu do ciasteczek: nic do wycofania */ }
}
