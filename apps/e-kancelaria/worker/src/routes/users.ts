// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Trasy konta (JWT w ciasteczku): /users/me, /cases, /profil, /newsletter, /unsubscribe-newsletter,
 * /eksport (RODO art. 15 i 20), /usun (RODO art. 17).
 */

import { Env } from "../index";
import { authenticate, clearSessionCookie } from "../lib/auth";
import { eksportProduktow, instrukcjeUsunieciaProduktow, STATUSY_TRWAJACE, trwajaceSubskrypcje } from "./produkty";
import { SQL_OPLACONA, sqlLicznikOplaconych } from "../lib/platnosc";
import { DOMENA_USUNIETYCH } from "../lib/konto";
import { kluczePlikow, plikiSprawy } from "../lib/pliki";
import { OKRESY_DNI } from "../lib/retencja";

const DOBA_MS = 24 * 60 * 60 * 1000;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function requireAuth(request: Request, env: Env) {
  const payload = await authenticate(request, env.JWT_SECRET, env.DB);
  if (!payload) return null;
  // Zapis aktywności jest zarazem kontrolą konta: usunięte (zanonimizowane) konto
  // nie przechodzi, choć jego JWT jest jeszcze ważny.
  const wynik = await env.DB
    .prepare("UPDATE users SET last_active_at = ? WHERE id = ? AND email NOT LIKE ?")
    .bind(Date.now(), payload.sub, `%${DOMENA_USUNIETYCH}`)
    .run();
  if ((wynik.meta?.changes ?? 0) === 0) return null;
  return payload;
}

// ─── GET /users/me ─────────────────────────────────────────────────────
export async function handleMe(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);

  const user = await env.DB
    .prepare(
      `SELECT id, email, email_verified_at, newsletter_opt_in_at, newsletter_unsubscribed_at,
              ${sqlLicznikOplaconych("users.id")} AS paid_cases_count, last_active_at, created_at, rola,
              imie_nazwisko, telefon, firma, nip, adres, kod_pocztowy, miejscowosc
       FROM users WHERE id = ?`,
    )
    .bind(auth.sub)
    .first<{
      id: string;
      email: string;
      email_verified_at: number | null;
      newsletter_opt_in_at: number | null;
      newsletter_unsubscribed_at: number | null;
      paid_cases_count: number;
      last_active_at: number | null;
      created_at: number;
      rola: string;
      imie_nazwisko: string | null;
      telefon: string | null;
      firma: string | null;
      nip: string | null;
      adres: string | null;
      kod_pocztowy: string | null;
      miejscowosc: string | null;
    }>();

  if (!user) return jsonResponse({ error: "Nie znaleziono konta" }, 404);

  return jsonResponse({
    id: user.id,
    email: user.email,
    // Rola rozstrzyga o dostepie do administracji. Wykaz adresow w zmiennej
    // srodowiskowej zostaje wylacznie jako rozruch, do czasu az kazde konto
    // administracyjne bedzie mialo wpis w bazie.
    rola: user.rola ?? "klient",
    emailVerified: !!user.email_verified_at,
    newsletter: {
      subscribed: !!(user.newsletter_opt_in_at && !user.newsletter_unsubscribed_at),
      subscribedAt: user.newsletter_opt_in_at,
      unsubscribedAt: user.newsletter_unsubscribed_at,
    },
    paidCasesCount: user.paid_cases_count,
    lastActiveAt: user.last_active_at,
    createdAt: user.created_at,
    profil: {
      imie_nazwisko: user.imie_nazwisko,
      telefon: user.telefon,
      firma: user.firma,
      nip: user.nip,
      adres: user.adres,
      kod_pocztowy: user.kod_pocztowy,
      miejscowosc: user.miejscowosc,
    },
  });
}

export async function handleUserCases(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);

  const { results } = await env.DB
    .prepare(
      `SELECT id, category, subtype, plan, status, created_at, updated_at,
              ${SQL_OPLACONA} AS oplacona, konto_zachowane_at, konto_bajty, konto_zwolniona_at,
              result IS NOT NULL AS tresc,
              CASE WHEN json_valid(result) THEN COALESCE(json_type(result, '$.pismo') = 'object', 0) ELSE 0 END AS ma_pismo
       FROM cases WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`,
    )
    .bind(auth.sub)
    .all<{
      id: string;
      category: string;
      subtype: string | null;
      plan: string;
      status: string;
      created_at: number;
      updated_at: number;
      oplacona: number;
      konto_zachowane_at: number | null;
      konto_bajty: number;
      konto_zwolniona_at: number | null;
      tresc: number;
      ma_pismo: number;
    }>();

  // Zakończoną analizę konta retencja zachowuje w przestrzeni konta; treść analizy zwolnionej przez użytkownika
  // znika po 30 dniach od ostatniej zmiany (Polityka prywatności § 9 ust. 2 lit. h i m).
  return jsonResponse({
    cases: results.map(({ konto_zwolniona_at, ...c }) => ({
      ...c,
      oplacona: !!c.oplacona,
      tresc: !!c.tresc,
      ma_pismo: !!c.ma_pismo,
      w_przestrzeni: !!c.konto_zachowane_at,
      tresc_usuwana_po: c.konto_zachowane_at || !c.tresc || (c.status === "completed" && konto_zwolniona_at == null)
        ? null
        : c.updated_at + OKRESY_DNI.trescSprawy * DOBA_MS,
    })),
  });
}

// ─── POST /users/me/unsubscribe-newsletter ────────────────────────────
export async function handleUnsubscribeNewsletter(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);

  await env.DB
    .prepare("UPDATE users SET newsletter_unsubscribed_at = ? WHERE id = ?")
    .bind(Date.now(), auth.sub)
    .run();

  return jsonResponse({ ok: true });
}

// ─── POST /newsletter/unsubscribe — publiczny (z linku w mailu, idempotent)
export async function handlePublicUnsubscribe(request: Request, env: Env): Promise<Response> {
  let input: { userId?: string };
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Nieprawidłowy format danych (JSON)" }, 400);
  }

  const userId = (input.userId || "").trim();
  // UUID v4 format sanity check
  if (!userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return jsonResponse({ error: "Nieprawidłowy identyfikator" }, 400);
  }

  const user = await env.DB
    .prepare("SELECT id FROM users WHERE id = ?")
    .bind(userId)
    .first<{ id: string }>();

  // Idempotent — nie ujawniamy czy user istnieje (enumeracja)
  if (user) {
    await env.DB
      .prepare("UPDATE users SET newsletter_unsubscribed_at = ? WHERE id = ?")
      .bind(Date.now(), userId)
      .run();
  }

  return jsonResponse({ ok: true });
}


// ─── PATCH /users/me/profil ────────────────────────────────────────────
// Dane profilowe: podpowiadane w formularzu zgłoszenia i używane do faktury.
// Świadomie osobno od tożsamości logowania — e-mail zmienia się tylko przez
// ponowne uwierzytelnienie, nie przez formularz profilu.
const POLA_PROFILU = [
  "imie_nazwisko", "telefon", "firma", "nip",
  "adres", "kod_pocztowy", "miejscowosc",
] as const;

const LIMITY: Record<string, number> = {
  imie_nazwisko: 120, telefon: 30, firma: 200, nip: 20,
  adres: 200, kod_pocztowy: 12, miejscowosc: 100,
};

export async function handleProfilZapis(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);

  let input: Record<string, unknown>;
  try {
    input = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Nieprawidłowy format danych (JSON)" }, 400);
  }

  const kolumny: string[] = [];
  const wartosci: (string | null)[] = [];
  for (const pole of POLA_PROFILU) {
    if (!(pole in input)) continue;
    const surowa = input[pole];
    if (surowa !== null && typeof surowa !== "string") {
      return jsonResponse({ error: `Pole ${pole} musi być tekstem` }, 400);
    }
    // Znaki sterujące wycinamy: dane trafiają do komparycji pisma i faktury.
    const wartosc = surowa === null ? null
      : String(surowa).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, LIMITY[pole]);
    kolumny.push(`${pole} = ?`);
    wartosci.push(wartosc || null);
  }

  if (!kolumny.length) return jsonResponse({ error: "Brak pól do zapisania" }, 400);

  // Pole bez cyfr („abc”) też jest błędne, a nie puste.
  const nipPodany = typeof input.nip === "string" && input.nip.trim() !== "";
  const nip = typeof input.nip === "string" ? input.nip.replace(/[^0-9]/g, "") : "";
  if (nipPodany && nip.length !== 10) {
    return jsonResponse({ error: "NIP musi mieć 10 cyfr" }, 400);
  }

  kolumny.push("profil_zaktualizowany_at = ?");
  wartosci.push(String(Date.now()));

  await env.DB
    .prepare(`UPDATE users SET ${kolumny.join(", ")} WHERE id = ?`)
    .bind(...wartosci, auth.sub)
    .run();

  return jsonResponse({ ok: true });
}

// ─── POST /users/me/newsletter ─────────────────────────────────────────
export async function handleNewsletter(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);

  let input: { wlaczony?: boolean };
  try {
    input = (await request.json()) as { wlaczony?: boolean };
  } catch {
    return jsonResponse({ error: "Nieprawidłowy format danych (JSON)" }, 400);
  }
  const teraz = Date.now();
  if (input.wlaczony === true) {
    await env.DB
      .prepare("UPDATE users SET newsletter_opt_in_at = ?, newsletter_unsubscribed_at = NULL WHERE id = ?")
      .bind(teraz, auth.sub).run();
  } else {
    await env.DB
      .prepare("UPDATE users SET newsletter_unsubscribed_at = ? WHERE id = ?")
      .bind(teraz, auth.sub).run();
  }
  return jsonResponse({ ok: true, wlaczony: input.wlaczony === true });
}

// ─── GET /users/me/eksport ─────────────────────────────────────────────
// RODO art. 15 i 20: kopia danych w postaci nadającej się do odczytu maszynowego.
export async function handleEksport(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);

  const user = await env.DB
    .prepare("SELECT * FROM users WHERE id = ?")
    .bind(auth.sub).first<Record<string, unknown>>();
  if (!user) return jsonResponse({ error: "Nie znaleziono konta" }, 404);

  // Ten sam zakres spraw co przy usunięciu konta: przypisane do konta i złożone z jego adresu (DANE-05-04).
  const adres = String(user.email ?? "").trim().toLowerCase();
  const sprawy = await env.DB
    .prepare(`SELECT id, category, subtype, plan, status, answers, result, dane_pisma, file_keys, created_at, updated_at
              FROM cases WHERE user_id = ? OR lower(email) = ? ORDER BY created_at DESC`)
    .bind(auth.sub, adres).all<Record<string, unknown>>();
  const wykazSpraw: Array<Record<string, unknown>> = [];
  for (const sprawa of sprawy.results ?? []) {
    const { file_keys: klucze, ...reszta } = sprawa;
    // Dokumenty klienta: wykaz z nazwą, typem i rozmiarem; treść zostaje w magazynie plików.
    const pliki = kluczePlikow(klucze).length ? await plikiSprawy(String(sprawa.id), klucze, env) : [];
    wykazSpraw.push({ ...reszta, pliki: pliki.map(({ nazwa, typ, rozmiar, opis }) => ({ nazwa, typ, rozmiar, ...(opis ? { opis } : {}) })) });
  }
  const identyfikatory = JSON.stringify(wykazSpraw.map((s) => String(s.id)));
  const konsultacje = await env.DB
    .prepare(`SELECT case_id, status, terminy_klienta, termin, forma, kontakt, uwagi, dostep_do, odpowiedz_do, created_at, updated_at
              FROM konsultacje WHERE case_id IN (SELECT value FROM json_each(?)) ORDER BY created_at DESC`)
    .bind(identyfikatory).all<Record<string, unknown>>();

  const zPrzestrzeni = async (sql: string) => (await env.DB.prepare(sql).bind(auth.sub).all()).results ?? [];
  const dane = {
    wygenerowano: new Date().toISOString(),
    zrodlo: "e-kancelaria.app",
    konto: user,
    sprawy: wykazSpraw,
    konsultacje: konsultacje.results ?? [],
    produkty: await eksportProduktow(env, auth.sub, adres),
    // Treść plików przestrzeni pobiera się w panelu konta; eksport zawiera ich wykaz.
    przestrzen_konta: await zPrzestrzeni(
      "SELECT id, rodzaj, nazwa, typ, rozmiar, zrodlo, created_at, updated_at FROM konto_pliki WHERE user_id = ? AND status = 'gotowy' ORDER BY created_at"),
    kredyty: await zPrzestrzeni("SELECT saldo, zmiana, powod, zamowienie_id, created_at FROM kredyty_ruchy WHERE user_id = ? ORDER BY created_at"),
    zapytania_ai: await zPrzestrzeni("SELECT zrodlo, trasa, created_at, zwrocono_at FROM lex_ai_zapytania WHERE user_id = ? ORDER BY created_at"),
  };
  return new Response(JSON.stringify(dane, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="e-kancelaria-moje-dane.json"`,
    },
  });
}

// ─── POST /users/me/usun ───────────────────────────────────────────────
// RODO art. 17. Sprawy zostają jako dokumentacja rozliczeniowa (identyfikator,
// pakiet, stan płatności, sesja Stripe, daty, zgody), ale bez adresu, odpowiedzi,
// wyniku, danych do pisma (strony, PESEL, sygnatura) i plików R2. Usuwane są też wpisy przypomnień, dziennika poczty i odsyłaczy.
export async function handleUsunKonto(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth) return jsonResponse({ error: "Wymagane zalogowanie" }, 401);
  // Formularz HTML nie wyśle JSON-u bez zapytania wstępnego CORS, które obce pochodzenie odrzuca (SEC-01).
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
    return jsonResponse({ error: "Wymagane żądanie JSON" }, 415);
  }

  const konto = await env.DB
    .prepare("SELECT email FROM users WHERE id = ?")
    .bind(auth.sub)
    .first<{ email: string }>();
  if (!konto) return jsonResponse({ error: "Nie znaleziono konta" }, 404);
  const adres = konto.email.trim().toLowerCase();
  // Aktywny plan albo abonament nie blokuje usunięcia konta (rejestr § 13.2 pkt 1): usuwamy od razu, ale najpierw
  // anulujemy subskrypcje w Stripe. Gdy anulowanie się nie uda, konto zostaje nietknięte, żeby nie została
  // płacąca subskrypcja bez konta.
  const subskrypcje = [...new Set((await trwajaceSubskrypcje(env, auth.sub, adres))
    .map((a) => a.subskrypcja).filter((s): s is string => !!s))];
  if (subskrypcje.length && !(await anulujSubskrypcjeWWitrynie(env, subskrypcje))) {
    return jsonResponse({
      error: "Nie udało się anulować subskrypcji w systemie płatności, więc konto nie zostało usunięte. Spróbuj ponownie albo napisz na support@e-kancelaria.app.",
      kod: "anulowanie_subskrypcji_nieudane",
    }, 502);
  }

  const teraz = Date.now();
  const pseudonim = `usuniete-${auth.sub.slice(0, 8)}${DOMENA_USUNIETYCH}`;

  const sprawy = await env.DB
    .prepare("SELECT id FROM cases WHERE user_id = ? OR lower(email) = ?")
    .bind(auth.sub, adres)
    .all<{ id: string }>();
  const identyfikatory = (sprawy.results ?? []).map((w) => w.id);

  // Pliki najpierw: po anonimizacji wiersza nie byłoby już wiadomo, czyje są.
  let plikiUsuniete = 0;
  for (const id of identyfikatory) {
    plikiUsuniete += await usunPlikiSprawy(env, id);
  }
  // Przestrzeń konta (pliki, notatki, eksporty z bazy LEX): wszystkie obiekty pod prefiksem konta,
  // także po przerwanym zapisie (wpis „rezerwacja” istnieje, dopóki nie usunie go retencja).
  const maPrzestrzen = await env.DB.prepare("SELECT 1 AS jest FROM konto_pliki WHERE user_id = ? LIMIT 1").bind(auth.sub).first();
  if (maPrzestrzen) plikiUsuniete += await usunPrefiks(env, `konto/${auth.sub}/`);

  // Kopie treści spraw poza tabelą cases: konsultacja (adres, kontakt, uwagi) i wyniki biegów engine (DANE-05-01).
  const listaSpraw = JSON.stringify(identyfikatory);
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE konsultacje SET email = ?, terminy_klienta = NULL, kontakt = NULL, uwagi = NULL, updated_at = ?
       WHERE case_id IN (SELECT value FROM json_each(?))`,
    ).bind(pseudonim, teraz, listaSpraw),
    env.DB.prepare("UPDATE analizy_cli SET wynik = NULL WHERE case_id IN (SELECT value FROM json_each(?))").bind(listaSpraw),
    env.DB.prepare(
      `UPDATE cases SET email = ?, answers = '{}', result = NULL, file_keys = '[]',
              dane_pisma = NULL, dane_pisma_at = NULL, konto_zachowane_at = NULL, konto_bajty = 0,
              access_token = NULL, user_id = NULL, updated_at = ?
       WHERE user_id = ? OR lower(email) = ?`,
    ).bind(pseudonim, teraz, auth.sub, adres),
    // Niewykorzystane kredyty i zapytania przepadają z usunięciem konta (Regulamin § 8d); dowód zakupu zostaje w zamówieniu.
    env.DB.prepare("DELETE FROM konto_pliki WHERE user_id = ?").bind(auth.sub),
    env.DB.prepare("DELETE FROM kredyty_ruchy WHERE user_id = ?").bind(auth.sub),
    env.DB.prepare("DELETE FROM konto_klucze_api WHERE user_id = ?").bind(auth.sub),
    env.DB.prepare("DELETE FROM lex_ai_zapytania WHERE user_id = ?").bind(auth.sub),
    env.DB.prepare("DELETE FROM konto_plany_przyznane WHERE user_id = ?").bind(auth.sub),
    env.DB.prepare("DELETE FROM magic_links WHERE email = ? OR user_id = ?").bind(adres, auth.sub),
    env.DB.prepare("DELETE FROM abandonment WHERE email = ?").bind(adres),
    env.DB.prepare("DELETE FROM poczta_dziennik WHERE adres = ?").bind(adres),
    // Subskrypcje są już anulowane w Stripe; zamykamy je też lokalnie, zanim anonimizacja odetnie je od konta
    // (webhook subscription.deleted nie wyśle wtedy wiadomości na adres pseudonimu).
    env.DB.prepare(
      `UPDATE abonamenty SET status = 'zakonczony', zakonczono_at = ?, updated_at = ?
       WHERE (user_id = ? OR lower(email) = ?) AND status IN ${STATUSY_TRWAJACE}`,
    ).bind(teraz, teraz, auth.sub, adres),
    ...instrukcjeUsunieciaProduktow(env, auth.sub, adres, pseudonim, teraz),
    env.DB.prepare(
      `UPDATE users SET email = ?, imie_nazwisko = NULL, telefon = NULL, firma = NULL,
       nip = NULL, adres = NULL, kod_pocztowy = NULL, miejscowosc = NULL, stripe_customer_id = NULL,
       newsletter_unsubscribed_at = ?, profil_zaktualizowany_at = ? WHERE id = ?`,
    ).bind(pseudonim, teraz, teraz, auth.sub),
  ]);

  const dokumentyPdf = await usunDokumentyPdfWWitrynie(env, identyfikatory);

  return new Response(JSON.stringify({ ok: true, sprawy: identyfikatory.length, pliki: plikiUsuniete, dokumenty_pdf: dokumentyPdf }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearSessionCookie(),
    },
  });
}

/**
 * Prosi witrynę (jedyne miejsce z kluczem Stripe) o natychmiastowe anulowanie subskrypcji konta.
 * true = każda subskrypcja anulowana albo już nieistniejąca; false = nie wolno usuwać konta.
 */
async function anulujSubskrypcjeWWitrynie(env: Env, subskrypcje: string[]): Promise<boolean> {
  if (!env.WORKER_SECRET) return false;
  const baza = env.FRONTEND_URL || "https://e-kancelaria.app";
  try {
    const odp = await fetch(`${baza}/api/stripe/anuluj-subskrypcje`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Worker-Secret": env.WORKER_SECRET, Origin: "https://e-kancelaria.app" },
      body: JSON.stringify({ subskrypcje }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!odp.ok) console.error(`Anulowanie subskrypcji przy usunięciu konta: odpowiedź ${odp.status}`);
    return odp.ok;
  } catch (e) {
    console.error("Anulowanie subskrypcji przy usunięciu konta:", e);
    return false;
  }
}

/**
 * PDF-y pisma i raportu (z adresem i PESEL klienta) leżą w pamięci witryny, do której D1 i R2 nie sięgają:
 * prosimy witrynę o ich usunięcie. Błąd nie cofa anonimizacji; pamięć witryny i tak wygasza pliki po 30 dniach.
 */
async function usunDokumentyPdfWWitrynie(env: Env, identyfikatory: string[]): Promise<boolean> {
  if (!identyfikatory.length) return true;
  if (!env.WORKER_SECRET) return false;
  const baza = env.FRONTEND_URL || "https://e-kancelaria.app";
  let wszystkie = true;
  for (let i = 0; i < identyfikatory.length; i += 200) {
    try {
      const odp = await fetch(`${baza}/api/dokumenty/usun`, {
        method: "POST",
        // Origin wymaga kontrola CSRF witryny dla każdego żądania POST do /api; właściwe uwierzytelnienie to sekret.
        headers: { "Content-Type": "application/json", "X-Worker-Secret": env.WORKER_SECRET, Origin: "https://e-kancelaria.app" },
        body: JSON.stringify({ ids: identyfikatory.slice(i, i + 200) }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!odp.ok) {
        console.error(`Usunięcie PDF-ów w witrynie: odpowiedź ${odp.status}`);
        wszystkie = false;
      }
    } catch (e) {
      console.error("Usunięcie PDF-ów w witrynie:", e);
      wszystkie = false;
    }
  }
  return wszystkie;
}

async function usunPlikiSprawy(env: Env, caseId: string): Promise<number> {
  return usunPrefiks(env, `${caseId}/`);
}

async function usunPrefiks(env: Env, prefiks: string): Promise<number> {
  let usuniete = 0;
  let kursor: string | undefined;
  do {
    const lista = await env.FILES.list({ prefix: prefiks, cursor: kursor });
    const klucze = lista.objects.map((o) => o.key);
    if (klucze.length) {
      await env.FILES.delete(klucze);
      usuniete += klucze.length;
    }
    kursor = lista.truncated ? lista.cursor : undefined;
  } while (kursor);
  return usuniete;
}
