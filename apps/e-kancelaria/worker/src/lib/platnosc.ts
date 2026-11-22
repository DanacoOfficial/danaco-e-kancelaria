// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/** Sprawa opłacona w Stripe (płatność niezwrócona) albo zlecona z abonamentu lub na kredyty konta B2B. */
export const SQL_OPLACONA =
  "((stripe_session_id IS NOT NULL AND stripe_session_id != '' AND COALESCE(platnosc, 'oplacona') NOT IN ('oczekuje', 'nieudana', 'zwrocona', 'do_wyjasnienia')) OR platnosc IN ('abonament', 'kredyty'))";

/** `idKonta` to wyrażenie SQL, np. "users.id". */
export function sqlLicznikOplaconych(idKonta: string): string {
  return `(SELECT COUNT(*) FROM cases WHERE user_id = ${idKonta} AND ${SQL_OPLACONA})`;
}

export function sprawaOplacona(sprawa: { stripe_session_id?: string | null; platnosc?: string | null }): boolean {
  if (sprawa.platnosc === "abonament" || sprawa.platnosc === "kredyty") return true;
  const sesja = sprawa.stripe_session_id;
  if (!sesja) return false;
  return !["oczekuje", "nieudana", "zwrocona", "do_wyjasnienia"].includes(sprawa.platnosc ?? "oplacona");
}
