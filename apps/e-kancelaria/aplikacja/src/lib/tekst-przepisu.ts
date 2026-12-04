// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Oczyszczenie brzmienia przepisu z bazy Danaco LEX na warstwie prezentacji (SEO-N3).
// Tekst w bazie pochodzi z PDF Dziennika Ustaw: numery przypisów („§ 1.101)”), treść przypisów,
// nagłówki stron („Dziennik Ustaw – 25 – Poz. 468”), nagłówki następnej jednostki („DZIAŁ VI”)
// i twarde łamania wierszy. Brzmienie przepisu zostaje bez zmian; czyszczenie u źródła należy do projektu LEX.

const CYFRY_GORNE = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const naGorne = (cyfry: string) => [...cyfry].map((c) => CYFRY_GORNE[Number(c)]).join("");

const NAGLOWEK_STRONY = /^\s*Dziennik Ustaw\s+–\s*\d+\s*–\s+Poz\.\s*\d+\s*$/;
const TRESC_PRZYPISU = /^\s*\d{1,3}\)\s+(Wejdzie w życie|W brzmieniu ustalonym|Dodan[yae]|Uchylon[yae]|Zmienion[yae]|Ze zmianą|Utraci moc)/;
const NAGLOWEK_JEDNOSTKI = /^\s*(DZIAŁ|Dział|ROZDZIAŁ|Rozdział|Oddział|ODDZIAŁ|TYTUŁ|Tytuł|KSIĘGA|Księga)\s+[IVXLC\d]+[a-z]*\s*$/;
const ZNACZNIK_PRZYPISU = /((?:§|Art\.)\s?\d+[a-z]*(?:\[\d+\])?\.)\d{1,3}\)/g;
const POCZATEK_WIERSZA = /^(§\s*\d|Art\.\s*\d|\d+[a-z]*(?:\[\d+\])?\)|[a-z]\)|[–-]\s)/;
// Wiersz zakończony znakiem interpunkcyjnym kończy człon; łamanie w środku zdania nie ma go na końcu.
const KONIEC_CZLONU = /[,;:.]$/;

export function oczyscTekstPrzepisu(tekst: string | null | undefined): string {
  if (!tekst) return "";
  const wiersze = tekst
    .replace(/\f/g, "\n")
    .split("\n")
    .filter((w) => !NAGLOWEK_STRONY.test(w) && !TRESC_PRZYPISU.test(w));

  const koniec = wiersze.findIndex((w, i) => i > 0 && NAGLOWEK_JEDNOSTKI.test(w));
  const tresc = koniec > 0 ? wiersze.slice(0, koniec) : wiersze;

  const scalone: string[] = [];
  for (const surowy of tresc) {
    const w = surowy.trim().replace(/\s{2,}/g, " ");
    if (!w) continue;
    if (scalone.length === 0 || POCZATEK_WIERSZA.test(w) || KONIEC_CZLONU.test(scalone[scalone.length - 1])) scalone.push(w);
    else scalone[scalone.length - 1] += ` ${w}`;
  }

  return scalone
    .join("\n")
    .replace(ZNACZNIK_PRZYPISU, "$1")
    .replace(/(\d)\[(\d+)\]/g, (_, przed: string, indeks: string) => przed + naGorne(indeks));
}
