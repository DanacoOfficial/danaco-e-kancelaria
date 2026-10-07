// Wspólne stałe zgody na cookies: baner, pasek CTA, powitanie i bramka analityki czytają ten sam klucz.

export const CIASTKO_ZGODY = "cookie_consent";
export const ZDARZENIE_ZGODY = "cookie-consent:change";
export const ZDARZENIE_PONOWNEGO_OTWARCIA = "cookie-consent:reopen";

/** Skrypt do <head>: znacznik na <html> przed pierwszym malowaniem, gdy zgoda jest zapisana. */
export const SKRYPT_ZNACZNIKA_ZGODY = `try{if(document.cookie.split("; ").some(function(c){return c.indexOf("${CIASTKO_ZGODY}=")===0}))document.documentElement.setAttribute("data-zgoda","1")}catch(e){}`;

export function czyJestZgoda(ciastka: string = typeof document === "undefined" ? "" : document.cookie): boolean {
  return ciastka.split("; ").some((c) => c.startsWith(`${CIASTKO_ZGODY}=`));
}

/**
 * Zmiana albo wycofanie zgody (art. 7 ust. 3 RODO): usuwa ciasteczko wyboru, informuje analitykę
 * o braku zgody (value: "none") i otwiera pasek zgody ponownie. Wywoływane z linku w stopce.
 */
export function otworzUstawieniaCookies(): void {
  try {
    document.cookie = `${CIASTKO_ZGODY}=; path=/; max-age=0; SameSite=Lax`;
    document.documentElement.removeAttribute("data-zgoda");
    window.dispatchEvent(new CustomEvent(ZDARZENIE_ZGODY, { detail: { value: "none" } }));
    window.dispatchEvent(new CustomEvent(ZDARZENIE_PONOWNEGO_OTWARCIA));
  } catch { /* przeglądarka bez dostępu do ciasteczek: nic do wycofania */ }
}
