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

export const HASLO_CZASU_ANALIZY = `Wynik ${CZAS_ANALIZY.limit}`;

export const OPIS_CZASU_ANALIZY = `${HASLO_CZASU_ANALIZY} ${POCZATEK_LICZENIA}.`;

export const KROTKO_CZAS_ANALIZY = CZAS_ANALIZY.limit;

// Zapisy w poradnikach i na stronach miast („w ~15 minut”, „w 15 min”): treść bez zmian, liczba minut z tej definicji.
export const MINUT_ANALIZY = `${CZAS_ANALIZY.minuty} minut`;
export const MIN_ANALIZY = `${CZAS_ANALIZY.minuty} min`;
