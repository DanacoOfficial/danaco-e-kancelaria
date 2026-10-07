/** Pochodzenia przeglądarki, którym API odpowiada z CORS (strona e-kancelaria.app). */
export const DOZWOLONE_POCHODZENIA: readonly string[] = [
  "https://e-kancelaria.app",
  "https://www.e-kancelaria.app",
];

/** Żądanie wysłane przez stronę w przeglądarce klienta (Origin), a nie przez serwer witryny albo Workera. */
export function zPrzegladarkiKlienta(request: Request | undefined): boolean {
  const origin = request?.headers.get("Origin");
  return !!origin && DOZWOLONE_POCHODZENIA.includes(origin);
}
