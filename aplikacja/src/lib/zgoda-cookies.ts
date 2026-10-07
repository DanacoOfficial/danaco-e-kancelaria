// Wspólne stałe zgody na cookies: baner, pasek CTA, powitanie i bramka analityki czytają ten sam klucz.

export const CIASTKO_ZGODY = "cookie_consent";
export const ZDARZENIE_ZGODY = "cookie-consent:change";
/** Stopka prosi o ponowne wyświetlenie paska zgody (wycofanie albo zmiana wyboru). */
export const ZDARZENIE_USTAWIEN_ZGODY = "cookie-consent:ustawienia";

/** Skrypt do <head>: znacznik na <html> przed pierwszym malowaniem, gdy zgoda jest zapisana. */
export const SKRYPT_ZNACZNIKA_ZGODY = `try{if(document.cookie.split("; ").some(function(c){return c.indexOf("${CIASTKO_ZGODY}=")===0}))document.documentElement.setAttribute("data-zgoda","1")}catch(e){}`;

export function czyJestZgoda(ciastka: string = typeof document === "undefined" ? "" : document.cookie): boolean {
  return ciastka.split("; ").some((c) => c.startsWith(`${CIASTKO_ZGODY}=`));
}

/** Zgoda na cookies analityczne: wybór „wszystkie” albo „analityczne” w pasku zgody. */
export function czyZgodaAnalityczna(ciastka: string = typeof document === "undefined" ? "" : document.cookie): boolean {
  return /(?:^|;\s*)cookie_consent=(all|analytics)(?:;|$)/.test(ciastka);
}

/**
 * Zmiana albo wycofanie zgody (art. 7 ust. 3 RODO): usuwa ciasteczko wyboru, informuje analitykę
 * o braku zgody (value: "none") i prosi pasek zgody o ponowne wyświetlenie. Wywoływane ze stopki.
 */
export function otworzUstawieniaCookies(): void {
  try {
    document.cookie = `${CIASTKO_ZGODY}=; path=/; max-age=0; SameSite=Lax`;
    document.documentElement.removeAttribute("data-zgoda");
    window.dispatchEvent(new CustomEvent(ZDARZENIE_ZGODY, { detail: { value: "none" } }));
    window.dispatchEvent(new CustomEvent(ZDARZENIE_USTAWIEN_ZGODY));
  } catch { /* przeglądarka bez dostępu do ciasteczek: nic do wycofania */ }
}
