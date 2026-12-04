// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Decyzja właściciela z 09.10.2026: hasło usługi „Wynik do 15 minut” na wszystkich powierzchniach sprzedaży.

export const POCZATEK_LICZENIA = "od zaksięgowania płatności";

const MINUTY_ANALIZY = 15;

export const CZAS_ANALIZY = {
  limit: `do ${MINUTY_ANALIZY} minut`,
  minuty: MINUTY_ANALIZY,
  opoznienie:
    "Przy kolejce zleceń albo ponowieniu biegu analiza trwa dłużej — system ponawia ją sam, a gdy się nie powiedzie, dostajesz wiadomość z wyborem ponownej analizy albo pełnego zwrotu.",
} as const;

export const CZAS_KONSULTACJI = {
  odpowiedz: "w ciągu 24 godzin od kompletu materiałów",
} as const;

/**
 * Konsultacja ekspercka: okres na dodatkowe pytania zgodny z Workerem (zamowienia.ts, DOSTEP_EKSPERTA_MS = 7 dni).
 * Nie obiecujemy godziny potwierdzenia dostępności, bo nie ma jej w katalogu pakietów ani w Workerze.
 */
export const KONSULTACJA = {
  okresPytanDni: 7,
  potwierdzenie: "Ustalony termin rozmowy potwierdzimy e-mailem.",
} as const;

export const OKRES_PYTAN_KONSULTACJI = `${KONSULTACJA.okresPytanDni} dni`;

/** Formy konsultacji przyjmowane przez Workera (zamowienia.ts, FORMY). */
export const FORMY_KONSULTACJI = [
  { id: "pisemna", nazwa: "Pisemna" },
  { id: "telefon", nazwa: "Telefoniczna" },
  { id: "wideo", nazwa: "Wideorozmowa" },
] as const;

export const HASLO_CZASU_ANALIZY = `Wynik ${CZAS_ANALIZY.limit}`;

export const OPIS_CZASU_ANALIZY = `${HASLO_CZASU_ANALIZY} ${POCZATEK_LICZENIA}.`;

export const KROTKO_CZAS_ANALIZY = CZAS_ANALIZY.limit;

// Zapisy w poradnikach i na stronach miast („w ~15 minut”, „w 15 min”): treść bez zmian, liczba minut z tej definicji.
export const MINUT_ANALIZY = `${CZAS_ANALIZY.minuty} minut`;
export const MIN_ANALIZY = `${CZAS_ANALIZY.minuty} min`;
