/**
 * Case Strength Meter — scoring na podstawie odpowiedzi w formularzu.
 * Ocenia "siłę sprawy" od 0-100 na podstawie kompletności danych.
 */

interface StrengthResult {
  score: number; // 0-100
  level: "strong" | "medium" | "weak";
  label: string;
  tips: string[];
}

/** Czysta funkcja oceny — testowana bezpośrednio, bez reguł hooków. */
export function computeCaseStrength(
  answers: Record<string, string>,
  fileCount: number,
  subtypeId: string | null,
): StrengthResult {
  let score = 0;
  const tips: string[] = [];

  // Bazowe punkty za odpowiedzi
  const answerCount = Object.values(answers).filter((v) => v.trim().length > 0).length;
  score += Math.min(answerCount * 10, 40); // max 40 pkt za odpowiedzi

  // Bonus za szczegółowy opis (textarea > 100 znaków)
  const opisLength = answers["opis"]?.length ?? 0;
  if (opisLength > 200) score += 15;
  else if (opisLength > 100) score += 10;
  else if (opisLength > 30) score += 5;
  else tips.push("Rozbuduj opis sytuacji — im więcej szczegółów, tym lepsza analiza");

  // Bonus za dokumenty
  if (fileCount >= 3) score += 20;
  else if (fileCount >= 1) score += 10;
  else tips.push("Wgraj dokumenty — znacząco poprawiają jakość analizy");

  // Bonus za kwotę (jeśli podano)
  if (answers["kwota"] || answers["kwota-egz"] || answers["wartosc"] || answers["wps"]) {
    score += 10;
  } else {
    tips.push("Podaj kwotę sporu, jeśli ją znasz");
  }

  // Bonus za sygnaturę
  if (answers["sygnatura"] || answers["sygnatura-km"]) {
    score += 5;
  }

  // Cap at 100
  score = Math.min(score, 100);

  const level = score >= 70 ? "strong" : score >= 40 ? "medium" : "weak";
  const label = level === "strong" ? "Mocna pozycja" : level === "medium" ? "Dobra podstawa" : "Wymaga uzupełnienia";

  return { score, level, label, tips };
}

export function useCaseStrength(
  answers: Record<string, string>,
  fileCount: number,
  subtypeId: string | null,
): StrengthResult {
  return computeCaseStrength(answers, fileCount, subtypeId);
}
