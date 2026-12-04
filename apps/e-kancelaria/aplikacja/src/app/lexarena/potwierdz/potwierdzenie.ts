// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { WORKER_URL } from "@/lib/produkty";

export type WynikPotwierdzenia = "potwierdzona" | "nieprawidlowy" | "blad";

/** Potwierdzenie zapisu na listę LexArena przyciskiem (POST do Workera); otwarcie odsyłacza niczego nie zmienia. */
export async function potwierdzZapisListy(token: string, wywolaj: typeof fetch = fetch): Promise<WynikPotwierdzenia> {
  if (!/^[0-9a-f]{64}$/.test(token)) return "nieprawidlowy";
  try {
    const res = await wywolaj(`${WORKER_URL}/lexarena/lista/potwierdz`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (res.ok) return "potwierdzona";
    return res.status === 400 || res.status === 404 ? "nieprawidlowy" : "blad";
  } catch {
    return "blad";
  }
}
