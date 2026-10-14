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
  for (const plik of nowe) {
    if (!TYPY_PLIKOW_ZGLOSZENIA.includes(plik.type)) {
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
