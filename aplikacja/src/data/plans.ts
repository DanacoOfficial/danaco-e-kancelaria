// Katalog pakietów, dodatków i dokupień: jedyne źródło cen witryny (Worker: lib/oferta.ts). Cena ryczałtowa za pakiet.

import { CZAS_KONSULTACJI } from "./czas-realizacji";

export type PlanColor = "default" | "primary" | "gold" | "premium";

export const PLAKIETKA_PAKIETU_Z_PISMEM = "Najtańszy z pismem";

export const CECHA_PRIORYTETU = "Priorytet w kolejce analiz";

export interface Plan {
  id: string;
  name: string;
  price: number; // zł — flat fee, no overage
  tagline: string;
  badge?: string;
  docLimit: { pages: number; mb: number };
  features: string[];
  addonsAllowed: string[];
  color: PlanColor;
  /** Premium-only plan rendered outside the standard pricing grid. */
  isPremium?: boolean;
}

export interface Addon {
  id: string;
  name: string;
  label: string;
  price: number; // zł
  tagline: string;
  iconId: "zap" | "sparkles" | "user";
  features: string[];
}

export const BASE_PLANS: Plan[] = [
  {
    id: "basic",
    name: "Sprawdź sytuację",
    price: 149,
    tagline: "Wiesz, czy masz szanse — i co robić",
    docLimit: { pages: 15, mb: 10 },
    features: [
      "Analiza prawna sprawy",
      "Podstawy prawne (KC / KPC / KK)",
      "Rekomendacja kroków",
      "Raport PDF do pobrania",
    ],
    addonsAllowed: ["lex-boost"],
    color: "default",
  },
  {
    id: "standard",
    name: "Analiza + Strategia",
    price: 299,
    tagline: "Wiesz, co robić, kiedy i dlaczego",
    badge: "Polecany",
    docLimit: { pages: 18, mb: 12 },
    features: [
      "Wszystko z „Sprawdź sytuację”",
      "Identyfikacja przemilczeń w dokumencie",
      "Rejestr niespójności i twardych danych",
      "Dekonstrukcja stanowiska strony przeciwnej",
      "Warianty strategii A / B / C z oceną szans",
      "Raport PDF rozszerzony",
    ],
    addonsAllowed: ["lex-boost", "lex-boost-plus"],
    color: "primary",
  },
  {
    id: "pro",
    name: "Gotowe pismo",
    price: 399,
    tagline: "Pismo procesowe gotowe do złożenia w sądzie",
    badge: PLAKIETKA_PAKIETU_Z_PISMEM,
    docLimit: { pages: 20, mb: 15 },
    features: [
      "Wszystko ze „Sprawdź sytuację”",
      "Gotowe pismo procesowe (PDF)",
      "Petitum, uzasadnienie, wnioski dowodowe",
      "Wskazanie właściwego sądu",
      "Drugi przebieg analizy (głębsza pewność)",
    ],
    addonsAllowed: ["lex-boost", "lex-boost-plus"],
    color: "primary",
  },
  {
    id: "enterprise",
    name: "Analiza + Orzecznictwo",
    price: 449,
    tagline: "Głębia prawna na poziomie kancelarii",
    docLimit: { pages: 25, mb: 20 },
    features: [
      "Wszystko ze Standardu",
      "Wyroki SN i sądów apelacyjnych z sygnaturami",
      "Analiza linii orzeczniczej w podobnych sprawach",
      "Pełna dokumentacja prawna i doktryna",
      "Środki ofensywne — pełne",
    ],
    addonsAllowed: ["lex-boost-plus"],
    color: "default",
  },
  {
    id: "pakiet-sprawy",
    name: "Kompleksowa pomoc",
    price: 549,
    tagline: "Analiza. Strategia. Pismo. Mapa sprawy.",
    badge: "Kompletny",
    docLimit: { pages: 30, mb: 25 },
    features: [
      "Wszystko z „Gotowego pisma”",
      "Orzecznictwo SN i SA z sygnaturami",
      "Warianty strategii A / B / C",
      "Scenariusze pytań sędziego",
      "Mapa sprawy — 21 sekcji",
      CECHA_PRIORYTETU,
    ],
    addonsAllowed: ["lex-boost-plus"],
    color: "gold",
  },
];

/**
 * Konsultacja ekspercka — premium plan obsługiwany OSOBNO przez stronę /konsultacja.
 * Nie pojawia się w głównym gridzie cennika, ale jest zachowany jako planId żeby
 * istniejące checkouty (np. backlinki w mailach) dalej działały.
 */
export const PREMIUM_PLAN: Plan = {
  id: "konsultacja-ekspercka",
  name: "Konsultacja ekspercka",
  price: 1000,
  tagline: "Dla spraw o najwyższej stawce",
  badge: "Premium",
  docLimit: { pages: 50, mb: 50 },
  features: [
    `Pisemna konsultacja prawna — odpowiedź ${CZAS_KONSULTACJI.odpowiedz}`,
    "Indywidualna analiza prowadzona osobiście",
    "Weryfikacja i rozszerzenie wyników platformy",
    "Rekomendacje taktyczne dla specyfiki sprawy",
    "Możliwość zadawania dodatkowych pytań",
    "Zawiera pełną Kompleksową pomoc",
  ],
  addonsAllowed: [],
  color: "premium",
  isPremium: true,
};

/** Dodatki z cennika (/cennik#dodatki); dostępność per pakiet w `addonsAllowed`. */
export const ADDONS: Addon[] = [
  {
    id: "lex-boost",
    name: "Lex Boost",
    label: "PAKIET ROZSZERZONY",
    price: 99,
    tagline: "Drugi przebieg, głębsza pewność",
    iconId: "zap",
    features: [
      "Dodatkowy niezależny przebieg analizy",
      "Rozszerzone orzecznictwo — szerszy zakres czasowy",
      "Weryfikacja i uzupełnienie wyników",
      "Identyfikacja dodatkowych argumentów procesowych",
      "Zaktualizowany raport PDF z wynikami obu przebiegów",
    ],
  },
  {
    id: "lex-boost-plus",
    name: "Lex Boost+",
    label: "PAKIET ROZSZERZONY PLUS",
    price: 199,
    tagline: "Maksymalna głębokość + sala sądowa",
    iconId: "sparkles",
    features: [
      "Wszystkie elementy pakietu Lex Boost",
      "Analiza na najwyższej głębokości",
      "Scenariusze pytań sędziego z sugerowanymi odpowiedziami",
      "Taktyka zachowania na sali — co mówić, czego unikać",
      "Rekomendacje dotyczące kolejności dowodów i zeznań",
    ],
  },
];

export interface ProduktDokupienia {
  id: string;
  name: string;
  price: number;
}

/** Zamówienia z linku w mailu z wynikiem: rozbudowa analizy i dodatek dokupiony. */
export const ROZBUDOWA_ANALIZY: ProduktDokupienia = { id: "rozbudowa-analizy", name: "Rozbudowa analizy", price: 149 };

export const PRODUKTY_DOKUPIENIA: ProduktDokupienia[] = [
  ROZBUDOWA_ANALIZY,
  ...ADDONS.map((a) => ({ id: a.id, name: a.name, price: a.price })),
];

export function planPoId(id: string): Plan {
  const plan = [...BASE_PLANS, PREMIUM_PLAN].find((p) => p.id === id);
  if (!plan) throw new Error(`Brak pakietu ${id} w katalogu`);
  return plan;
}

export function dodatekPoId(id: string): Addon {
  const dodatek = ADDONS.find((a) => a.id === id);
  if (!dodatek) throw new Error(`Brak dodatku ${id} w katalogu`);
  return dodatek;
}

/**
 * Overage — zachowane jako 0/0 dla backwards compatibility z istniejącym kodem
 * w StepCart i pricing.test.ts. Flat fee oznacza brak nadwyżek.
 */
export const OVERAGE = { perExtraPage: 0, perExtraMb: 0 };

/**
 * Ceny wszystkich publicznie oferowanych pakietow, rosnaco.
 *
 * Uwaga: obejmuje rowniez PREMIUM_PLAN (1000 zl). Pakiet nie jest w glownym
 * gridzie cennika, ale jest publicznie oferowany na /cennik, /jakie-sprawy
 * i /pro-bono — wiec nalezy do widelek cenowych serwisu.
 */
export const PLANY_CENY: number[] = [
  ...BASE_PLANS.map((p) => p.price),
  PREMIUM_PLAN.price,
].sort((a, b) => a - b);

export const NAJTANSZY_PAKIET: Plan = BASE_PLANS.reduce((min, p) => (p.price > 0 && p.price < min.price ? p : min));

export const NAJTANSZY_PAKIET_Z_PISMEM: Plan = BASE_PLANS
  .filter((p) => p.features.some((f) => /pismo procesowe/i.test(f)))
  .reduce((min, p) => (p.price < min.price ? p : min));

// Strategię (warianty A / B / C) daje silnik od pakietu standard wzwyż.
export const NAJTANSZY_PAKIET_ZE_STRATEGIA: Plan = BASE_PLANS
  .filter((p) => p.id !== "basic")
  .reduce((min, p) => (p.price < min.price ? p : min));
