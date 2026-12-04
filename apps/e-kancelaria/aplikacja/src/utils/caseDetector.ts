// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Smart Case Detector — sugeruje kategorię i podtyp na podstawie opisu użytkownika.
 * Prosty keyword matching, bez API, działa client-side.
 */

interface DetectionResult {
  categoryId: string;
  categoryLabel: string;
  subtypeId?: string;
  subtypeLabel?: string;
  confidence: number; // 0-100
}

const RULES: { categoryId: string; categoryLabel: string; subtypeId?: string; subtypeLabel?: string; keywords: string[]; weight: number }[] = [
  // Pismo z sądu
  { categoryId: "pismo-sad", categoryLabel: "Pismo z sądu", subtypeId: "nakaz-zaplaty", subtypeLabel: "Nakaz zapłaty", keywords: ["nakaz zapłaty", "nakaz zaplaty", "sprzeciw", "e-sąd", "e-sad", "upominawczy", "nakazowy"], weight: 15 },
  { categoryId: "pismo-sad", categoryLabel: "Pismo z sądu", subtypeId: "pozew", subtypeLabel: "Pozew", keywords: ["pozew", "pozwał", "pozwany", "odpowiedź na pozew"], weight: 12 },
  { categoryId: "pismo-sad", categoryLabel: "Pismo z sądu", subtypeId: "postanowienie", subtypeLabel: "Postanowienie", keywords: ["postanowienie", "zabezpieczenie"], weight: 8 },
  { categoryId: "pismo-sad", categoryLabel: "Pismo z sądu", keywords: ["pismo z sądu", "pismo sądowe", "sąd przysłał", "dostałem z sądu", "korespondencja sądowa"], weight: 10 },

  // Rozwód
  { categoryId: "rozwod", categoryLabel: "Rozwód / alimenty", subtypeId: "rozwod-bez-orzekania", subtypeLabel: "Rozwód bez orzekania", keywords: ["rozwód bez winy", "zgodny rozwód", "rozwód za porozumieniem"], weight: 12 },
  { categoryId: "rozwod", categoryLabel: "Rozwód / alimenty", subtypeId: "rozwod-z-wina", subtypeLabel: "Rozwód z winy", keywords: ["rozwód z winy", "zdrada", "przemoc w małżeństwie"], weight: 12 },
  { categoryId: "rozwod", categoryLabel: "Rozwód / alimenty", subtypeId: "alimenty", subtypeLabel: "Alimenty", keywords: ["alimenty", "podwyższenie alimentów", "obniżenie alimentów", "nie płaci alimentów"], weight: 12 },
  { categoryId: "rozwod", categoryLabel: "Rozwód / alimenty", keywords: ["rozwód", "separacja", "rozstanie", "małżeństwo", "podział majątku"], weight: 10 },

  // Praca
  { categoryId: "praca", categoryLabel: "Prawo pracy", subtypeId: "zwolnienie", subtypeLabel: "Wypowiedzenie", keywords: ["zwolnienie", "wypowiedzenie", "zwolniony", "dyscyplinarka", "odwołanie od wypowiedzenia", "sąd pracy"], weight: 12 },
  { categoryId: "praca", categoryLabel: "Prawo pracy", subtypeId: "mobbing", subtypeLabel: "Mobbing", keywords: ["mobbing", "nękanie", "dyskryminacja w pracy", "zastraszanie"], weight: 12 },
  { categoryId: "praca", categoryLabel: "Prawo pracy", subtypeId: "wynagrodzenie", subtypeLabel: "Zaległe wynagrodzenie", keywords: ["nie płaci", "zaległe wynagrodzenie", "nie dostałem pensji", "brak wypłaty"], weight: 10 },
  { categoryId: "praca", categoryLabel: "Prawo pracy", keywords: ["pracodawca", "umowa o pracę", "praca", "pracownik"], weight: 6 },

  // Windykacja
  { categoryId: "windykacja", categoryLabel: "Windykacja", subtypeId: "komornik", subtypeLabel: "Egzekucja komornicza", keywords: ["komornik", "egzekucja", "zajęcie konta", "zajęcie wynagrodzenia", "licytacja"], weight: 14 },
  { categoryId: "windykacja", categoryLabel: "Windykacja", subtypeId: "wezwanie-zaplaty", subtypeLabel: "Wezwanie do zapłaty", keywords: ["wezwanie do zapłaty", "wezwanie", "windykacja", "firma windykacyjna"], weight: 10 },
  { categoryId: "windykacja", categoryLabel: "Windykacja", subtypeId: "przedawnienie", subtypeLabel: "Przedawnienie", keywords: ["przedawnienie", "przedawniony", "stary dług"], weight: 10 },
  { categoryId: "windykacja", categoryLabel: "Windykacja", keywords: ["dług", "zadłużenie", "wierzyciel", "cesja"], weight: 6 },

  // Umowy
  { categoryId: "umowa-podpis", categoryLabel: "Umowa do podpisu", keywords: ["umowa", "podpisać umowę", "analiza umowy", "sprawdzić umowę", "przed podpisaniem"], weight: 8 },
  { categoryId: "sprawa-umowa", categoryLabel: "Sprawa z umową", keywords: ["nie wywiązał", "złamanie umowy", "naruszenie umowy", "klauzule abuzywne", "nieuczciwe zapisy"], weight: 8 },

  // Karne
  { categoryId: "podejrzany", categoryLabel: "Sprawa karna", keywords: ["podejrzany", "oskarżony", "zarzuty", "przesłuchanie", "policja", "prokuratura", "areszt", "zatrzymanie"], weight: 12 },

  // Odwołanie
  { categoryId: "wyrok-odwolanie", categoryLabel: "Odwołanie od wyroku", keywords: ["apelacja", "odwołanie", "wyrok", "zażalenie", "kasacja", "zaskarżyć"], weight: 10 },

  // Firma
  { categoryId: "firma", categoryLabel: "Firma", keywords: ["firma", "działalność", "spółka", "rejestracja firmy", "kontrahent", "faktura"], weight: 6 },
];

export function detectCase(description: string): DetectionResult | null {
  const text = description.toLowerCase();
  const scores: Record<string, { result: DetectionResult; score: number }> = {};

  for (const rule of RULES) {
    let matchCount = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw.toLowerCase())) matchCount++;
    }
    if (matchCount === 0) continue;

    const score = matchCount * rule.weight;
    const key = rule.subtypeId || rule.categoryId;

    if (!scores[key] || scores[key].score < score) {
      scores[key] = {
        result: {
          categoryId: rule.categoryId,
          categoryLabel: rule.categoryLabel,
          subtypeId: rule.subtypeId,
          subtypeLabel: rule.subtypeLabel,
          confidence: Math.min(95, score * 8),
        },
        score,
      };
    }
  }

  const sorted = Object.values(scores).sort((a, b) => b.score - a.score);
  return sorted[0]?.result ?? null;
}

/**
 * Kluczowe terminy per podtyp. `okres` to brzmienie terminu z przepisu (wyświetlane klientowi);
 * `days` służy porównaniom pilności. Termin w miesiącach liczy się według art. 112 KC, nie jako 30 dni.
 */
export const DEADLINES: Record<string, { action: string; days: number; okres: string; urgent: boolean }[]> = {
  "nakaz-zaplaty": [
    { action: "Złożenie sprzeciwu od nakazu zapłaty", days: 14, okres: "14 dni", urgent: true },
  ],
  pozew: [
    { action: "Złożenie odpowiedzi na pozew", days: 14, okres: "14 dni", urgent: true },
  ],
  "wezwanie-braki": [
    { action: "Uzupełnienie braków formalnych", days: 7, okres: "7 dni", urgent: true },
  ],
  apelacja: [
    { action: "Wniosek o uzasadnienie wyroku", days: 7, okres: "7 dni", urgent: true },
    { action: "Złożenie apelacji (od doręczenia uzasadnienia)", days: 14, okres: "14 dni", urgent: true },
  ],
  zazalenie: [
    { action: "Złożenie zażalenia", days: 7, okres: "7 dni", urgent: true },
  ],
  zwolnienie: [
    { action: "Odwołanie od wypowiedzenia do sądu pracy", days: 21, okres: "21 dni", urgent: true },
  ],
  kasacja: [
    { action: "Złożenie skargi kasacyjnej", days: 60, okres: "2 miesiące", urgent: false },
  ],
};

/**
 * Document checklist per subtype
 */
export const DOCUMENT_CHECKLISTS: Record<string, { doc: string; required: boolean }[]> = {
  "nakaz-zaplaty": [
    { doc: "Nakaz zapłaty (oryginał lub kopia)", required: true },
    { doc: "Koperta z datą doręczenia", required: true },
    { doc: "Umowa/faktura będąca podstawą roszczenia", required: false },
    { doc: "Potwierdzenia wcześniejszych wpłat", required: false },
  ],
  pozew: [
    { doc: "Pozew (wszystkie strony)", required: true },
    { doc: "Załączniki do pozwu", required: true },
    { doc: "Dowody na swoją obronę (umowy, korespondencja)", required: false },
  ],
  "rozwod-bez-orzekania": [
    { doc: "Akt małżeństwa", required: true },
    { doc: "Akty urodzenia dzieci (jeśli są)", required: false },
    { doc: "Porozumienie w sprawie dzieci/majątku (jeśli jest)", required: false },
  ],
  "rozwod-z-wina": [
    { doc: "Akt małżeństwa", required: true },
    { doc: "Dowody winy (SMS-y, maile, zdjęcia)", required: true },
    { doc: "Notatki policyjne / Niebieska Karta (jeśli dotyczy)", required: false },
    { doc: "Dokumentacja medyczna (jeśli przemoc)", required: false },
  ],
  zwolnienie: [
    { doc: "Wypowiedzenie umowy o pracę", required: true },
    { doc: "Umowa o pracę", required: true },
    { doc: "Świadectwo pracy (jeśli otrzymane)", required: false },
  ],
  komornik: [
    { doc: "Zawiadomienie o wszczęciu egzekucji", required: true },
    { doc: "Tytuł wykonawczy (jeśli masz)", required: false },
    { doc: "Dokumenty potwierdzające spłatę (jeśli były)", required: false },
  ],
};
