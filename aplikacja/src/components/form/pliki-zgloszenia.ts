/** Limity dokumentów sprawy — te same co w Workerze (`worker/src/lib/pliki.ts`, POST /files). */
export const TYPY_PLIKOW_ZGLOSZENIA = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
export const ROZSZERZENIA_PLIKOW_ZGLOSZENIA = ".pdf,.jpg,.jpeg,.png,.doc,.docx";
export const MAKS_ROZMIAR_PLIKU = 20 * 1024 * 1024;
export const MAKS_ROZMIAR_LACZNIE = 60 * 1024 * 1024;
export const MAKS_PLIKOW = 10;

export interface WynikWyboruPlikow {
  przyjete: File[];
  bledy: string[];
}

/**
 * Dzieli nowe pliki na przyjęte i odrzucone według limitów Workera, z uwzględnieniem
 * plików już dołączonych do zgłoszenia. Komunikat błędu wskazuje plik i przyczynę.
 */
export function wybierzPlikiZgloszenia(
  dolaczone: readonly { size: number }[],
  nowe: Iterable<File>,
): WynikWyboruPlikow {
  const przyjete: File[] = [];
  const bledy: string[] = [];
  let liczba = dolaczone.length;
  let rozmiar = dolaczone.reduce((suma, plik) => suma + plik.size, 0);
  for (const plik of nowe) {
    if (!TYPY_PLIKOW_ZGLOSZENIA.includes(plik.type)) {
      bledy.push(`Nieobsługiwany format: ${plik.name}`);
      continue;
    }
    if (plik.size > MAKS_ROZMIAR_PLIKU) {
      bledy.push(`Plik za duży (max 20 MB): ${plik.name}`);
      continue;
    }
    if (liczba >= MAKS_PLIKOW) {
      bledy.push(`Maksymalnie ${MAKS_PLIKOW} plików`);
      break;
    }
    if (rozmiar + plik.size > MAKS_ROZMIAR_LACZNIE) {
      bledy.push(`Łączny rozmiar plików przekroczyłby 60 MB: ${plik.name}`);
      continue;
    }
    przyjete.push(plik);
    liczba++;
    rozmiar += plik.size;
  }
  return { przyjete, bledy };
}
