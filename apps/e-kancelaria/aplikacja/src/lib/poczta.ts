// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createHmac } from "crypto";

/**
 * Wysyłka formularzy z witryny przez proxy do zaplecza.
 *
 * Witryna sama nie ma czym nadać poczty.
 * Wiadomość podpisujemy tym samym sekretem co zlecenia analizy i wysyłamy
 * tą samą drogą (proxy na danaco-server); nadaje ją engine.
 */
export async function wyslijFormularz(
  formularz: string,
  temat: string,
  pola: Record<string, string>,
): Promise<{ ok: boolean; kod?: string }> {
  const sekret = process.env.PROXY_SECRET;
  if (!sekret) return { ok: false, kod: "brak_sekretu" };

  const ladunek = JSON.stringify({ formularz, temat, pola });
  const znacznik = Math.floor(Date.now() / 1000).toString();
  const podpis = createHmac("sha256", sekret).update(`${znacznik}.${ladunek}`, "utf8").digest("hex");

  const przerwij = new AbortController();
  const zegar = setTimeout(() => przerwij.abort(), 55_000);
  try {
    const res = await fetch(`${process.env.PROXY_URL || "http://127.0.0.1:3100"}/poczta`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Worker-Timestamp": znacznik,
        "X-Worker-Signature": podpis,
      },
      body: ladunek,
      signal: przerwij.signal,
    });
    const dane = (await res.json().catch(() => ({}))) as { ok?: boolean; kod?: string };
    return { ok: res.ok && dane.ok === true, kod: dane.kod };
  } catch {
    return { ok: false, kod: "proxy_nieosiagalny" };
  } finally {
    clearTimeout(zegar);
  }
}
