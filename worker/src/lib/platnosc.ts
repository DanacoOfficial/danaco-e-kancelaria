/** Sprawa opłacona: sesja Stripe przypięta, płatność nie jest oczekująca, nieudana ani zwrócona. */
export const SQL_OPLACONA =
  "(stripe_session_id IS NOT NULL AND stripe_session_id != '' AND COALESCE(platnosc, 'oplacona') NOT IN ('oczekuje', 'nieudana', 'zwrocona'))";

/** Licznik opłaconych spraw konta; `idKonta` to wyrażenie SQL (np. "users.id"). */
export function sqlLicznikOplaconych(idKonta: string): string {
  return `(SELECT COUNT(*) FROM cases WHERE user_id = ${idKonta} AND ${SQL_OPLACONA})`;
}

export function sprawaOplacona(sprawa: { stripe_session_id?: string | null; platnosc?: string | null }): boolean {
  const sesja = sprawa.stripe_session_id;
  if (!sesja) return false;
  return !["oczekuje", "nieudana", "zwrocona"].includes(sprawa.platnosc ?? "oplacona");
}
