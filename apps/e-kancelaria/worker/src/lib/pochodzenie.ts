/** Serwis główny i subdomena strefy klienta (logowanie, rejestracja, potwierdzenie adresu, panel konta). */
export const ADRES_SERWISU = "https://e-kancelaria.app";
export const ADRES_STREFY_KLIENTA = "https://login.e-kancelaria.app";

/** Pochodzenia przeglądarki, którym API odpowiada z CORS. */
export const DOZWOLONE_POCHODZENIA: readonly string[] = [
  ADRES_SERWISU,
  "https://www.e-kancelaria.app",
  ADRES_STREFY_KLIENTA,
];

/** Żądanie ze strony w przeglądarce klienta (Origin), nie z serwera witryny ani Workera. */
export function zPrzegladarkiKlienta(request: Request | undefined): boolean {
  const origin = request?.headers.get("Origin");
  return !!origin && DOZWOLONE_POCHODZENIA.includes(origin);
}

const TRASY_STREFY_KLIENTA = ["panel", "zaloguj", "rejestracja", "potwierdz-email"];

/** Pełny adres powrotu po zalogowaniu: trasy strefy klienta na subdomenie, pozostałe w serwisie; bez ścieżki panel. */
export function adresPowrotu(sciezka: string | null): string {
  if (!sciezka) return `${ADRES_STREFY_KLIENTA}/panel`;
  const segment = sciezka.split(/[/?#]/)[1] ?? "";
  return `${TRASY_STREFY_KLIENTA.includes(segment) ? ADRES_STREFY_KLIENTA : ADRES_SERWISU}${sciezka}`;
}
