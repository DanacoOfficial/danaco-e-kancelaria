// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Produkty z osobną ścieżką zakupu (poza kreatorem); zgodność ze stroną pilnuje `produkty-zgodnosc.test.ts`.
// Cena „null”: zakup włącza wiersz `produkty_ceny` (netto). Strona podaje netto, kasa pobiera brutto (+ VAT 23%).

export type Waluta = "pln" | "eur";
export type RodzajProduktu = "abonament" | "jednorazowy";
export type PlanAnalizy = "pro" | "basic";

export type GrupaProduktu = "b2b" | "rodzinny" | "lexarena" | "vip" | "konto" | "kredyty";

export interface Produkt {
  id: string;
  grupa: GrupaProduktu;
  nazwa: string;
  rodzaj: RodzajProduktu;
  /** Kwota do zapłaty w groszach (centach), brutto; null = strona nie podaje ceny. */
  cenaGr: number | null;
  /** Waluta rozliczeń; pakiety B2B, plany konta i kredyty w EUR. */
  waluta: Waluta;
  /** LexArena: early-access (−40%) z listy oczekujących, brutto. */
  cenaWczesnaGr?: number;
  cenaWczesnaNettoGr?: number;
  /** Zakres ze strony — słowo w słowo, bo trafia do potwierdzenia zamówienia. */
  zakres: readonly string[];
  abonament?: {
    /** Analiz na okres rozliczeniowy; null = bez limitu. */
    limitMiesieczny: number | null;
    /** Pakiet analizy zakładanej w ramach abonamentu. */
    planAnalizy: PlanAnalizy;
    /** Dostęp do API w ramach abonamentu (pakiety B2B dają API przez konto, nie przez abonament). */
    api: boolean;
  };
  lexarena?: { sesji: number; rund: number; dniDostepu: number };
  /** Zamówienie wymaga opisu sprawy i kategorii (analiza VIP). */
  wymagaSprawy?: boolean;
  /** Czynności po stronie obsługi, których platforma nie wykonuje sama. */
  obsluga?: { terminH?: number; zadania: readonly string[] };
  /** Cena netto ze strony (za okres płatności przy abonamencie); cenaGr jest ceną brutto z VAT. */
  cenaNettoGr?: number;
  /** Okres płatności abonamentu w miesiącach: 1 (domyślnie) albo 12 (płatność roczna z góry). */
  okresMiesiecy?: 1 | 12;
  /** Plan konta klienta: przestrzeń na pliki i tygodniowy limit zapytań do wyszukiwarki z asystentem bazy LEX. */
  konto?: { przestrzenB: number; zapytanAiTydzien: number };
  /** Kredyty wyszukiwarki AI: saldo, na które trafia zakup, i jego wielkość. */
  kredyty?: { saldo: "kredyty" | "zapytania"; ilosc: number };
  /** Zakup tylko z zalogowanego konta (plan konta, kredyty): adres z sesji, nie z formularza. */
  wymagaKonta?: boolean;
}

/** Stawka VAT doliczana do cen netto. */
export const STAWKA_VAT_PROC = 23;

/** Cena eksportu danych konta w groszach netto (Regulamin § 8d ust. 11). */
export const CENA_EKSPORTU_NETTO_GR = 49_900;

export function bruttoZNetto(nettoGr: number): number {
  return Math.round(nettoGr * (100 + STAWKA_VAT_PROC) / 100);
}

/** Netto kwoty brutto naliczonej przez bruttoZNetto; null, gdy kwota nie powstała z pełnych groszy netto. */
export function nettoZBrutto(bruttoGr: number): number | null {
  const przyblizenie = Math.round(bruttoGr * 100 / (100 + STAWKA_VAT_PROC));
  for (const n of [przyblizenie, przyblizenie - 1, przyblizenie + 1]) {
    if (n > 0 && bruttoZNetto(n) === bruttoGr) return n;
  }
  return null;
}

/** Produkt z ceną netto ze strony: kwota do zapłaty i cena early-access powiększone o VAT. */
function zVat(p: Omit<Produkt, "cenaGr" | "cenaNettoGr" | "cenaWczesnaGr"> & { nettoGr: number; wczesnaNettoGr?: number }): Produkt {
  const { nettoGr, wczesnaNettoGr, ...reszta } = p;
  return {
    ...reszta, cenaGr: bruttoZNetto(nettoGr), cenaNettoGr: nettoGr,
    ...(wczesnaNettoGr ? { cenaWczesnaGr: bruttoZNetto(wczesnaNettoGr), cenaWczesnaNettoGr: wczesnaNettoGr } : {}),
  };
}

const MB = 1024 * 1024;

/** Przestrzeń konta bez planu płatnego (konto bezpłatne). */
export const PRZESTRZEN_BEZPLATNA_B = 20 * MB;

/** Plan konta: netto miesięcznie w centach euro (z PLN po kursie NBP 196/A/NBP/2026, w górę do pełnych euro). */
function planKonta(
  id: string, nazwa: string, nettoMiesiecznieGr: number, okresMiesiecy: 1 | 12, przestrzenMb: number, zapytan: number, zakres: string[],
): Produkt {
  const nettoGr = nettoMiesiecznieGr * okresMiesiecy;
  return {
    id, grupa: "konto", nazwa, rodzaj: "abonament", cenaGr: bruttoZNetto(nettoGr), cenaNettoGr: nettoGr, okresMiesiecy,
    waluta: "eur", zakres, konto: { przestrzenB: przestrzenMb * MB, zapytanAiTydzien: zapytan }, wymagaKonta: true,
  };
}

/** Pakiet kredytów: cena netto w centach euro, do zapłaty brutto z VAT jak przy planach konta. */
function pakietKredytow(
  id: string, nazwa: string, nettoGr: number, kredyty: Produkt["kredyty"], zakres: string[], grupa: GrupaProduktu = "kredyty",
): Produkt {
  return {
    id, grupa, nazwa, rodzaj: "jednorazowy", cenaGr: bruttoZNetto(nettoGr), cenaNettoGr: nettoGr, waluta: "eur",
    zakres, kredyty, wymagaKonta: true,
  };
}

// Pakiety B2B: kredyty konta rozliczane przelicznikiem (lib/przelicznik.ts), ceny z marketing/cennik-b2b-kredytowy-20261008.
const ZAKRES_B2B = ["Analizy i pisma procesowe w panelu i przez REST API", "Wyszukiwarka z asystentem bazy LEX", "Wsparcie e-mail"];

export const PRODUKTY: Readonly<Record<string, Produkt>> = {
  "b2b-starter": pakietKredytow("b2b-starter", "Starter", 30_000, { saldo: "kredyty", ilosc: 5_000 },
    ["5 000 kredytów analitycznych", ...ZAKRES_B2B], "b2b"),
  "b2b-professional": pakietKredytow("b2b-professional", "Professional", 137_500, { saldo: "kredyty", ilosc: 25_000 },
    ["25 000 kredytów analitycznych", ...ZAKRES_B2B, "Niższa cena kredytu niż w pakiecie Starter"], "b2b"),
  "b2b-enterprise": pakietKredytow("b2b-enterprise", "Enterprise", 450_000, { saldo: "kredyty", ilosc: 100_000 },
    ["100 000 kredytów analitycznych", ...ZAKRES_B2B, "Najniższa cena kredytu"], "b2b"),
  "pakiet-rodzinny": {
    id: "pakiet-rodzinny", grupa: "rodzinny", nazwa: "Pakiet rodzinny", rodzaj: "abonament",
    cenaGr: null, waluta: "pln",
    zakres: ["Nieograniczona liczba spraw w miesiącu"],
    abonament: { limitMiesieczny: null, planAnalizy: "basic", api: false },
  },
  "lexarena-solo": zVat({
    id: "lexarena-solo", grupa: "lexarena", nazwa: "LexArena Solo", rodzaj: "jednorazowy",
    nettoGr: 79_900, wczesnaNettoGr: 47_900, waluta: "pln",
    zakres: [
      "1 sesja symulacji (30-45 min)", "Do 20 rund pytań sędziego i przeciwnika", "Raport PDF ze scoringiem szans",
      "Skrypt odpowiedzi na 10 pytań", "Nagranie sesji (tekst) — do ponownego przeglądu",
      "Dostęp 90 dni",
    ],
    lexarena: { sesji: 1, rund: 20, dniDostepu: 90 },
  }),
  "lexarena-live": zVat({
    id: "lexarena-live", grupa: "lexarena", nazwa: "LexArena Live", rodzaj: "jednorazowy",
    nettoGr: 149_900, wczesnaNettoGr: 89_900, waluta: "pln",
    zakres: [
      "1 sesja live głosowa (60 min)", "Do 30 rund pytań sędziego i przeciwnika", "Nagranie sesji (tekst) — do ponownego przeglądu",
      "Raport PDF (jak Solo) + ocena tonu wypowiedzi", "Debrief z prawnikiem-supervisorem (30 min, wideo)",
      "Poprawiony skrypt odpowiedzi po debriefie", "Dostęp 180 dni", "Gwarantowana dostępność w 48h od rezerwacji",
    ],
    lexarena: { sesji: 1, rund: 30, dniDostepu: 180 },
    obsluga: {
      terminH: 48,
      zadania: [
        "Sesja live głosowa (60 min) — umówić termin", "Debrief z prawnikiem-supervisorem (30 min, wideo) — dostępność w 48h od rezerwacji",
        "Poprawiony skrypt odpowiedzi po debriefie",
      ],
    },
  }),
  "lexarena-premium": zVat({
    id: "lexarena-premium", grupa: "lexarena", nazwa: "LexArena Premium", rodzaj: "jednorazowy",
    nettoGr: 249_900, wczesnaNettoGr: 149_900, waluta: "pln",
    zakres: [
      "3 sesje symulacji (mix Solo / Live)", "Rewizja Twojego pisma procesowego (pozew / odpowiedź / apelacja)",
      "Indywidualna konsultacja z doradcą (90 min)", "Raport końcowy PDF do 4 godzin od sesji",
      "Dedykowana analiza sędziego z Legal Atlas", "Dostęp 365 dni",
    ],
    lexarena: { sesji: 3, rund: 30, dniDostepu: 365 },
    obsluga: {
      zadania: [
        "Rewizja pisma procesowego klienta (pozew / odpowiedź / apelacja)", "Indywidualna konsultacja z doradcą (90 min)",
        "Dedykowana analiza sędziego z Legal Atlas", "Sesje live (mix Solo / Live) — umówić terminy",
      ],
    },
  }),
  "analiza-vip": zVat({
    id: "analiza-vip", grupa: "vip", nazwa: "Analiza VIP", rodzaj: "jednorazowy",
    nettoGr: 100_000, waluta: "pln",
    zakres: ["Analiza indywidualna VIP — od 1000 zł", "Czas realizacji do 72 godzin"],
    wymagaSprawy: true,
    obsluga: { terminH: 72, zadania: ["Analiza indywidualna VIP — zrealizować i dostarczyć klientowi w ciągu 72 godzin"] },
  }),
  "konto-podstawowe": planKonta("konto-podstawowe", "Konto Podstawowe", 400, 12, 50, 3, [
    "Przestrzeń na pliki 50 MB", "3 zapytania tygodniowo do wyszukiwarki z asystentem bazy LEX", "Repozytorium bazy LEX bez opłat",
  ]),
  "konto-premium": planKonta("konto-premium", "Konto Premium", 1_200, 1, 250, 10, [
    "Przestrzeń na pliki 250 MB", "10 zapytań tygodniowo do wyszukiwarki z asystentem bazy LEX", "Repozytorium bazy LEX bez opłat",
  ]),
  "konto-kancelaria": planKonta("konto-kancelaria", "Konto Kancelaria", 6_000, 1, 1024, 40, [
    "Przestrzeń na pliki 1 GB", "40 zapytań tygodniowo do wyszukiwarki z asystentem bazy LEX", "Repozytorium bazy LEX i wyszukiwarka z asystentem",
  ]),
  "kredyty-zapytanie": pakietKredytow("kredyty-zapytanie", "Zapytanie jednorazowe", 200, { saldo: "zapytania", ilosc: 1 }, [
    "1 zapytanie do wyszukiwarki z asystentem bazy LEX",
  ]),
  "kredyty-100": pakietKredytow("kredyty-100", "100 kredytów analitycznych", 600, { saldo: "kredyty", ilosc: 100 }, [
    "100 kredytów do wyszukiwarki z asystentem bazy LEX",
  ]),
  "kredyty-200": pakietKredytow("kredyty-200", "200 kredytów analitycznych", 1_200, { saldo: "kredyty", ilosc: 200 }, [
    "200 kredytów do wyszukiwarki z asystentem bazy LEX",
  ]),
};

/** Rodzina abonamentu: plany konta i abonamenty analiz mają osobne rezerwacje i osobne panele. */
export type RodzinaAbonamentu = "konto" | "analizy";

export function rodzinaAbonamentu(produktId: string): RodzinaAbonamentu {
  return produktId.startsWith("konto-") ? "konto" : "analizy";
}

/** Warunek SQL wybierający abonamenty jednej rodziny (kolumna produkt_id, z opcjonalnym aliasem tabeli). */
export function sqlRodziny(rodzina: RodzinaAbonamentu, alias = ""): string {
  const kolumna = `${alias ? `${alias}.` : ""}produkt_id`;
  return rodzina === "konto" ? `${kolumna} LIKE 'konto-%'` : `${kolumna} NOT LIKE 'konto-%'`;
}

/** Klucz rezerwacji adresu: plan konta nie blokuje abonamentu analiz i odwrotnie. */
export function kluczRezerwacji(email: string, rodzina: RodzinaAbonamentu): string {
  const adres = email.trim().toLowerCase();
  return rodzina === "konto" ? `konto:${adres}` : adres;
}

export const ID_PRODUKTOW: readonly string[] = Object.keys(PRODUKTY);

export function produkt(id: unknown): Produkt | null {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(PRODUKTY, id) ? PRODUKTY[id] : null;
}

export interface Cena {
  /** Kwota do zapłaty (po ewentualnym rabacie), w groszach/centach. */
  kwotaGr: number;
  bazaGr: number;
  waluta: Waluta;
  rabat: "early-access" | null;
}

interface BazaCen {
  prepare(sql: string): { bind(...a: unknown[]): { first<T>(): Promise<T | null> } };
}

/** Cena dla produktu i adresu albo null (produkt bez ceny); LexArena: adres z listy oczekujących płaci early-access. */
export async function cenaProduktu(db: BazaCen, p: Produkt, email?: string): Promise<Cena | null> {
  let bazaGr = p.cenaGr;
  let waluta = p.waluta;
  if (bazaGr === null) {
    const w = await db.prepare("SELECT cena_gr, waluta FROM produkty_ceny WHERE produkt_id = ?")
      .bind(p.id).first<{ cena_gr: number; waluta: string }>();
    if (!w || !Number.isInteger(w.cena_gr) || w.cena_gr <= 0) return null;
    bazaGr = bruttoZNetto(w.cena_gr);
    waluta = w.waluta === "eur" ? "eur" : "pln";
  }
  if (p.cenaWczesnaGr && email) {
    const lista = await db.prepare("SELECT 1 AS jest FROM lexarena_lista WHERE email = ? AND wykorzystano_at IS NULL AND (token_hash IS NULL OR potwierdzono_at IS NOT NULL)")
      .bind(email.trim().toLowerCase()).first<{ jest: number }>();
    if (lista) return { kwotaGr: p.cenaWczesnaGr, bazaGr, waluta, rabat: "early-access" };
  }
  return { kwotaGr: bazaGr, bazaGr, waluta, rabat: null };
}

/** Kwota ze strony w czytelnej postaci: „799 zł”, „1 499 zł”, „49 €”. */
export function opisKwoty(kwotaGr: number, waluta: Waluta): string {
  const liczba = kwotaGr / 100;
  const tekst = Number.isInteger(liczba)
    ? String(liczba).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")
    : liczba.toFixed(2).replace(".", ",");
  return `${tekst}\u00a0${waluta === "eur" ? "\u20ac" : "z\u0142"}`;
}

/** Netto kwoty zamówienia; null, gdy kwota nie jest bieżącą ceną (zamówienie sprzed doliczania VAT). */
export function nettoProduktu(p: Produkt, kwotaGr: number): number | null {
  if (p.cenaGr === null) return nettoZBrutto(kwotaGr);
  if (kwotaGr === p.cenaGr) return p.cenaNettoGr ?? null;
  if (kwotaGr === p.cenaWczesnaGr) return p.cenaWczesnaNettoGr ?? null;
  return null;
}

/** „Cena netto … + VAT 23% … = … brutto”; null, gdy brutto nie wynika z netto. */
export function opisRozbicia(nettoGr: number | null, bruttoGr: number, waluta: Waluta): string | null {
  if (nettoGr === null || bruttoZNetto(nettoGr) !== bruttoGr) return null;
  return `Cena netto ${opisKwoty(nettoGr, waluta)} + VAT ${STAWKA_VAT_PROC}% ${opisKwoty(bruttoGr - nettoGr, waluta)}`
    + ` = ${opisKwoty(bruttoGr, waluta)} brutto`;
}

export function rozbicieCenyDoKasy(p: Produkt, kwotaGr: number, waluta: Waluta): string | null {
  return opisRozbicia(nettoProduktu(p, kwotaGr), kwotaGr, waluta);
}

/** Zgodność kwoty i waluty opłaconej sesji Stripe z zamówieniem zapisanym przed płatnością. */
export function platnoscZgodna(
  zamowienie: { kwota_gr: number; waluta: string },
  sesja: { amount_total?: number | null; currency?: string | null },
): boolean {
  return sesja.amount_total === zamowienie.kwota_gr && String(sesja.currency ?? "").toLowerCase() === zamowienie.waluta;
}


export function dodajMiesiace(od: number, miesiecy: number): number {
  const d = new Date(od);
  const dzien = d.getUTCDate();
  const wynik = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + miesiecy, 1,
    d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()));
  const koniec = new Date(Date.UTC(wynik.getUTCFullYear(), wynik.getUTCMonth() + 1, 0)).getUTCDate();
  wynik.setUTCDate(Math.min(dzien, koniec));
  return wynik.getTime();
}

/** Bieżący okres miesięczny abonamentu liczony od okres_od. */
export function okresAbonamentu(okresOd: number, teraz: number): { od: number; do: number } {
  if (teraz < okresOd) return { od: okresOd, do: dodajMiesiace(okresOd, 1) };
  let n = Math.max(0, (new Date(teraz).getUTCFullYear() - new Date(okresOd).getUTCFullYear()) * 12
    + new Date(teraz).getUTCMonth() - new Date(okresOd).getUTCMonth());
  while (dodajMiesiace(okresOd, n) > teraz) n--;
  while (dodajMiesiace(okresOd, n + 1) <= teraz) n++;
  return { od: dodajMiesiace(okresOd, n), do: dodajMiesiace(okresOd, n + 1) };
}

export const STATUSY_Z_DOSTEPEM: readonly string[] = ["aktywny", "zalegly", "rezygnacja"];

export function abonamentMaDostep(status: string): boolean {
  return STATUSY_Z_DOSTEPEM.includes(status);
}


const ALFABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Nowy klucz API: jawna wartość pokazywana raz, prefiks do rozpoznania w panelu. */
export function nowyKluczApi(): { jawny: string; prefiks: string } {
  const bajty = new Uint8Array(40);
  crypto.getRandomValues(bajty);
  const losowy = Array.from(bajty, (b) => ALFABET[b % ALFABET.length]).join("");
  const jawny = `ek_live_${losowy}`;
  return { jawny, prefiks: jawny.slice(0, 12) };
}

export const WZORZEC_KLUCZA_API = /^ek_live_[A-Za-z0-9]{40}$/;
