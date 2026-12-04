// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Animacje i filmy marki osadzane na stronach. Podmiana materiałów: zmiana plików w public/media i wpisów poniżej.
// Zasady treści: bez cennika w lektorze i napisach (wyjątek: graficzne „od 149 zł”), bez odniesień do płatności.
// Filmy poradników (katalog „Poradnik prawny”) mają cenę na planszy końcowej – decyzja właściciela z 08.10.2026, § 8 pkt 2.

export type Animacja = { plik: string; opis: string; podpis: string };
export type Film = { plik: string; opis: string; podpis: string; sekundy: number };

// Ścieżki bez wiodącego „/”: w ładunku RSC nie wyglądają jak adresy (Googlebot pobierał je jako strony i dostawał 404).
const A = "media/animacje";
const F = "media/filmy";
const P = "media/poradniki";

/** Adres pliku medium: `plik` (bez rozszerzenia i wiodącego „/”) + rozszerzenie. */
export const adresMedium = (plik: string, rozszerzenie: string): string => `/${plik}.${rozszerzenie}`;

export const animacje = {
  pismoZSadu: { plik: `${A}/a02-pismo-z-sadu`, opis: "Animacja: pismo z sądu i odpowiedź przygotowana online", podpis: "Masz pismo z sądu? Przygotujemy odpowiedź." },
  coDostajesz: { plik: `${A}/a07-co-dostajesz`, opis: "Animacja: elementy analizy prawnej sprawy", podpis: "Konkretna analiza, nie ogólniki." },
  bezWychodzenia: { plik: `${A}/a08-bez-wychodzenia`, opis: "Animacja: pomoc prawna online z domu", podpis: "Pomoc prawna bez wychodzenia z domu." },
  przepisy: { plik: `${A}/a09-przepisy`, opis: "Animacja: analiza oparta na przepisach i orzecznictwie", podpis: "Analiza oparta na przepisach i orzecznictwie." },
  rozwod: { plik: `${A}/a11-rozwod`, opis: "Animacja: sprawa rozwodowa", podpis: "Rozwód: analiza sprawy i pismo w PDF." },
  alimenty: { plik: `${A}/a12-alimenty`, opis: "Animacja: sprawa o alimenty", podpis: "Alimenty: analiza sprawy i pismo w PDF." },
  nakazZaplaty: { plik: `${A}/a13-nakaz-zaplaty`, opis: "Animacja: nakaz zapłaty i sprzeciw", podpis: "Nakaz zapłaty: analiza i projekt sprzeciwu." },
  spadki: { plik: `${A}/a15-spadki`, opis: "Animacja: sprawa spadkowa", podpis: "Spadek: analiza sprawy i pismo w PDF." },
  prawoPracy: { plik: `${A}/a16-prawo-pracy`, opis: "Animacja: wypowiedzenie umowy o pracę", podpis: "Prawo pracy: analiza i pismo w PDF." },
  mandatyParking: { plik: `${A}/a17-mandaty-parking`, opis: "Animacja: mandat i wezwanie za parking", podpis: "Mandat albo wezwanie za parking: analiza i odpowiedź." },
  bezpieczenstwo: { plik: `${A}/a18-bezpieczenstwo`, opis: "Animacja: szyfrowane połączenie i serwery w UE", podpis: "Połączenie szyfrowane. Serwery w UE." },
  // seria 4 (renderowane 3D, bez dźwięku)
  opisSprawy: { plik: `${A}/s4-a01-opis-sprawy`, opis: "Animacja: laptop z formularzem opisu sprawy na biurku", podpis: "Opisz sprawę własnymi słowami – tak, jak opowiedziałbyś ją bliskiej osobie." },
  raport: { plik: `${A}/s4-a06-raport-z-analiza`, opis: "Animacja: raport z analizą prawną sprawy na biurku", podpis: "Raport z analizą sprawy: stan faktyczny, ocena prawna, ryzyka." },
  gotowePismo: { plik: `${A}/s4-a07-gotowe-pismo`, opis: "Animacja: gotowe pismo procesowe na biurku", podpis: "Gotowe pismo procesowe, przygotowane do złożenia w sądzie." },
  strategia: { plik: `${A}/s4-a08-strategia`, opis: "Animacja: figury szachowe i plan działania", podpis: "Strategia działania: wariant główny, wariant rezerwowy i Twoje decyzje." },
  listaDowodow: { plik: `${A}/s4-a09-lista-dowodow`, opis: "Animacja: dokumenty oznaczone jako dowody na stole", podpis: "Lista dowodów: co zebrać i na jaką okoliczność." },
  waga: { plik: `${A}/s4-a13-waga`, opis: "Animacja: mosiężna waga sprawiedliwości", podpis: "Twoje argumenty mają wagę. Analiza oparta na przepisach i orzecznictwie." },
  wezwanie: { plik: `${A}/s4-a15-wezwanie-do-zaplaty`, opis: "Animacja: koperta z wezwaniem do zapłaty wrzucona przez drzwi", podpis: "Wezwanie do zapłaty? Sprawdź swoją sytuację, zanim zapłacisz." },
  komornik: { plik: `${A}/s4-a16-komornik-egzekucja`, opis: "Animacja: pismo od komornika i teczka na stole", podpis: "Pismo od komornika? Poznaj swoje prawa w postępowaniu egzekucyjnym." },
  umowa: { plik: `${A}/s4-a17-umowa-o-prace`, opis: "Animacja: podpis piórem pod umową", podpis: "Umowa przed podpisem – wiesz, co podpisujesz." },
  codzienne: { plik: `${A}/s4-a20-najem-reklamacja`, opis: "Animacja: pismo w sprawie reklamacji na paczce w przedpokoju", podpis: "Najem, reklamacja, sprawy codzienne – pomoc prawna bez wychodzenia z domu." },
} satisfies Record<string, Animacja>;

export const filmy = {
  film15: { plik: `${F}/film-15s`, opis: "Film 15 sekund: jak działa e-kancelaria.app", podpis: "e-kancelaria.app w 15 sekund", sekundy: 15 },
  film30: { plik: `${F}/film-30s`, opis: "Film 30 sekund: od pisma z sądu do gotowej analizy i pisma w PDF", podpis: "Jak to działa – film 30 sekund", sekundy: 30 },
} satisfies Record<string, Film>;

// Filmy katalogu „Poradnik prawny” (lektor, napisy w obrazie) osadzane w odpowiadających im poradnikach (klucz: slug poradnika).
const poradnik = (plik: string, temat: string, sekundy: number): Film => ({
  plik: `${P}/${plik}`,
  opis: `Film z serii „Poradnik prawny”: ${temat}`,
  podpis: `Poradnik prawny w formie filmu: ${temat}`,
  sekundy,
});

export const filmyPoradnikow: Record<string, Film> = {
  "sprzeciw-od-nakazu-zaplaty": poradnik("f01-sprzeciw-od-nakazu-zaplaty", "sprzeciw od nakazu zapłaty", 122),
  "e-sad-elektroniczny-nakaz-zaplaty": poradnik("f02-e-sad-elektroniczny-nakaz-zaplaty", "e-Sąd i elektroniczny nakaz zapłaty", 97),
  "windykacja-jak-sie-bronic": poradnik("f03-windykacja-jak-sie-bronic", "windykacja – jak się bronić", 108),
  "egzekucja-komornicza-w-pigulce": poradnik("f04-egzekucja-komornicza-w-pigulce", "egzekucja komornicza w pigułce", 102),
  "wezwanie-do-zaplaty-parking-market": poradnik("f05-wezwanie-do-zaplaty-parking-market", "wezwanie za parking pod sklepem", 90),
  "reklamacja-konsumenta": poradnik("f06-reklamacja-konsumenta", "reklamacja towaru", 94),
  "analiza-umowy-online": poradnik("f07-analiza-umowy-online", "umowa przed podpisem", 86),
  "rozwod-krok-po-kroku": poradnik("f08-rozwod-krok-po-kroku", "rozwód krok po kroku", 110),
  "alimenty-jak-uzyskac": poradnik("f09-alimenty-jak-uzyskac", "alimenty – jak je uzyskać", 107),
  "sprawa-spadkowa-polsko-niemiecka-2026": poradnik("f10-sprawa-spadkowa-polsko-niemiecka-2026", "spadek w Polsce i w Niemczech", 102),
  "wypowiedzenie-umowy-o-prace": poradnik("f11-wypowiedzenie-umowy-o-prace", "wypowiedzenie umowy o pracę", 102),
  "odszkodowanie-za-wypadek": poradnik("f12-odszkodowanie-za-wypadek", "odszkodowanie po wypadku", 91),
  "mandat-za-przekroczenie-predkosci": poradnik("f13-mandat-za-przekroczenie-predkosci", "mandat za przekroczenie prędkości", 101),
  "kontrola-drogowa-prawa-kierowcy": poradnik("f14-kontrola-drogowa-prawa-kierowcy", "kontrola drogowa – prawa kierowcy", 83),
  "upadlosc-konsumencka": poradnik("f15-upadlosc-konsumencka", "upadłość konsumencka", 95),
};

// Animacja dla stron tematu w miastach (klucz: slug tematu).
export const animacjaTematu: Record<string, Animacja> = {
  rozwod: animacje.rozwod,
  alimenty: animacje.alimenty,
  "nakaz-zaplaty": animacje.nakazZaplaty,
  windykacja: animacje.komornik,
  spadki: animacje.spadki,
  "prawo-pracy": animacje.prawoPracy,
  "pisma-procesowe": animacje.pismoZSadu,
};
