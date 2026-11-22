// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { createHash, randomBytes } from "node:crypto";

/** Klucz z parametrów sesji i dnia UTC: to samo żądanie tego dnia dostaje tę samą sesję Stripe (PŁ-01). */
export function kluczIdempotencji(rodzaj: "sprawa" | "produkt", parametry: URLSearchParams, teraz = Date.now()): string {
  const dzien = new Date(teraz).toISOString().slice(0, 10);
  // expires_at zmienia się z każdym żądaniem – bez niego ten sam zakup daje ten sam klucz.
  const stale = new URLSearchParams(parametry);
  stale.delete("expires_at");
  const skrot = createHash("sha256").update(`${dzien}\n${stale.toString()}`).digest("hex").slice(0, 48);
  return `ek-${rodzaj}-${skrot}`;
}

export interface SesjaStripe {
  url?: string | null;
  status?: string;
  error?: { message: string };
}

/** Sesja pod kluczem; zamknięta sesja z pamięci Stripe (bez adresu zapłaty) daje jedną nową z kluczem ponowienia. */
export async function sesjaKasy(
  sekret: string, parametry: URLSearchParams, klucz: string,
): Promise<{ ok: boolean; sesja: SesjaStripe }> {
  const wyslij = async (kluczZadania: string) => {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sekret}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": kluczZadania,
      },
      body: parametry.toString(),
    });
    return { ok: res.ok, sesja: (await res.json().catch(() => ({}))) as SesjaStripe };
  };
  const pierwsza = await wyslij(klucz);
  if (!pierwsza.ok || (pierwsza.sesja.url && (pierwsza.sesja.status ?? "open") === "open")) return pierwsza;
  return wyslij(`${klucz}-ponowienie-${randomBytes(8).toString("hex")}`);
}
