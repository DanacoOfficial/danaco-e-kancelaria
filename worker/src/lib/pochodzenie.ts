/** Pochodzenia przeglądarki, którym API odpowiada z CORS. */
export const DOZWOLONE_POCHODZENIA: readonly string[] = [
  "https://e-kancelaria.app",
  "https://www.e-kancelaria.app",
];

/** Żądanie ze strony w przeglądarce klienta (Origin), nie z serwera witryny ani Workera. */
export function zPrzegladarkiKlienta(request: Request | undefined): boolean {
  const origin = request?.headers.get("Origin");
  return !!origin && DOZWOLONE_POCHODZENIA.includes(origin);
}
