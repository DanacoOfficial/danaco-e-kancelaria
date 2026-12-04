// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
