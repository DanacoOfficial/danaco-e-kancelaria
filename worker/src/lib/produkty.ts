// Produkty widoczne na stronie, które mają osobną ścieżkę zakupu (poza pakietami z kreatora):
// abonamenty B2B, Pakiet rodzinny, LexArena i analiza VIP. Nazwy, zakresy i ceny pochodzą z obecnej
// strony (aplikacja/src/data/produkty.ts; zgodność pilnuje test aplikacji `produkty-zgodnosc.test.ts`).
//
// Cena „null” oznacza, że strona jej nie podaje (abonamenty B2B: „wycena indywidualna”, Pakiet rodzinny:
// „nieograniczona liczba spraw w miesiącu”). Zakup takiego produktu włącza dopiero wiersz w tabeli
// `produkty_ceny` (migracja 2026-10-08-sprzedaz-produkty.sql) — kod nie zgaduje kwot.

export type Waluta = "pln" | "eur";
export type RodzajProduktu = "abonament" | "jednorazowy";
export type PlanAnalizy = "pro" | "basic";

export type GrupaProduktu = "b2b" | "rodzinny" | "lexarena" | "vip" | "konto" | "kredyty";

export interface Produkt {
  id: string;
  grupa: GrupaProduktu;
  nazwa: string;
  rodzaj: RodzajProduktu;
  /** Cena ze strony w groszach (centach); null = strona nie podaje ceny. */
  cenaGr: number | null;
  /** Waluta rozliczeń; abonamenty B2B w EUR (faq-b2b-cennik: „Jaka jest waluta rozliczeń? EUR.”). */
  waluta: Waluta;
  /** LexArena: cena early-access (−40%) z listy oczekujących, na pierwszą sesję. */
  cenaWczesnaGr?: number;
  /** Zakres ze strony — słowo w słowo, bo trafia do potwierdzenia zamówienia. */
  zakres: readonly string[];
  abonament?: {
    /** Analiz na okres rozliczeniowy; null = bez limitu. */
    limitMiesieczny: number | null;
    /** Pakiet analizy zakładanej w ramach abonamentu. */
    planAnalizy: PlanAnalizy;
    /** Dostęp do API (Starter: „API access”; wyższe plany zawierają Starter). */
    api: boolean;
  };
  lexarena?: { sesji: number; rund: number; dniDostepu: number };
  /** Zamówienie wymaga opisu sprawy i kategorii (analiza VIP). */
  wymagaSprawy?: boolean;
  /** Czynności po stronie obsługi, których platforma nie wykonuje sama. */
  obsluga?: { terminH?: number; zadania: readonly string[] };
  /** Cena netto ze strony (plany konta, kredyty) za cały okres płatności; cenaGr jest wtedy ceną brutto z VAT według STAWKA_VAT_PROC. */
  cenaNettoGr?: number;
  /** Okres płatności abonamentu w miesiącach: 1 (domyślnie) albo 12 (płatność roczna z góry). */
  okresMiesiecy?: 1 | 12;
  /** Plan konta klienta: przestrzeń na pliki i tygodniowy limit zapytań do wyszukiwarki AI bazy LEX. */
  konto?: { przestrzenB: number; zapytanAiTydzien: number };
  /** Kredyty wyszukiwarki AI: saldo, na które trafia zakup, i jego wielkość. */
  kredyty?: { saldo: "kredyty" | "zapytania"; ilosc: number };
  /** Zakup tylko z zalogowanego konta (plan konta, kredyty): adres z sesji, nie z formularza. */
  wymagaKonta?: boolean;
}

/** Stawka VAT doliczana do cen netto planów konta i kredytów (ceny pozostałych produktów są cenami brutto). */
export const STAWKA_VAT_PROC = 23;

/** Cena eksportu danych konta z serwera w groszach netto (Regulamin § 8d ust. 11); zamówienie: POST /konto/eksport-danych. */
export const CENA_EKSPORTU_NETTO_GR = 49_900;

export function bruttoZNetto(nettoGr: number): number {
  return Math.round(nettoGr * (100 + STAWKA_VAT_PROC) / 100);
}

const MB = 1024 * 1024;

/** Przestrzeń konta bez planu płatnego (konto bezpłatne). */
export const PRZESTRZEN_BEZPLATNA_B = 20 * MB;

/**
 * Plan konta: cena netto miesięcznie w centach euro; przy płatności rocznej kwota obejmuje 12 miesięcy
 * (doprecyzowanie właściciela z 08.10.2026: Konto Podstawowe wyłącznie rocznie, Premium i Kancelaria miesięcznie).
 * Plany i kredyty rozlicza się w EUR jak abonamenty B2B; ceny przeliczone z PLN kursem średnim NBP
 * 4,3789 (tabela 196/A/NBP/2026 z 08.10.2026) i zaokrąglone w górę do pełnych euro.
 */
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
function pakietKredytow(id: string, nazwa: string, nettoGr: number, kredyty: Produkt["kredyty"], zakres: string[]): Produkt {
  return {
    id, grupa: "kredyty", nazwa, rodzaj: "jednorazowy", cenaGr: bruttoZNetto(nettoGr), cenaNettoGr: nettoGr, waluta: "eur",
    zakres, kredyty, wymagaKonta: true,
  };
}

const STARTER_ZAKRES = ["Do 50 analiz miesięcznie", "API access", "7-warstwowa diagnostyka", "Generowanie pism", "Wsparcie email"];

export const PRODUKTY: Readonly<Record<string, Produkt>> = {
  "b2b-starter": {
    id: "b2b-starter", grupa: "b2b", nazwa: "Starter", rodzaj: "abonament",
    cenaGr: null, waluta: "eur",
    zakres: STARTER_ZAKRES,
    abonament: { limitMiesieczny: 50, planAnalizy: "pro", api: true },
  },
  "b2b-professional": {
    id: "b2b-professional", grupa: "b2b", nazwa: "Professional", rodzaj: "abonament",
    cenaGr: null, waluta: "eur",
    zakres: ["Do 500 analiz miesięcznie", "Wszystko ze Starter", "White-label", "Priorytetowe wsparcie", "Dedykowany opiekun", "SLA 99.9%"],
    abonament: { limitMiesieczny: 500, planAnalizy: "pro", api: true },
    obsluga: { zadania: ["White-label (logo, domena klienta)", "Priorytetowe wsparcie", "Dedykowany opiekun", "SLA 99.9%"] },
  },
  "b2b-enterprise": {
    id: "b2b-enterprise", grupa: "b2b", nazwa: "Enterprise", rodzaj: "abonament",
    cenaGr: null, waluta: "eur",
    zakres: [
      "Nielimitowane analizy", "Wszystko z Professional", "Własny model (fine-tuning)", "On-premise opcja",
      "Integracja z systemem kancelarii", "Umowa NDA",
    ],
    abonament: { limitMiesieczny: null, planAnalizy: "pro", api: true },
    obsluga: {
      zadania: [
        "White-label (logo, domena klienta)", "Priorytetowe wsparcie", "Dedykowany opiekun", "SLA 99.9%",
        "Własny model (fine-tuning)", "On-premise opcja", "Integracja z systemem kancelarii", "Umowa NDA",
      ],
    },
  },
  "pakiet-rodzinny": {
    id: "pakiet-rodzinny", grupa: "rodzinny", nazwa: "Pakiet rodzinny", rodzaj: "abonament",
    cenaGr: null, waluta: "pln",
    zakres: ["Nieograniczona liczba spraw w miesiącu"],
    abonament: { limitMiesieczny: null, planAnalizy: "basic", api: false },
  },
  "lexarena-solo": {
    id: "lexarena-solo", grupa: "lexarena", nazwa: "LexArena Solo", rodzaj: "jednorazowy",
    cenaGr: 79_900, cenaWczesnaGr: 47_900, waluta: "pln",
    zakres: [
      "1 sesja symulacji (30-45 min)", "Do 20 rund pytań AI-sędzia + AI-przeciwnik", "Raport PDF ze scoringiem szans",
      "Skrypt odpowiedzi na 10 pytań", "Nagranie sesji (tekst) — do ponownego przeglądu",
      "Dostęp 90 dni",
    ],
    lexarena: { sesji: 1, rund: 20, dniDostepu: 90 },
  },
  "lexarena-live": {
    id: "lexarena-live", grupa: "lexarena", nazwa: "LexArena Live", rodzaj: "jednorazowy",
    cenaGr: 149_900, cenaWczesnaGr: 89_900, waluta: "pln",
    zakres: [
      "1 sesja live głosowa (60 min)", "Do 30 rund pytań AI-sędzia + AI-przeciwnik", "Nagranie sesji (tekst) — do ponownego przeglądu",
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
  },
  "lexarena-premium": {
    id: "lexarena-premium", grupa: "lexarena", nazwa: "LexArena Premium", rodzaj: "jednorazowy",
    cenaGr: 249_900, cenaWczesnaGr: 149_900, waluta: "pln",
    zakres: [
      "3 sesje symulacji (mix Solo / Live)", "Rewizja Twojego pisma procesowego (pozew / odpowiedź / apelacja)",
      "Indywidualna konsultacja z doradcą (90 min)", "Priorytetowy raport w 4h od sesji",
      "Dedykowana analiza sędziego z Legal Atlas", "Dostęp 365 dni",
    ],
    lexarena: { sesji: 3, rund: 30, dniDostepu: 365 },
    obsluga: {
      zadania: [
        "Rewizja pisma procesowego klienta (pozew / odpowiedź / apelacja)", "Indywidualna konsultacja z doradcą (90 min)",
        "Dedykowana analiza sędziego z Legal Atlas", "Sesje live (mix Solo / Live) — umówić terminy",
      ],
    },
  },
  "analiza-vip": {
    id: "analiza-vip", grupa: "vip", nazwa: "Analiza VIP", rodzaj: "jednorazowy",
    cenaGr: 100_000, waluta: "pln",
    zakres: ["Analiza indywidualna VIP — od 1000 zł", "Czas realizacji do 72 godzin"],
    wymagaSprawy: true,
    obsluga: { terminH: 72, zadania: ["Analiza indywidualna VIP — zrealizować i dostarczyć klientowi w ciągu 72 godzin"] },
  },
  "konto-podstawowe": planKonta("konto-podstawowe", "Konto Podstawowe", 400, 12, 50, 3, [
    "Przestrzeń na pliki 50 MB", "3 zapytania tygodniowo do wyszukiwarki AI bazy LEX", "Repozytorium bazy LEX bez opłat",
  ]),
  "konto-premium": planKonta("konto-premium", "Konto Premium", 1_200, 1, 250, 10, [
    "Przestrzeń na pliki 250 MB", "10 zapytań tygodniowo do wyszukiwarki AI bazy LEX", "Repozytorium bazy LEX bez opłat",
  ]),
  "konto-kancelaria": planKonta("konto-kancelaria", "Konto Kancelaria", 6_000, 1, 1024, 40, [
    "Przestrzeń na pliki 1 GB", "40 zapytań tygodniowo do wyszukiwarki AI bazy LEX", "Repozytorium bazy LEX i wyszukiwarka AI",
  ]),
  "kredyty-zapytanie": pakietKredytow("kredyty-zapytanie", "Zapytanie jednorazowe", 200, { saldo: "zapytania", ilosc: 1 }, [
    "1 zapytanie do wyszukiwarki AI bazy LEX",
  ]),
  "kredyty-100": pakietKredytow("kredyty-100", "100 kredytów AI", 600, { saldo: "kredyty", ilosc: 100 }, [
    "100 kredytów do wyszukiwarki AI bazy LEX",
  ]),
  "kredyty-200": pakietKredytow("kredyty-200", "200 kredytów AI", 1_200, { saldo: "kredyty", ilosc: 200 }, [
    "200 kredytów do wyszukiwarki AI bazy LEX",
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

/**
 * Cena obowiązująca dla produktu i adresu e-mail albo null, gdy produkt nie jest do kupienia
 * (strona nie podaje ceny i nikt jej nie ustawił w `produkty_ceny`).
 * LexArena: adres z listy oczekujących, który nie skorzystał jeszcze z rabatu, płaci cenę early-access.
 */
export async function cenaProduktu(db: BazaCen, p: Produkt, email?: string): Promise<Cena | null> {
  let bazaGr = p.cenaGr;
  let waluta = p.waluta;
  if (bazaGr === null) {
    const w = await db.prepare("SELECT cena_gr, waluta FROM produkty_ceny WHERE produkt_id = ?")
      .bind(p.id).first<{ cena_gr: number; waluta: string }>();
    if (!w || !Number.isInteger(w.cena_gr) || w.cena_gr <= 0) return null;
    bazaGr = w.cena_gr;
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

/**
 * Rozbicie ceny w opisie pozycji kasy Stripe: strona pokazuje plany konta i kredyty netto,
 * a netto, VAT i brutto pojawiają się dopiero w rozliczeniu. Pozostałe produkty: brak rozbicia.
 */
export function rozbicieCenyDoKasy(p: Produkt, kwotaGr: number, waluta: Waluta): string | null {
  if (!p.cenaNettoGr || kwotaGr <= p.cenaNettoGr) return null;
  return `Cena netto ${opisKwoty(p.cenaNettoGr, waluta)} + VAT ${STAWKA_VAT_PROC}% ${opisKwoty(kwotaGr - p.cenaNettoGr, waluta)}`
    + ` = ${opisKwoty(kwotaGr, waluta)} brutto`;
}

/** Zgodność kwoty i waluty opłaconej sesji Stripe z zamówieniem zapisanym przed płatnością. */
export function platnoscZgodna(
  zamowienie: { kwota_gr: number; waluta: string },
  sesja: { amount_total?: number | null; currency?: string | null },
): boolean {
  return sesja.amount_total === zamowienie.kwota_gr && String(sesja.currency ?? "").toLowerCase() === zamowienie.waluta;
}

// ─── Okres rozliczeniowy abonamentu ─────────────────────────────────────

export function dodajMiesiace(od: number, miesiecy: number): number {
  const d = new Date(od);
  const dzien = d.getUTCDate();
  const wynik = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + miesiecy, 1,
    d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()));
  const koniec = new Date(Date.UTC(wynik.getUTCFullYear(), wynik.getUTCMonth() + 1, 0)).getUTCDate();
  wynik.setUTCDate(Math.min(dzien, koniec));
  return wynik.getTime();
}

/** Bieżący okres miesięczny abonamentu: od okres_od co miesiąc (dzień miesiąca jak przy zakupie, skrócony w krótkich miesiącach). */
export function okresAbonamentu(okresOd: number, teraz: number): { od: number; do: number } {
  if (teraz < okresOd) return { od: okresOd, do: dodajMiesiace(okresOd, 1) };
  let n = Math.max(0, (new Date(teraz).getUTCFullYear() - new Date(okresOd).getUTCFullYear()) * 12
    + new Date(teraz).getUTCMonth() - new Date(okresOd).getUTCMonth());
  while (dodajMiesiace(okresOd, n) > teraz) n--;
  while (dodajMiesiace(okresOd, n + 1) <= teraz) n++;
  return { od: dodajMiesiace(okresOd, n), do: dodajMiesiace(okresOd, n + 1) };
}

export const STATUSY_Z_DOSTEPEM: readonly string[] = ["aktywny", "zalegly", "rezygnacja"];

/** Zaległa płatność abonamentu (analiz albo planu konta): dostęp najwyżej tyle po końcu opłaconego okresu (PŁ-04). */
export const KARENCJA_ZALEGLOSCI_MS = 7 * 24 * 60 * 60 * 1000;

export function abonamentMaDostep(status: string): boolean {
  return STATUSY_Z_DOSTEPEM.includes(status);
}

// ─── Klucze API ─────────────────────────────────────────────────────────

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
