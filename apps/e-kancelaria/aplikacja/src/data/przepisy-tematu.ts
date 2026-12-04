// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Przepisy właściwe dla rodzaju sprawy — do linkowania ze stron tematycznych.
 *
 * Powód powstania: strefa /przepisy (74 adresy) nie miała ani jednego odsyłacza
 * spoza siebie. Google docierał tam tylko z mapy witryny, więc strony nie
 * dostawały żadnej wagi z linkowania wewnętrznego. Przy okazji to realna
 * pomoc dla czytelnika — z opisu sprawy prowadzi wprost do brzmienia przepisu.
 *
 * Dobór ręczny, po jednym-trzech przepisach na temat. Wyłącznie artykuły
 * faktycznie obecne w AKTY_PRZEPISOW — inaczej powstałby martwy odsyłacz.
 */

export interface PrzepisTematu {
  akt: string;      // slug aktu w /przepisy
  numer: string;    // numer artykułu bez prefiksu
  skrot: string;    // KC, KPC, …
  opis: string;     // po co czytelnik ma tam kliknąć
}

export const PRZEPISY_TEMATU: Record<string, PrzepisTematu[]> = {
  rozwod: [
    { akt: "kodeks-rodzinny-i-opiekunczy", numer: "56", skrot: "KRO", opis: "przesłanki rozwodu — trwały i zupełny rozkład pożycia" },
    { akt: "kodeks-rodzinny-i-opiekunczy", numer: "58", skrot: "KRO", opis: "co sąd rozstrzyga w wyroku rozwodowym" },
    { akt: "kodeks-rodzinny-i-opiekunczy", numer: "23", skrot: "KRO", opis: "obowiązki małżonków" },
  ],
  alimenty: [
    { akt: "kodeks-rodzinny-i-opiekunczy", numer: "133", skrot: "KRO", opis: "obowiązek alimentacyjny wobec dziecka" },
    { akt: "kodeks-rodzinny-i-opiekunczy", numer: "135", skrot: "KRO", opis: "od czego zależy wysokość alimentów" },
    { akt: "kodeks-rodzinny-i-opiekunczy", numer: "138", skrot: "KRO", opis: "zmiana wysokości alimentów" },
  ],
  "nakaz-zaplaty": [
    { akt: "kodeks-postepowania-cywilnego", numer: "480(2)", skrot: "KPC", opis: "termin na zaskarżenie nakazu zapłaty" },
    { akt: "kodeks-postepowania-cywilnego", numer: "505", skrot: "KPC", opis: "sprzeciw od nakazu zapłaty w postępowaniu upominawczym" },
    { akt: "kodeks-postepowania-cywilnego", numer: "499", skrot: "KPC", opis: "kiedy sąd nie wyda nakazu" },
  ],
  windykacja: [
    { akt: "kodeks-cywilny", numer: "118", skrot: "KC", opis: "terminy przedawnienia roszczeń" },
    { akt: "kodeks-cywilny", numer: "123", skrot: "KC", opis: "co przerywa bieg przedawnienia" },
    { akt: "kodeks-cywilny", numer: "509", skrot: "KC", opis: "przelew wierzytelności — sprzedaż długu" },
  ],
  "prawo-pracy": [
    { akt: "kodeks-pracy", numer: "30", skrot: "KP", opis: "rozwiązanie umowy o pracę" },
    { akt: "kodeks-pracy", numer: "36", skrot: "KP", opis: "okresy wypowiedzenia" },
    { akt: "kodeks-pracy", numer: "52", skrot: "KP", opis: "zwolnienie dyscyplinarne" },
  ],
  spadki: [
    { akt: "kodeks-cywilny", numer: "922", skrot: "KC", opis: "czym jest spadek" },
    { akt: "kodeks-cywilny", numer: "991", skrot: "KC", opis: "zachowek" },
    { akt: "kodeks-cywilny", numer: "888", skrot: "KC", opis: "darowizna" },
  ],
  "pisma-procesowe": [
    { akt: "kodeks-postepowania-cywilnego", numer: "126", skrot: "KPC", opis: "wymogi formalne pisma procesowego" },
    { akt: "kodeks-postepowania-cywilnego", numer: "187", skrot: "KPC", opis: "co musi zawierać pozew" },
    { akt: "kodeks-postepowania-cywilnego", numer: "232", skrot: "KPC", opis: "ciężar dowodu" },
  ],
};

export function przepisyDlaTematu(slug: string): PrzepisTematu[] {
  return PRZEPISY_TEMATU[slug] ?? [];
}
