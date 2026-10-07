// Wspólne stałe zgody na cookies: baner, pasek CTA, powitanie i bramka analityki czytają ten sam klucz.

export const CIASTKO_ZGODY = "cookie_consent";
export const ZDARZENIE_ZGODY = "cookie-consent:change";

/** Skrypt do <head>: znacznik na <html> przed pierwszym malowaniem, gdy zgoda jest zapisana. */
export const SKRYPT_ZNACZNIKA_ZGODY = `try{if(document.cookie.split("; ").some(function(c){return c.indexOf("${CIASTKO_ZGODY}=")===0}))document.documentElement.setAttribute("data-zgoda","1")}catch(e){}`;

export function czyJestZgoda(ciastka: string = typeof document === "undefined" ? "" : document.cookie): boolean {
  return ciastka.split("; ").some((c) => c.startsWith(`${CIASTKO_ZGODY}=`));
}
