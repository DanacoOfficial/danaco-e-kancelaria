// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import { sha256Hex } from "./auth";
import { saldo } from "./plan-konta";
import { nowyKluczApi, WZORZEC_KLUCZA_API } from "./produkty";

// Konto B2B: analizy, pisma i REST API rozliczane kredytami konta (cennik B2B kredytowy z 08.10.2026).

/** Konto, które opłaciło pakiet kredytów B2B (Starter, Professional albo Enterprise). */
export async function kontoB2B(env: Env, userId: string): Promise<boolean> {
  const w = await env.DB.prepare(
    `SELECT 1 AS jest FROM zamowienia_produktow
     WHERE user_id = ? AND produkt_id LIKE 'b2b-%' AND status = 'oplacone' LIMIT 1`,
  ).bind(userId).first<{ jest: number }>();
  return !!w;
}

export async function saldoKredytow(env: Env, userId: string): Promise<number> {
  return Math.max(0, await saldo(env, userId, "kredyty"));
}

/** Obciążenie konta kosztem analizy; jedno zapytanie sprawdza saldo i zapisuje ruch, więc saldo nie zejdzie poniżej zera. */
export async function obciazAnalize(env: Env, userId: string, caseId: string, kredyty: number, teraz: number): Promise<boolean> {
  const w = await env.DB.prepare(
    `INSERT INTO kredyty_ruchy (id, user_id, saldo, zmiana, powod, zapytanie_id, created_at)
     SELECT ?, ?, 'kredyty', ?, 'analiza', ?, ?
     WHERE (SELECT COALESCE(SUM(zmiana), 0) FROM kredyty_ruchy WHERE user_id = ? AND saldo = 'kredyty') >= ?`,
  ).bind(crypto.randomUUID(), userId, -kredyty, caseId, teraz, userId, kredyty).run();
  return (w.meta?.changes ?? 0) > 0;
}

/** Zwrot kredytów analizy, która się nie udała: w wysokości obciążenia i najwyżej raz (unikalny indeks). */
export async function zwrocKredytyAnalizy(env: Env, caseId: string, teraz = Date.now()): Promise<boolean> {
  const w = await env.DB.prepare(
    `INSERT OR IGNORE INTO kredyty_ruchy (id, user_id, saldo, zmiana, powod, zapytanie_id, created_at)
     SELECT ?, user_id, saldo, -zmiana, 'zwrot_analizy', zapytanie_id, ?
     FROM kredyty_ruchy WHERE zapytanie_id = ? AND powod = 'analiza' LIMIT 1`,
  ).bind(crypto.randomUUID(), teraz, caseId).run();
  return (w.meta?.changes ?? 0) > 0;
}

export interface KontoKlucza {
  id: string;
  email: string;
}

/** Konto po kluczu API z nagłówka; klucz unieważniony albo konto bez pakietu B2B nie daje dostępu. */
export async function kontoZKlucza(env: Env, klucz: string): Promise<KontoKlucza | null> {
  if (!WZORZEC_KLUCZA_API.test(klucz)) return null;
  const w = await env.DB.prepare(
    `SELECT k.id AS klucz_id, u.id, u.email FROM konto_klucze_api k JOIN users u ON u.id = k.user_id
     WHERE k.skrot = ? AND k.uniewazniono_at IS NULL AND u.email NOT LIKE '%@e-kancelaria.invalid'`,
  ).bind(await sha256Hex(klucz)).first<{ klucz_id: string; id: string; email: string }>();
  if (!w || !(await kontoB2B(env, w.id))) return null;
  await env.DB.prepare("UPDATE konto_klucze_api SET uzyto_at = ? WHERE id = ?").bind(Date.now(), w.klucz_id).run();
  return { id: w.id, email: w.email };
}

export async function kluczeKonta(env: Env, userId: string): Promise<unknown[]> {
  const w = await env.DB.prepare(
    `SELECT id, prefiks, nazwa, created_at, uzyto_at FROM konto_klucze_api
     WHERE user_id = ? AND uniewazniono_at IS NULL ORDER BY created_at DESC`,
  ).bind(userId).all();
  return w.results ?? [];
}

/** Nowy klucz konta. Liczby kluczy nie ograniczamy (rejestr § 14 pkt 1). */
export async function nowyKluczKonta(
  env: Env, userId: string, nazwa: string,
): Promise<{ id: string; klucz: string; prefiks: string } | null> {
  const { jawny, prefiks } = nowyKluczApi();
  const id = crypto.randomUUID();
  const w = await env.DB.prepare(
    `INSERT INTO konto_klucze_api (id, user_id, prefiks, skrot, nazwa, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).bind(id, userId, prefiks, await sha256Hex(jawny), nazwa || null, Date.now()).run();
  return (w.meta?.changes ?? 0) > 0 ? { id, klucz: jawny, prefiks } : null;
}

export async function uniewaznijKluczKonta(env: Env, userId: string, id: string): Promise<boolean> {
  const w = await env.DB.prepare(
    "UPDATE konto_klucze_api SET uniewazniono_at = ? WHERE id = ? AND user_id = ? AND uniewazniono_at IS NULL",
  ).bind(Date.now(), id, userId).run();
  return (w.meta?.changes ?? 0) > 0;
}
