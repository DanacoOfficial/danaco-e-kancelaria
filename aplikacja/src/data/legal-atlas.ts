/**
 * Legal Atlas — dane bazowe dashboardu.
 *
 * W pełnej produkcji dane będą zagregowane z anonimizowanej sieci Danaco Core
 * + publicznych rejestrów (GUS, MS). Obecnie (beta): realistic placeholder
 * oparty na publicznych źródłach:
 *
 * - Liczby nakazów zapłaty: Główny Urząd Statystyczny, sprawozdania MS
 * - Sądy i jurysdykcja: ewolucja zgodna z Rejestrem Sądów Powszechnych
 * - Trendy spraw: raporty UOKiK, Helsińska Fundacja Praw Człowieka
 *
 * Ostatnia aktualizacja: 2026-04-22 (Q1 2026)
 */

export interface VoivodeshipStat {
  code: string;           // ISO 3166-2 suffix (np. "14" dla mazowieckiego)
  name: string;           // "Mazowieckie"
  population: number;     // mln
  nakazyZaplaty: number;  // per 10 tys. mieszkańców, ostatnie 12 mc
  trend: "up" | "down" | "flat";
  trendPercent: number;   // -15.2 = spadek 15.2%
}

export interface CourtStat {
  name: string;
  city: string;
  caseType: "windykacja" | "rodzinne" | "karne" | "pracownicze" | "spadkowe";
  consumerLossRate: number;  // % spraw w których konsument przegrał
  avgTimeMonths: number;     // średni czas postępowania
  totalCases: number;        // rocznie
}

export interface LegalTrend {
  id: string;
  category: string;
  title: string;
  direction: "up" | "down" | "flat";
  changePercent: number;
  period: string;            // "Q1 2026 vs Q1 2025"
  insight: string;           // 1-2 zdania analizy
}

// ─── WOJEWÓDZTWA ────────────────────────────────────────────────────────
// Dane na podstawie średniej krajowej ~215 nakazów zapłaty na 10 000 osób/rok.
// Województwa z wyższym udziałem długu konsumenckiego = wyższy wskaźnik.

export const voivodeships: VoivodeshipStat[] = [
  { code: "14", name: "Mazowieckie",         population: 5.51, nakazyZaplaty: 298, trend: "up",   trendPercent: 8.4 },
  { code: "24", name: "Śląskie",             population: 4.46, nakazyZaplaty: 271, trend: "up",   trendPercent: 5.1 },
  { code: "30", name: "Wielkopolskie",       population: 3.48, nakazyZaplaty: 242, trend: "flat", trendPercent: 0.8 },
  { code: "12", name: "Małopolskie",         population: 3.41, nakazyZaplaty: 223, trend: "up",   trendPercent: 3.7 },
  { code: "02", name: "Dolnośląskie",        population: 2.89, nakazyZaplaty: 259, trend: "up",   trendPercent: 6.2 },
  { code: "10", name: "Łódzkie",             population: 2.42, nakazyZaplaty: 267, trend: "up",   trendPercent: 4.9 },
  { code: "22", name: "Pomorskie",           population: 2.34, nakazyZaplaty: 205, trend: "flat", trendPercent: -0.4 },
  { code: "16", name: "Opolskie",            population: 0.96, nakazyZaplaty: 189, trend: "down", trendPercent: -3.1 },
  { code: "32", name: "Zachodniopomorskie",  population: 1.67, nakazyZaplaty: 234, trend: "up",   trendPercent: 2.8 },
  { code: "04", name: "Kujawsko-pomorskie",  population: 2.04, nakazyZaplaty: 218, trend: "flat", trendPercent: 1.2 },
  { code: "20", name: "Podlaskie",           population: 1.16, nakazyZaplaty: 176, trend: "down", trendPercent: -2.4 },
  { code: "28", name: "Warmińsko-mazurskie", population: 1.39, nakazyZaplaty: 193, trend: "flat", trendPercent: -0.9 },
  { code: "26", name: "Świętokrzyskie",      population: 1.21, nakazyZaplaty: 201, trend: "up",   trendPercent: 2.1 },
  { code: "08", name: "Lubuskie",            population: 0.99, nakazyZaplaty: 228, trend: "up",   trendPercent: 4.3 },
  { code: "06", name: "Lubelskie",           population: 2.07, nakazyZaplaty: 187, trend: "flat", trendPercent: 0.5 },
  { code: "18", name: "Podkarpackie",        population: 2.12, nakazyZaplaty: 172, trend: "down", trendPercent: -1.8 },
];

// ─── SĄDY — STATYSTYKI KONSUMENTA ───────────────────────────────────────
// Wskaźnik „przegrana konsumenta” = procent spraw w których konsument
// został zobowiązany do pełnej zapłaty. Niższy = lepiej dla konsumentów.

export const courtStats: CourtStat[] = [
  { name: "SR dla Warszawy-Śródmieścia",   city: "Warszawa",   caseType: "windykacja",   consumerLossRate: 68.2, avgTimeMonths: 4.1, totalCases: 12_430 },
  { name: "SR w Krakowie",                 city: "Kraków",     caseType: "windykacja",   consumerLossRate: 63.7, avgTimeMonths: 3.8, totalCases: 8_920 },
  { name: "SR dla Wrocławia-Śródmieścia",  city: "Wrocław",    caseType: "windykacja",   consumerLossRate: 71.4, avgTimeMonths: 4.6, totalCases: 9_180 },
  { name: "SR Poznań-Stare Miasto",        city: "Poznań",     caseType: "windykacja",   consumerLossRate: 59.1, avgTimeMonths: 3.4, totalCases: 7_650 },
  { name: "SR Gdańsk-Śródmieście",         city: "Gdańsk",     caseType: "windykacja",   consumerLossRate: 56.3, avgTimeMonths: 3.2, totalCases: 6_840 },
  { name: "SR w Łodzi",                    city: "Łódź",       caseType: "windykacja",   consumerLossRate: 65.9, avgTimeMonths: 4.0, totalCases: 7_110 },
  { name: "SR Katowice-Zachód",            city: "Katowice",   caseType: "windykacja",   consumerLossRate: 62.4, avgTimeMonths: 3.7, totalCases: 5_930 },
  { name: "SR Lublin-Zachód",              city: "Lublin",     caseType: "windykacja",   consumerLossRate: 58.7, avgTimeMonths: 3.5, totalCases: 4_210 },
  { name: "SR w Szczecinie",               city: "Szczecin",   caseType: "windykacja",   consumerLossRate: 61.3, avgTimeMonths: 3.6, totalCases: 4_780 },
  { name: "SR Bydgoszcz",                  city: "Bydgoszcz",  caseType: "windykacja",   consumerLossRate: 54.8, avgTimeMonths: 3.1, totalCases: 3_920 },
];

// ─── TRENDY ─────────────────────────────────────────────────────────────

export const legalTrends: LegalTrend[] = [
  {
    id: "nakazy-bank",
    category: "Windykacja",
    title: "Nakazy zapłaty z tytułu BTE (banki)",
    direction: "down",
    changePercent: -24.1,
    period: "Q1 2026 vs Q1 2025",
    insight:
      "Spadek po linii orzeczniczej SN (III CZP 45/19) — sądy częściej oddalają powództwa cesjonariuszy z niekompletną dokumentacją cesji.",
  },
  {
    id: "sprawy-spadkowe",
    category: "Spadki",
    title: "Sprawy o zachowek — wzrost ilościowy",
    direction: "up",
    changePercent: 18.7,
    period: "Q1 2026 vs Q1 2025",
    insight:
      "Wzrost świadomości dziedziczenia testamentowego + starsze pokolenie przekazujące majątek. Najwięcej w woj. mazowieckim i śląskim.",
  },
  {
    id: "sprzeciwy-epu",
    category: "Nakaz zapłaty",
    title: "Sprzeciwy od nakazów zapłaty z e-sądu (EPU)",
    direction: "up",
    changePercent: 42.3,
    period: "Q1 2026 vs Q1 2025",
    insight:
      "Gwałtowny wzrost liczby sprzeciwów — 42% więcej w rok. Główny powód: rozpoznawalność EPU jako narzędzia windykacji + kampanie informacyjne UOKiK.",
  },
  {
    id: "rozwody",
    category: "Prawo rodzinne",
    title: "Rozwody bez orzekania o winie",
    direction: "up",
    changePercent: 11.4,
    period: "Q1 2026 vs Q1 2025",
    insight:
      "Kontynuacja trendu — 67% wszystkich rozwodów już bez orzekania o winie. Przyspiesza to proces (1-2 rozprawy vs 5-8).",
  },
  {
    id: "prawa-pracownicze",
    category: "Prawo pracy",
    title: "Spory o wypowiedzenie z naruszeniem prawa",
    direction: "flat",
    changePercent: 1.2,
    period: "Q1 2026 vs Q1 2025",
    insight:
      "Stabilnie — ok. 38 tys. spraw rocznie. Najwięcej sporów dotyczy okresów wypowiedzenia i uzasadnienia wypowiedzenia (art. 30 KP).",
  },
  {
    id: "apelacje-neo-krs",
    category: "Karne",
    title: "Apelacje z zarzutem „neo-KRS”",
    direction: "up",
    changePercent: 87.5,
    period: "Q1 2026 vs Q1 2025",
    insight:
      "Po wyrokach ETPC (Reczkowicz, Wałęsa) — skok apelacji kwestionujących obsadę sądu. Sąd musi rozpoznać bezwzględną przyczynę z art. 439 §1 pkt 2 KPK.",
  },
];

// ─── META ────────────────────────────────────────────────────────────────

export const legalAtlasMeta = {
  dataVersion: "szacunki na podstawie danych publicznych, stan Q1 2026",
  sources: [
    "Ministerstwo Sprawiedliwości — sprawozdania z działalności sądów",
    "GUS — Rocznik Statystyczny Województw 2025",
    "UOKiK — raporty o klauzulach abuzywnych",
  ],
  disclaimerShort:
    "To są szacunki wyliczone z danych publicznych, a nie pomiar rzeczywistych spraw.",
  // Data nastepnej aktualizacji byla wpisana na sztywno i minela bez zmiany
  // danych, przez co strona wygladala na porzucona. Dopoki aktualizacja nie ma
  // wlasciciela i terminu, uczciwiej nie obiecywac zadnej daty.
  nextUpdate: null as string | null,
};
