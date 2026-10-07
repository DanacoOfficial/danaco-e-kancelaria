import type { Env } from "../index";

/** Domena adresów kont usuniętych (RODO art. 17): usuniete-<id>@e-kancelaria.invalid. */
export const DOMENA_USUNIETYCH = "@e-kancelaria.invalid";

/**
 * Konto istnieje i nie zostało usunięte. Sesja JWT żyje 7 dni, więc po usunięciu konta
 * na innym urządzeniu pozostaje formalnie ważna — każda trasa, która coś z nią robi,
 * sprawdza to w bazie.
 */
export async function kontoAktywne(env: Env, idKonta: string): Promise<boolean> {
  const wiersz = await env.DB
    .prepare("SELECT 1 AS ok FROM users WHERE id = ? AND email NOT LIKE ?")
    .bind(idKonta, `%${DOMENA_USUNIETYCH}`)
    .first();
  return !!wiersz;
}
