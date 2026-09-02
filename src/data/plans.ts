/**
 * Pakiety usług — 3 outcome-first plany.
 *
 * Audyt 2026-05-30 wykazał, że poprzednia struktura (7 pakietów + 2 dodatki)
 * powodowała paradox of choice (Hick's Law) i była głównym blockerem konwersji.
 *
 * Nowa struktura — 3 pakiety nazwane przez REZULTAT, nie przez technologię:
 *   1. "Sprawdź sytuację"     99 zł — analiza prawna (czy mam szanse, co robić)
 *   2. "Gotowe pismo"        249 zł — analiza + pismo procesowe DOCX  ← DEFAULT
 *   3. "Kompleksowa pomoc"   449 zł — wszystko + orzecznictwo + mapa sprawy
 *
 * Konsultacja ekspercka (1000 zł) — przeniesiona na osobną stronę /konsultacja.
 * Lex Boost / Lex Boost+ — wbudowane w odpowiednie pakiety, nie pokazywane osobno.
 *
 * Demo (0 zł) jest poza tym array — obsługiwane przez "demo" planId w formularzu.
 *
 * Cennik jest FLAT FEE per pakiet, bez wycen słownych/per-page overage.
 * Audyt: poprzednia logika "99 zł + 50% za każde dodatkowe 500 słów" stwarzała
 * niespójność z hero "99 zł" i odstraszała.
 */

export type PlanColor = "default" | "primary" | "gold" | "premium";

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
    id: "demo",
    name: "Demo",
    price: 0,
    tagline: "Sprawdź, zanim zapłacisz — raz na osobę",
    docLimit: { pages: 5, mb: 5 },
    features: [
      "Wstępna ocena sprawy i obszar prawa",
      "Poziom ryzyka sprawy",
      "Podgląd 2 pierwszych warstw analizy",
      "Bez pełnej analizy, strategii i pisma",
    ],
    addonsAllowed: [],
    color: "default",
  },
  {
    id: "basic",
    name: "Sprawdź sytuację",
    price: 99,
    tagline: "Wiesz, czy masz szanse — i co robić",
    docLimit: { pages: 15, mb: 10 },
    features: [
      "Analiza prawna sprawy",
      "Podstawy prawne (KC / KPC / KK)",
      "Rekomendacja kroków",
      "Raport PDF do pobrania",
    ],
    addonsAllowed: [],
    color: "default",
  },
  {
    id: "standard",
    name: "Analiza + Strategia",
    price: 179,
    tagline: "Wiesz, co robić, kiedy i dlaczego",
    badge: "Najpopularniejszy",
    docLimit: { pages: 18, mb: 12 },
    features: [
      "Wszystko z \"Sprawdź sytuację\"",
      "Identyfikacja przemilczeń w dokumencie",
      "Rejestr niespójności i twardych danych",
      "Dekonstrukcja stanowiska strony przeciwnej",
      "Warianty strategii A / B / C z oceną szans",
      "Raport PDF rozszerzony",
    ],
    addonsAllowed: [],
    color: "primary",
  },
  {
    id: "pro",
    name: "Gotowe pismo",
    price: 249,
    tagline: "Pismo procesowe gotowe do złożenia w sądzie",
    badge: "Najpopularniejszy",
    docLimit: { pages: 20, mb: 15 },
    features: [
      "Wszystko ze \"Sprawdź sytuację\"",
      "Gotowe pismo procesowe (DOCX + PDF)",
      "Petitum, uzasadnienie, wnioski dowodowe",
      "Wskazanie właściwego sądu",
      "Drugi przebieg analizy (głębsza pewność)",
    ],
    addonsAllowed: [],
    color: "primary",
  },
  {
    id: "enterprise",
    name: "Analiza + Orzecznictwo",
    price: 349,
    tagline: "Głębia prawna na poziomie kancelarii",
    docLimit: { pages: 25, mb: 20 },
    features: [
      "Wszystko ze Standardu",
      "Wyroki SN i sądów apelacyjnych z sygnaturami",
      "Analiza linii orzeczniczej w podobnych sprawach",
      "Pełna dokumentacja prawna i doktryna",
      "Środki ofensywne — pełne",
    ],
    addonsAllowed: [],
    color: "default",
  },
  {
    id: "pakiet-sprawy",
    name: "Kompleksowa pomoc",
    price: 449,
    tagline: "Analiza. Strategia. Pismo. Mapa sprawy.",
    badge: "Kompletny",
    docLimit: { pages: 30, mb: 25 },
    features: [
      "Wszystko z \"Gotowego pisma\"",
      "Orzecznictwo SN i SA z sygnaturami",
      "Warianty strategii A / B / C",
      "Scenariusze pytań sędziego",
      "Mapa sprawy — 21 sekcji",
      "Priorytet — wynik do 5 minut",
    ],
    addonsAllowed: [],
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
    "Pisemna konsultacja prawna — odpowiedź w 24 godziny",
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

/**
 * Dodatki — pusty array po simplification. Dodatki są teraz wbudowane w pakiety
 * "Gotowe pismo" (drugi przebieg) i "Kompleksowa pomoc" (strategia + sala sądowa).
 *
 * Pusty array zachowany dla backwards compatibility z importami w istniejącym kodzie.
 */
export const ADDONS: Addon[] = [];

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
