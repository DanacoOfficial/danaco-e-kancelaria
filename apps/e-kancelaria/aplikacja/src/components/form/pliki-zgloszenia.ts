// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/** Ograniczenia dokumentów sprawy — te same co w Workerze (`worker/src/lib/pliki.ts`, POST /files): format i 20 MB na plik. */
export const TYPY_PLIKOW_ZGLOSZENIA = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];
export const ROZSZERZENIA_PLIKOW_ZGLOSZENIA = ".pdf,.jpg,.jpeg,.png,.doc,.docx,.txt";
export const MAKS_ROZMIAR_PLIKU = 20 * 1024 * 1024;

const TYPY_WG_ROZSZERZENIA: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
};

/** Typ pliku: z przeglądarki, a gdy ta go nie podaje (type ""), z rozszerzenia z ROZSZERZENIA_PLIKOW_ZGLOSZENIA. */
export function typPlikuZgloszenia(plik: Pick<File, "name" | "type">): string {
  if (plik.type !== "") return plik.type;
  const rozszerzenie = plik.name.includes(".") ? plik.name.split(".").pop()!.toLowerCase() : "";
  return ROZSZERZENIA_PLIKOW_ZGLOSZENIA.split(",").includes(`.${rozszerzenie}`)
    ? TYPY_WG_ROZSZERZENIA[rozszerzenie] ?? ""
    : "";
}

export interface WynikWyboruPlikow {
  przyjete: File[];
  bledy: string[];
}

/**
 * Dzieli nowe pliki na przyjęte i odrzucone według limitów Workera, z uwzględnieniem
 * plików już dołączonych do zgłoszenia. Komunikat błędu wskazuje plik i przyczynę.
 */
export function wybierzPlikiZgloszenia(
  _dolaczone: readonly { size: number }[],
  nowe: Iterable<File>,
): WynikWyboruPlikow {
  const przyjete: File[] = [];
  const bledy: string[] = [];
  for (const wybrany of nowe) {
    const typ = typPlikuZgloszenia(wybrany);
    // Worker wymaga typu w FormData: plik bez typu dostaje go z rozszerzenia.
    const plik = typ !== wybrany.type && typ !== ""
      ? new File([wybrany], wybrany.name, { type: typ, lastModified: wybrany.lastModified })
      : wybrany;
    if (!TYPY_PLIKOW_ZGLOSZENIA.includes(typ)) {
      bledy.push(`Nieobsługiwany format: ${plik.name}`);
      continue;
    }
    if (plik.size > MAKS_ROZMIAR_PLIKU) {
      bledy.push(`Plik za duży (max 20 MB): ${plik.name}`);
      continue;
    }
    przyjete.push(plik);
  }
  return { przyjete, bledy };
}
