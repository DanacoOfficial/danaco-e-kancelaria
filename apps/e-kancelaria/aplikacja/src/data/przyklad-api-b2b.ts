// Przykład POST /v1/analizy ze strony /dla-firm; test Workera (konto-klientow.test.ts) wysyła to żądanie i porównuje odpowiedź.

export const ADRES_API = "https://api.e-kancelaria.app";

export const ZADANIE_ANALIZY = {
  kategoria: "windykacja",
  zakres: "analiza",
  opis: "Wierzyciel wezwał spółkę do zapłaty faktury z 2021 r.; oceń zasadność roszczenia i przedawnienie.",
} as const;

export const ODPOWIEDZ_ANALIZY = {
  caseId: "3f6c2a1e-8b4d-4f0a-9c2e-5d7b1a0e4c91",
  accessToken: "…",
  status: "paid",
  zakres: "analiza",
  kredyty: 22500,
} as const;

export const PRZYKLAD_API = [
  `POST ${ADRES_API}/v1/analizy`,
  "Authorization: Bearer ek_live_…",
  "Content-Type: application/json",
  "",
  JSON.stringify(ZADANIE_ANALIZY, null, 2),
  "",
  "→ 200 OK",
  JSON.stringify(ODPOWIEDZ_ANALIZY, null, 2),
].join("\n");
