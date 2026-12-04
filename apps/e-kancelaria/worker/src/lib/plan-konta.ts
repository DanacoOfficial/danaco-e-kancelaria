// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import { abonamentMaDostep, produkt, PRZESTRZEN_BEZPLATNA_B, sqlRodziny } from "./produkty";
import { czynnoscZapytania, kredytyCzynnosci, type RodzajKonta } from "./przelicznik";

/**
 * Plan konta klienta (bezpłatne, Podstawowe, Premium, Kancelaria): przestrzeń na pliki i tygodniowy
 * limit zapytań do wyszukiwarki AI bazy LEX. Plan płatny to abonament z rodziny „konto”
 * (tabela abonamenty, produkty konto-*); bez niego obowiązuje konto bezpłatne.
 */

const DOBA_MS = 24 * 60 * 60 * 1000;

export type SaldoKredytow = "kredyty" | "zapytania";

/** Koszt zapytania AI w jednostkach salda: kredyty według przelicznika, trasy i rodzaju konta; zapytanie jednorazowe po 1. */
export function kosztZapytania(saldo: SaldoKredytow, trasa?: string | null, konto: RodzajKonta = "prywatne"): number {
  return saldo === "kredyty" ? kredytyCzynnosci(czynnoscZapytania(trasa), konto) : 1;
}

export interface PlanKonta {
  id: string;
  nazwa: string;
  przestrzenB: number;
  zapytanAiTydzien: number;
}

export const PLAN_BEZPLATNY: PlanKonta = {
  id: "bezplatne", nazwa: "Konto bezpłatne", przestrzenB: PRZESTRZEN_BEZPLATNA_B, zapytanAiTydzien: 0,
};

export interface AbonamentKonta {
  id: string;
  produkt_id: string;
  status: string;
  oplacony_do: number | null;
  rezygnacja_at: number | null;
  okres_od: number;
}

export interface StanPlanu {
  plan: PlanKonta;
  abonament: AbonamentKonta | null;
  dostep: boolean;
  /** Plan przyznany przez Operatora (tabela konto_plany_przyznane): bez płatności i bez terminu. */
  przyznany: boolean;
}

interface PlanPrzyznany {
  produkt_id: string;
  zapytan_ai_tydzien: number | null;
}

/** Jak abonament analiz: rezygnacja do końca okresu (z dobą zapasu); zaległość bez karencji — dostęp ustaje w terminie płatności. */
function planDostepny(a: AbonamentKonta, teraz: number): boolean {
  if (!abonamentMaDostep(a.status)) return false;
  if (a.status === "zalegly" && a.oplacony_do !== null && teraz > a.oplacony_do) return false;
  return !(a.status === "rezygnacja" && a.oplacony_do !== null && teraz > a.oplacony_do + DOBA_MS);
}

/**
 * Plan konta użytkownika. Plan przyznany ma pierwszeństwo przed abonamentem: nie wygasa, nie zależy od płatności
 * i może mieć własny tygodniowy limit zapytań AI; nieznany produkt w przydziale jest pomijany.
 */
export async function planUzytkownika(env: Env, userId: string, teraz = Date.now()): Promise<StanPlanu> {
  const przydzial = await env.DB.prepare("SELECT produkt_id, zapytan_ai_tydzien FROM konto_plany_przyznane WHERE user_id = ?")
    .bind(userId).first<PlanPrzyznany>();
  const pp = przydzial ? produkt(przydzial.produkt_id) : null;
  if (pp?.konto) {
    const limit = przydzial!.zapytan_ai_tydzien;
    return {
      plan: {
        id: pp.id, nazwa: pp.nazwa, przestrzenB: pp.konto.przestrzenB,
        zapytanAiTydzien: Number.isInteger(limit) && (limit as number) >= 0 ? (limit as number) : pp.konto.zapytanAiTydzien,
      },
      abonament: null, dostep: true, przyznany: true,
    };
  }
  const a = await env.DB.prepare(
    `SELECT id, produkt_id, status, oplacony_do, rezygnacja_at, okres_od FROM abonamenty
     WHERE user_id = ? AND ${sqlRodziny("konto")}
     ORDER BY (status = 'zakonczony'), created_at DESC LIMIT 1`,
  ).bind(userId).first<AbonamentKonta>();
  const p = a ? produkt(a.produkt_id) : null;
  if (!a || !p?.konto) return { plan: PLAN_BEZPLATNY, abonament: a ?? null, dostep: false, przyznany: false };
  const dostep = planDostepny(a, teraz);
  if (!dostep) return { plan: PLAN_BEZPLATNY, abonament: a, dostep: false, przyznany: false };
  return {
    plan: { id: p.id, nazwa: p.nazwa, przestrzenB: p.konto.przestrzenB, zapytanAiTydzien: p.konto.zapytanAiTydzien },
    abonament: a,
    dostep: true,
    przyznany: false,
  };
}

// ─── Tydzień rozliczenia limitu zapytań AI ──────────────────────────────

const STREFA = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw", hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

/** Przesunięcie czasu polskiego względem UTC w danej chwili (ms): +1 h zimą, +2 h latem. */
function przesuniecieWarszawy(ms: number): number {
  const w = Object.fromEntries(STREFA.formatToParts(new Date(ms)).map((c) => [c.type, c.value]));
  const jakoUtc = Date.UTC(Number(w.year), Number(w.month) - 1, Number(w.day), Number(w.hour), Number(w.minute), Number(w.second));
  return jakoUtc - Math.floor(ms / 1000) * 1000;
}

/** Początek tygodnia limitu: poniedziałek 00:00 czasu polskiego, w ms UTC. */
export function poczatekTygodnia(teraz: number): number {
  const przes = przesuniecieWarszawy(teraz);
  const lokalnie = new Date(teraz + przes);
  const dzien = (lokalnie.getUTCDay() + 6) % 7;
  const polnoc = Date.UTC(lokalnie.getUTCFullYear(), lokalnie.getUTCMonth(), lokalnie.getUTCDate() - dzien);
  const wynik = polnoc - przes;
  const przesWPolnoc = przesuniecieWarszawy(wynik);
  return przesWPolnoc === przes ? wynik : polnoc - przesWPolnoc;
}

/** Początek następnego tygodnia limitu (odnowienie zapytań). */
export function koniecTygodnia(teraz: number): number {
  return poczatekTygodnia(poczatekTygodnia(teraz) + 8 * DOBA_MS);
}

// ─── Przestrzeń konta ───────────────────────────────────────────────────

/**
 * Bajty zajęte w przestrzeni konta: pliki, notatki i eksporty (także rezerwacje trwającego zapisu)
 * oraz analizy zachowane w przestrzeni (treść sprawy i jej dokumenty).
 */
export const SQL_ZAJETA_PRZESTRZEN = `(
  COALESCE((SELECT SUM(kp.rozmiar) FROM konto_pliki kp WHERE kp.user_id = ?), 0)
  + COALESCE((SELECT SUM(c.konto_bajty) FROM cases c WHERE c.user_id = ? AND c.konto_zachowane_at IS NOT NULL), 0)
)`;

export async function zajetaPrzestrzen(env: Env, userId: string): Promise<number> {
  const w = await env.DB.prepare(`SELECT ${SQL_ZAJETA_PRZESTRZEN} AS zajete`).bind(userId, userId).first<{ zajete: number }>();
  return Number(w?.zajete ?? 0);
}

/** Bajty treści sprawy liczone do przestrzeni: wynik, odpowiedzi, dane do pisma i dokumenty. */
export const SQL_BAJTY_SPRAWY = `(COALESCE(length(CAST(result AS BLOB)), 0) + COALESCE(length(CAST(answers AS BLOB)), 0)
  + COALESCE(length(CAST(dane_pisma AS BLOB)), 0) + COALESCE(file_bytes, 0))`;

/** Zachowanie analizy w przestrzeni: przez użytkownika w limicie planu, przez retencję (limitB null) bez limitu. */
export async function zachowajSprawe(
  env: Env, caseId: string, userId: string, limitB: number | null, teraz = Date.now(), automatycznie = false,
): Promise<boolean> {
  const w = await env.DB.prepare(
    `UPDATE cases SET konto_zachowane_at = ?, konto_bajty = ${SQL_BAJTY_SPRAWY}, konto_zwolniona_at = NULL
     WHERE id = ? AND user_id = ? AND status = 'completed' AND result IS NOT NULL AND konto_zachowane_at IS NULL
       ${automatycznie ? "AND konto_zwolniona_at IS NULL" : ""}
       ${limitB === null ? "" : `AND ${SQL_ZAJETA_PRZESTRZEN} + ${SQL_BAJTY_SPRAWY} <= ?`}`,
  ).bind(...(limitB === null ? [teraz, caseId, userId] : [teraz, caseId, userId, userId, userId, limitB])).run();
  return (w.meta?.changes ?? 0) > 0;
}

export interface AbonamentPlanuKonta extends AbonamentKonta {
  zakonczono_at: number | null;
  updated_at: number;
}

/** Koniec dostępu planu konta (przy zaległości: termin płatności), od którego biegnie 30-dniowy termin usunięcia zawartości przestrzeni. */
export function koniecPlanu(a: AbonamentPlanuKonta): number {
  const oplacony = a.oplacony_do ?? a.okres_od;
  // Zaległość i wstrzymanie (brak opłaty w terminie): dostęp ustaje w terminie płatności (`oplacony_do`), a 30 dni
  // na wznowienie liczy się od tego dnia — ostatnia gałąź poniżej (Regulamin § 8d ust. 8).
  if (a.status === "rezygnacja") return oplacony + DOBA_MS;
  if (a.status === "zakonczony") return a.zakonczono_at ?? a.oplacony_do ?? a.updated_at;
  return a.oplacony_do ?? a.updated_at;
}

/** Plan konta, który przestał być opłacany: abonament i koniec dostępu; null, gdy plan trwa albo go nie było. */
export async function planWygasly(env: Env, userId: string, teraz = Date.now()): Promise<{ abonament: AbonamentPlanuKonta; koniec: number } | null> {
  const stan = await planUzytkownika(env, userId, teraz);
  if (stan.dostep || stan.przyznany || !stan.abonament) return null;
  const a = await env.DB.prepare(
    "SELECT id, produkt_id, status, oplacony_do, rezygnacja_at, okres_od, zakonczono_at, updated_at FROM abonamenty WHERE id = ?",
  ).bind(stan.abonament.id).first<AbonamentPlanuKonta>();
  return a ? { abonament: a, koniec: koniecPlanu(a) } : null;
}

// ─── Saldo kredytów i zużycie limitu ────────────────────────────────────

export async function saldo(env: Env, userId: string, rodzaj: SaldoKredytow): Promise<number> {
  const w = await env.DB.prepare("SELECT COALESCE(SUM(zmiana), 0) AS s FROM kredyty_ruchy WHERE user_id = ? AND saldo = ?")
    .bind(userId, rodzaj).first<{ s: number }>();
  return Number(w?.s ?? 0);
}

export async function zuzycieTygodnia(env: Env, userId: string, teraz: number): Promise<number> {
  const w = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM lex_ai_zapytania
     WHERE user_id = ? AND zrodlo = 'limit' AND zwrocono_at IS NULL AND created_at >= ?`,
  ).bind(userId, poczatekTygodnia(teraz)).first<{ n: number }>();
  return Number(w?.n ?? 0);
}

export type ZrodloZapytania = "limit" | SaldoKredytow;

/**
 * Zużycie jednego zapytania AI: najpierw limit tygodniowy planu, potem zapytania jednorazowe, na końcu kredyty.
 * Każdy krok to jedno zapytanie SQL ze sprawdzeniem warunku, więc równoległe żądania nie przekroczą limitu ani salda.
 */
export async function zuzyjZapytanie(
  env: Env, userId: string, plan: PlanKonta, trasa: string, teraz = Date.now(), konto: RodzajKonta = "prywatne",
): Promise<{ id: string; zrodlo: ZrodloZapytania } | null> {
  const id = crypto.randomUUID();
  if (plan.zapytanAiTydzien > 0) {
    const w = await env.DB.prepare(
      `INSERT INTO lex_ai_zapytania (id, user_id, zrodlo, trasa, created_at)
       SELECT ?, ?, 'limit', ?, ?
       WHERE (SELECT COUNT(*) FROM lex_ai_zapytania WHERE user_id = ? AND zrodlo = 'limit'
              AND zwrocono_at IS NULL AND created_at >= ?) < ?`,
    ).bind(id, userId, trasa, teraz, userId, poczatekTygodnia(teraz), plan.zapytanAiTydzien).run();
    if ((w.meta?.changes ?? 0) > 0) return { id, zrodlo: "limit" };
  }
  for (const rodzaj of ["zapytania", "kredyty"] as const) {
    const koszt = kosztZapytania(rodzaj, trasa, konto);
    const w = await env.DB.prepare(
      `INSERT INTO kredyty_ruchy (id, user_id, saldo, zmiana, powod, zapytanie_id, created_at)
       SELECT ?, ?, ?, ?, 'zapytanie', ?, ?
       WHERE (SELECT COALESCE(SUM(zmiana), 0) FROM kredyty_ruchy WHERE user_id = ? AND saldo = ?) >= ?`,
    ).bind(crypto.randomUUID(), userId, rodzaj, -koszt, id, teraz, userId, rodzaj, koszt).run();
    if ((w.meta?.changes ?? 0) > 0) {
      await env.DB.prepare("INSERT INTO lex_ai_zapytania (id, user_id, zrodlo, trasa, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(id, userId, rodzaj, trasa, teraz).run();
      return { id, zrodlo: rodzaj };
    }
  }
  return null;
}

/** Zwrot zapytania, na które asystent nie odpowiedział: raz, wyłącznie właścicielowi i w ciągu godziny. */
export async function zwrocZapytanie(env: Env, userId: string, id: string, teraz = Date.now()): Promise<boolean> {
  const z = await env.DB.prepare(
    `UPDATE lex_ai_zapytania SET zwrocono_at = ?
     WHERE id = ? AND user_id = ? AND zwrocono_at IS NULL AND created_at > ?
     RETURNING zrodlo`,
  ).bind(teraz, id, userId, teraz - 60 * 60 * 1000).first<{ zrodlo: ZrodloZapytania }>();
  if (!z) return false;
  if (z.zrodlo !== "limit") {
    // Zwrot w wysokości faktycznego obciążenia, nawet jeśli przelicznik zmienił się od zapytania.
    await env.DB.prepare(
      `INSERT INTO kredyty_ruchy (id, user_id, saldo, zmiana, powod, zapytanie_id, created_at)
       SELECT ?, user_id, saldo, -zmiana, 'zwrot_zapytania', zapytanie_id, ?
       FROM kredyty_ruchy WHERE zapytanie_id = ? AND user_id = ? AND powod = 'zapytanie' LIMIT 1`,
    ).bind(crypto.randomUUID(), teraz, id, userId).run();
  }
  return true;
}
