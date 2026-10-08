// Plany konta klienta i pakiety kredytów wyszukiwarki AI, jak na stronie planów w panelu.
// Identyfikatory, przestrzeń, limity i ceny muszą zgadzać się z katalogiem Workera
// (worker/src/lib/produkty.ts); zgodność pilnuje test plany-konta.test.ts.
// Ceny planów są cenami netto za miesiąc (decyzja właściciela z 08.10.2026); Worker dolicza VAT.

export interface PlanKontaNaStronie {
  id: "bezplatne" | "konto-podstawowe" | "konto-premium" | "konto-kancelaria";
  nazwa: string;
  przestrzenMb: number;
  zapytanAiTydzien: number;
  /** Cena netto za miesiąc w groszach; 0 = konto bezpłatne. */
  nettoMiesiecznieGr: number;
  /** Okres płatności w miesiącach: Konto Podstawowe wyłącznie rocznie, Premium i Kancelaria miesięcznie. */
  okresMiesiecy: 1 | 12 | null;
  cechy: string[];
}

export const PLANY_KONTA: readonly PlanKontaNaStronie[] = [
  {
    id: "bezplatne", nazwa: "Konto bezpłatne", przestrzenMb: 20, zapytanAiTydzien: 0, nettoMiesiecznieGr: 0, okresMiesiecy: null,
    cechy: [
      "Przestrzeń na pliki 20 MB", "Repozytorium bazy LEX bez opłat", "Wyszukiwarka AI w ramach dokupionych zapytań i kredytów",
      "Zamówienia, analizy i pisma w jednym miejscu",
    ],
  },
  {
    id: "konto-podstawowe", nazwa: "Konto Podstawowe", przestrzenMb: 50, zapytanAiTydzien: 3, nettoMiesiecznieGr: 1_500, okresMiesiecy: 12,
    cechy: ["Przestrzeń na pliki 50 MB", "3 zapytania tygodniowo do wyszukiwarki AI bazy LEX", "Repozytorium bazy LEX bez opłat"],
  },
  {
    id: "konto-premium", nazwa: "Konto Premium", przestrzenMb: 250, zapytanAiTydzien: 10, nettoMiesiecznieGr: 4_900, okresMiesiecy: 1,
    cechy: ["Przestrzeń na pliki 250 MB", "10 zapytań tygodniowo do wyszukiwarki AI bazy LEX", "Repozytorium bazy LEX bez opłat"],
  },
  {
    id: "konto-kancelaria", nazwa: "Konto Kancelaria", przestrzenMb: 1024, zapytanAiTydzien: 40, nettoMiesiecznieGr: 25_900, okresMiesiecy: 1,
    cechy: ["Przestrzeń na pliki 1 GB", "40 zapytań tygodniowo do wyszukiwarki AI bazy LEX", "Repozytorium bazy LEX i wyszukiwarka AI"],
  },
];

export interface PakietKredytow {
  id: "kredyty-zapytanie" | "kredyty-100" | "kredyty-200";
  nazwa: string;
  cenaGr: number;
  opis: string;
}

export const PAKIETY_KREDYTOW: readonly PakietKredytow[] = [
  { id: "kredyty-zapytanie", nazwa: "Zapytanie jednorazowe", cenaGr: 500, opis: "1 zapytanie do wyszukiwarki AI bazy LEX" },
  { id: "kredyty-100", nazwa: "100 kredytów AI", cenaGr: 2_500, opis: "100 kredytów do wyszukiwarki AI bazy LEX" },
  { id: "kredyty-200", nazwa: "200 kredytów AI", cenaGr: 5_000, opis: "200 kredytów do wyszukiwarki AI bazy LEX" },
];

/** Opis ceny planu na stronie: netto miesięcznie, a dla płatności rocznej także kwota roczna. */
export function opisCenyPlanu(p: PlanKontaNaStronie): string {
  if (!p.nettoMiesiecznieGr) return "0 zł";
  const zl = (gr: number) => (gr % 100 === 0 ? String(gr / 100) : (gr / 100).toFixed(2).replace(".", ","));
  const miesiecznie = `${zl(p.nettoMiesiecznieGr)} zł netto / miesiąc`;
  return p.okresMiesiecy === 12
    ? `${miesiecznie}, płatne rocznie: ${zl(p.nettoMiesiecznieGr * 12)} zł netto / rok`
    : miesiecznie;
}
