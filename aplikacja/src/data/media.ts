// Animacje i filmy marki osadzane na stronach. Podmiana materiałów: zmiana plików w public/media i wpisów poniżej.
// Zasady treści: bez cennika w lektorze i napisach (wyjątek: graficzne „od 149 zł”), bez odniesień do płatności.

export type Animacja = { plik: string; opis: string; podpis: string };
export type Film = { plik: string; opis: string; podpis: string; sekundy: number };

const A = "/media/animacje";
const F = "/media/filmy";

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
} satisfies Record<string, Animacja>;

export const filmy = {
  film15: { plik: `${F}/film-15s`, opis: "Film 15 sekund: jak działa e-kancelaria.app", podpis: "e-kancelaria.app w 15 sekund", sekundy: 15 },
  film30: { plik: `${F}/film-30s`, opis: "Film 30 sekund: od pisma z sądu do gotowej analizy i pisma w PDF", podpis: "Jak to działa – film 30 sekund", sekundy: 30 },
} satisfies Record<string, Film>;

// Animacja dla stron tematu w miastach (klucz: slug tematu).
export const animacjaTematu: Record<string, Animacja> = {
  rozwod: animacje.rozwod,
  alimenty: animacje.alimenty,
  "nakaz-zaplaty": animacje.nakazZaplaty,
  windykacja: animacje.nakazZaplaty,
  spadki: animacje.spadki,
  "prawo-pracy": animacje.prawoPracy,
  "pisma-procesowe": animacje.pismoZSadu,
};
