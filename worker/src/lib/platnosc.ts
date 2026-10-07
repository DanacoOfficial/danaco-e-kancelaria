/**
 * Co uznajemy za opłaconą sprawę: sesja Stripe przypięta do sprawy, a płatność nie jest
 * oczekująca (metody z opóźnionym rozliczeniem), nieudana ani zwrócona w całości.
 * Sprawy z migracji wstecznej mają platnosc = NULL i liczą się jako opłacone, jeśli mają
 * sesję. Jedna definicja dla listy spraw, licznika konta, wykazu administracji i ponowień.
 */
export const SQL_OPLACONA =
  "(stripe_session_id IS NOT NULL AND stripe_session_id != '' AND COALESCE(platnosc, 'oplacona') NOT IN ('oczekuje', 'nieudana', 'zwrocona'))";

/** Licznik opłaconych spraw konta; `idKonta` to wyrażenie SQL z identyfikatorem konta (np. "users.id" albo "?"). */
export function sqlLicznikOplaconych(idKonta: string): string {
  return `(SELECT COUNT(*) FROM cases WHERE user_id = ${idKonta} AND ${SQL_OPLACONA})`;
}

export function sprawaOplacona(sprawa: { stripe_session_id?: string | null; platnosc?: string | null }): boolean {
  const sesja = sprawa.stripe_session_id;
  if (!sesja) return false;
  return !["oczekuje", "nieudana", "zwrocona"].includes(sprawa.platnosc ?? "oplacona");
}
