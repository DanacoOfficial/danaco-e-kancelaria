import type { Env } from "../index";

export const DOMENA_USUNIETYCH = "@e-kancelaria.invalid";

/** Konto istnieje i nie zostało usunięte; JWT usuniętego konta żyje jeszcze do 7 dni. */
export async function kontoAktywne(env: Env, idKonta: string): Promise<boolean> {
  const wiersz = await env.DB
    .prepare("SELECT 1 AS ok FROM users WHERE id = ? AND email NOT LIKE ?")
    .bind(idKonta, `%${DOMENA_USUNIETYCH}`)
    .first();
  return !!wiersz;
}
