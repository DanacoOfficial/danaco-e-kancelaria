// „inne” przyjmują Worker (VALID_CATEGORIES) i engine: brak wyboru kategorii nie blokuje zakupu.
export const DEFAULT_CATEGORY = "inne";

export function kategoriaSprawy(categoryId: string | null | undefined): string {
  return categoryId || DEFAULT_CATEGORY;
}

export function krokStartowy(zapisany: number | undefined, kategoriaZAdresu: string | null, liczbaKrokow: number): number {
  if (zapisany && zapisany > 0) return Math.min(zapisany, liczbaKrokow - 1);
  return kategoriaZAdresu ? 1 : 0;
}
