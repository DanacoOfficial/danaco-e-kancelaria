// Pomiar biegów 07–09.10.2026: do ok. 25 min; górnej granicy dane nie potwierdzają.

export const POCZATEK_LICZENIA = "od zaksięgowania płatności";

export const CZAS_ANALIZY = {
  zwykle: "do 30 minut",
  minuty: 30,
  opoznienie:
    "Przy kolejce zleceń albo ponowieniu biegu analiza trwa dłużej — system ponawia ją sam, a gdy się nie powiedzie, dostajesz wiadomość z wyborem ponownej analizy albo pełnego zwrotu.",
} as const;

export const CZAS_KONSULTACJI = {
  odpowiedz: "w ciągu 24 godzin od kompletu materiałów",
} as const;

export const OPIS_CZASU_ANALIZY = `Zwykle ${CZAS_ANALIZY.zwykle} ${POCZATEK_LICZENIA}.`;

export const KROTKO_CZAS_ANALIZY = `zwykle ${CZAS_ANALIZY.zwykle}`;
