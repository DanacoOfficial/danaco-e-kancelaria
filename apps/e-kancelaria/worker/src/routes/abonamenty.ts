// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import type { KontekstWykonania } from "../lib/ctx";
import { authenticate } from "../lib/auth";
import { abonamentMaDostep, okresAbonamentu, produkt, sqlRodziny, type Produkt, type RodzinaAbonamentu } from "../lib/produkty";
import { alertOperatora } from "../lib/alert-operatora";
import {
  kluczeKonta, kontoB2B, kontoZKlucza, nowyKluczKonta, obciazAnalize, saldoKredytow,
  uniewaznijKluczKonta, zwrocKredytyAnalizy,
} from "../lib/kredyty-b2b";
import { kredytyCzynnosci, ZAKRESY_ANALIZY, zakresAnalizy } from "../lib/przelicznik";
import { analyzeCase } from "./analyze";
import { VALID_CATEGORIES, zaslonMeta } from "./cases";
import { rownyStaly, zapiszRezygnacje } from "./produkty";

/**
 * Analizy poza kreatorem: w ramach abonamentu (Pakiet rodzinny, limit miesięczny) albo na kredyty konta B2B
 * (pakiety Starter, Professional, Enterprise; koszt według lib/przelicznik.ts). Panel konta i REST API z kluczem konta.
 */

const DOBA_MS = 24 * 60 * 60 * 1000;
const MAKS_POL_ODPOWIEDZI = 40;
const MAKS_ZNAKOW_POLA = 8000;
const MAKS_ZNAKOW_LACZNIE = 60_000;
const MIN_ZNAKOW_SPRAWY = 20;
// Abonament bez limitu (Pakiet rodzinny) nie jest blokowany; obsługa dostaje jednorazowy alert przy tym progu.
const PROG_ALERTU_BEZ_LIMITU = 100;

function json(dane: unknown, status = 200): Response {
  return new Response(JSON.stringify(dane), { status, headers: { "Content-Type": "application/json" } });
}

export interface WierszAbonamentu {
  id: string;
  zamowienie_id: string;
  user_id: string | null;
  email: string;
  produkt_id: string;
  status: string;
  limit_miesieczny: number | null;
  plan_analizy: string;
  okres_od: number;
  oplacony_do: number | null;
  stripe_subscription_id: string | null;
  rezygnacja_at: number | null;
  created_at: number;
}

const KOLUMNY = `id, zamowienie_id, user_id, email, produkt_id, status, limit_miesieczny, plan_analizy, okres_od,
  oplacony_do, stripe_subscription_id, rezygnacja_at, created_at`;

/** Dostęp w statusach aktywny, zalegly (tylko do terminu płatności, bez karencji) i rezygnacja (do końca okresu); wstrzymany nie daje dostępu. */
export function czyDostepny(a: Pick<WierszAbonamentu, "status" | "oplacony_do">, teraz: number): boolean {
  if (!abonamentMaDostep(a.status)) return false;
  if (a.status === "zalegly" && a.oplacony_do !== null && teraz > a.oplacony_do) return false;
  return !(a.status === "rezygnacja" && a.oplacony_do !== null && teraz > a.oplacony_do + DOBA_MS);
}

type Wywolujacy =
  | { rodzaj: "abonament"; abonament: WierszAbonamentu; produkt: Produkt }
  | { rodzaj: "kredyty"; userId: string; email: string };

/** Najnowszy abonament konta w danej rodzinie; plan konta nie jest abonamentem analiz i odwrotnie. */
export async function wierszPoUzytkowniku(
  env: Env, userId: string, rodzina: RodzinaAbonamentu = "analizy",
): Promise<WierszAbonamentu | null> {
  return env.DB.prepare(
    `SELECT ${KOLUMNY} FROM abonamenty WHERE user_id = ? AND ${sqlRodziny(rodzina)}
     ORDER BY (status = 'zakonczony'), created_at DESC LIMIT 1`,
  ).bind(userId).first<WierszAbonamentu>();
}

async function uzytkownikZSesji(request: Request, env: Env): Promise<{ id: string; email: string } | null> {
  const sesja = await authenticate(request, env.JWT_SECRET, env.DB);
  if (!sesja) return null;
  const konto = await env.DB.prepare("SELECT id, email FROM users WHERE id = ? AND email NOT LIKE '%@e-kancelaria.invalid'")
    .bind(sesja.sub).first<{ id: string; email: string }>();
  return konto ?? null;
}

/**
 * Klucz API (Authorization: Bearer ek_live_...) wskazuje konto B2B rozliczane kredytami. Sesja konta: abonament analiz,
 * jeśli konto go ma, inaczej kredyty konta B2B. null = brak uwierzytelnienia albo konto bez jednego i drugiego.
 */
async function wywolujacy(request: Request, env: Env): Promise<Wywolujacy | null> {
  const naglowek = request.headers.get("Authorization") || "";
  const klucz = naglowek.startsWith("Bearer ") ? naglowek.slice(7).trim() : "";
  if (klucz) {
    const konto = await kontoZKlucza(env, klucz);
    return konto ? { rodzaj: "kredyty", userId: konto.id, email: konto.email } : null;
  }
  const u = await uzytkownikZSesji(request, env);
  if (!u) return null;
  const a = await wierszPoUzytkowniku(env, u.id);
  const p = a ? produkt(a.produkt_id) : null;
  if (a && p && a.status !== "zakonczony") return { rodzaj: "abonament", abonament: a, produkt: p };
  if (await kontoB2B(env, u.id)) return { rodzaj: "kredyty", userId: u.id, email: u.email };
  return a && p ? { rodzaj: "abonament", abonament: a, produkt: p } : null;
}

async function zuzycie(env: Env, a: WierszAbonamentu, teraz: number) {
  const okres = okresAbonamentu(a.okres_od, teraz);
  const w = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM cases WHERE abonament_id = ? AND created_at >= ? AND created_at < ?",
  ).bind(a.id, okres.od, okres.do).first<{ n: number }>();
  const uzyte = w?.n ?? 0;
  return {
    okres, uzyte, limit: a.limit_miesieczny,
    pozostalo: a.limit_miesieczny === null ? null : Math.max(0, a.limit_miesieczny - uzyte),
  };
}

// ─── GET /abonament ─────────────────────────────────────────────────────

/** Stan abonamentu analiz i konta B2B (saldo kredytów, klucze API) zalogowanego konta. Bez przelicznika. */
export async function handleStanAbonamentu(request: Request, env: Env): Promise<Response> {
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Wymagane uwierzytelnienie" }, 401);
  const b2b = await kontoB2B(env, u.id)
    ? { kredyty: await saldoKredytow(env, u.id), klucze: await kluczeKonta(env, u.id), maksKluczy: null }
    : null;
  const a = await wierszPoUzytkowniku(env, u.id);
  const p = a ? produkt(a.produkt_id) : null;
  if (!a || !p) return json({ abonament: null, b2b });
  const teraz = Date.now();
  const z = await zuzycie(env, a, teraz);
  return json({
    abonament: {
      id: a.id, produkt: { id: p.id, nazwa: p.nazwa, zakres: p.zakres, api: false },
      status: a.status, dostep: czyDostepny(a, teraz), rezygnacjaAt: a.rezygnacja_at, oplaconyDo: a.oplacony_do,
      okres: z.okres, uzyte: z.uzyte, limit: z.limit, pozostalo: z.pozostalo, klucze: [],
    },
    b2b,
  });
}

// ─── Zakładanie analiz ──────────────────────────────────────────────────

interface DaneAnalizy {
  kategoria?: unknown;
  podtyp?: unknown;
  odpowiedzi?: unknown;
  opis?: unknown;
  zakres?: unknown;
}

function odpowiedziZDanych(d: DaneAnalizy): { odpowiedzi: Record<string, string> } | { blad: string } {
  const odpowiedzi: Record<string, string> = {};
  if (d.odpowiedzi && typeof d.odpowiedzi === "object" && !Array.isArray(d.odpowiedzi)) {
    const wpisy = Object.entries(d.odpowiedzi as Record<string, unknown>);
    if (wpisy.length > MAKS_POL_ODPOWIEDZI) return { blad: `Najwyżej ${MAKS_POL_ODPOWIEDZI} pól odpowiedzi.` };
    for (const [k, v] of wpisy) {
      if (typeof v !== "string" || !k || k.length > 80) return { blad: "Odpowiedzi muszą być tekstami z krótkimi nazwami pól." };
      if (v.length > MAKS_ZNAKOW_POLA) return { blad: `Pole „${k.slice(0, 40)}” jest zbyt długie (najwyżej ${MAKS_ZNAKOW_POLA} znaków).` };
      odpowiedzi[k] = v;
    }
  }
  if (typeof d.opis === "string" && d.opis.trim()) {
    if (d.opis.trim().length > MAKS_ZNAKOW_POLA) return { blad: `Opis jest zbyt długi (najwyżej ${MAKS_ZNAKOW_POLA} znaków).` };
    odpowiedzi.opis = d.opis.trim();
  }
  const lacznie = Object.values(odpowiedzi).reduce((s, v) => s + v.length, 0);
  if (lacznie < MIN_ZNAKOW_SPRAWY) return { blad: `Opisz sprawę (co najmniej ${MIN_ZNAKOW_SPRAWY} znaków).` };
  if (lacznie > MAKS_ZNAKOW_LACZNIE) return { blad: "Opis sprawy jest zbyt długi." };
  return { odpowiedzi };
}

function losowyToken(): string {
  const bajty = new Uint8Array(32);
  crypto.getRandomValues(bajty);
  return Array.from(bajty).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** POST /abonament/analiza i POST /v1/analizy — nowa analiza z limitu abonamentu albo na kredyty konta B2B. */
export async function handleNowaAnaliza(request: Request, env: Env, ctx: KontekstWykonania): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Wymagane uwierzytelnienie", kod: "brak_uwierzytelnienia" }, 401);
  const teraz = Date.now();
  if (w.rodzaj === "abonament" && !czyDostepny(w.abonament, teraz)) {
    return json({ error: "Abonament nie jest aktywny.", kod: "abonament_nieaktywny" }, 403);
  }

  let d: DaneAnalizy;
  try { d = await request.json() as DaneAnalizy; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const kategoria = String(d.kategoria ?? "");
  if (!VALID_CATEGORIES.includes(kategoria as typeof VALID_CATEGORIES[number])) {
    return json({ error: "Nieprawidłowa kategoria", kod: "zla_kategoria", kategorie: VALID_CATEGORIES }, 400);
  }
  const podtyp = d.podtyp === undefined || d.podtyp === null || d.podtyp === "" ? null : String(d.podtyp);
  if (podtyp !== null && !/^[a-z0-9][a-z0-9-]{0,59}$/.test(podtyp)) return json({ error: "Nieprawidłowy podtyp" }, 400);
  const dane = odpowiedziZDanych(d);
  if ("blad" in dane) return json({ error: dane.blad, kod: "zle_dane" }, 400);

  return w.rodzaj === "abonament"
    ? analizaZAbonamentu(env, ctx, w.abonament, kategoria, podtyp, dane.odpowiedzi, teraz)
    : analizaNaKredyty(env, ctx, w.userId, w.email, d.zakres, kategoria, podtyp, dane.odpowiedzi, teraz);
}

async function analizaZAbonamentu(
  env: Env, ctx: KontekstWykonania, a: WierszAbonamentu, kategoria: string, podtyp: string | null, odpowiedzi: Record<string, string>, teraz: number,
): Promise<Response> {
  const okres = okresAbonamentu(a.okres_od, teraz);
  const id = crypto.randomUUID();
  const token = losowyToken();
  // Jedno zapytanie sprawdza limit i zakłada sprawę, więc równoległe żądania nie przekroczą limitu.
  const wstawiona = await env.DB.prepare(
    `INSERT INTO cases (id, access_token, email, category, subtype, answers, file_keys, plan, addons, status,
                        user_id, abonament_id, platnosc, platnosc_at, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, ?, '[]', ?, '[]', 'paid', ?, ?, 'abonament', ?, ?, ?
     WHERE ? IS NULL OR (SELECT COUNT(*) FROM cases WHERE abonament_id = ? AND created_at >= ? AND created_at < ?) < ?`,
  ).bind(id, token, a.email, kategoria, podtyp, JSON.stringify(odpowiedzi), a.plan_analizy, a.user_id, a.id,
    teraz, teraz, teraz, a.limit_miesieczny, a.id, okres.od, okres.do, a.limit_miesieczny).run();
  if ((wstawiona.meta?.changes ?? 0) === 0) {
    return json({
      error: "Limit analiz w bieżącym okresie rozliczeniowym został wykorzystany.", kod: "limit_wyczerpany",
      limit: a.limit_miesieczny, okresDo: okres.do,
    }, 429);
  }
  ctx.waitUntil(analyzeCase(id, env));
  const z = await zuzycie(env, a, teraz);
  if (a.limit_miesieczny === null && z.uzyte === PROG_ALERTU_BEZ_LIMITU) {
    ctx.waitUntil(alertOperatora(env, "Abonament bez limitu: duże zużycie w okresie rozliczeniowym", {
      abonament: a.id, produkt: a.produkt_id, klient: a.email, analiz_w_okresie: z.uzyte, okres_do: new Date(z.okres.do).toISOString(),
    }));
  }
  return json({ caseId: id, accessToken: token, status: "paid", pozostalo: z.pozostalo, limit: z.limit });
}

/** Analiza na kredyty: najpierw obciążenie salda (warunkowe), potem sprawa; nieudany zapis sprawy zwraca kredyty. */
async function analizaNaKredyty(
  env: Env, ctx: KontekstWykonania, userId: string, email: string, zakresWejscia: unknown, kategoria: string, podtyp: string | null,
  odpowiedzi: Record<string, string>, teraz: number,
): Promise<Response> {
  const zakres = zakresAnalizy(zakresWejscia);
  if (!zakres) return json({ error: "Nieprawidłowy zakres analizy", kod: "zly_zakres", zakresy: Object.keys(ZAKRESY_ANALIZY) }, 400);
  const { czynnosc, plan } = ZAKRESY_ANALIZY[zakres];
  const id = crypto.randomUUID();
  if (!(await obciazAnalize(env, userId, id, kredytyCzynnosci(czynnosc), teraz))) {
    return json({
      error: "Za mało kredytów na tę analizę. Dokup pakiet kredytów B2B.", kod: "brak_kredytow",
      kredyty: await saldoKredytow(env, userId),
    }, 402);
  }
  const token = losowyToken();
  try {
    await env.DB.prepare(
      `INSERT INTO cases (id, access_token, email, category, subtype, answers, file_keys, plan, addons, status,
                          user_id, platnosc, platnosc_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, '[]', ?, '[]', 'paid', ?, 'kredyty', ?, ?, ?)`,
    ).bind(id, token, email, kategoria, podtyp, JSON.stringify(odpowiedzi), plan, userId, teraz, teraz, teraz).run();
  } catch (err) {
    await zwrocKredytyAnalizy(env, id);
    throw err;
  }
  ctx.waitUntil(analyzeCase(id, env));
  return json({ caseId: id, accessToken: token, status: "paid", zakres, kredyty: await saldoKredytow(env, userId) });
}

// ─── Lista i wynik analiz ───────────────────────────────────────────────

function warunekAnaliz(w: Wywolujacy): { sql: string; wartosc: string } {
  return w.rodzaj === "abonament"
    ? { sql: "abonament_id = ?", wartosc: w.abonament.id }
    : { sql: "user_id = ? AND platnosc = 'kredyty'", wartosc: w.userId };
}

/** GET /abonament/analizy i GET /v1/analizy — ostatnie analizy abonamentu albo konta B2B. */
export async function handleListaAnaliz(request: Request, env: Env): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Wymagane uwierzytelnienie", kod: "brak_uwierzytelnienia" }, 401);
  const { sql, wartosc } = warunekAnaliz(w);
  const wiersze = await env.DB.prepare(
    `SELECT id, category, subtype, plan, status, created_at, updated_at FROM cases
     WHERE ${sql} ORDER BY created_at DESC LIMIT 50`,
  ).bind(wartosc).all();
  return json({ analizy: wiersze.results ?? [] });
}

/** GET /abonament/analizy/:id i GET /v1/analizy/:id — stan i wynik analizy. */
export async function handleWynikAnalizy(id: string, request: Request, env: Env): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Wymagane uwierzytelnienie", kod: "brak_uwierzytelnienia" }, 401);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const { sql, wartosc } = warunekAnaliz(w);
  const s = await env.DB.prepare(`SELECT id, status, result, plan, category FROM cases WHERE id = ? AND ${sql}`)
    .bind(id, wartosc).first<{ id: string; status: string; result: string | null; plan: string; category: string }>();
  if (!s) return json({ error: "Nie znaleziono analizy" }, 404);
  if (s.status === "completed" && s.result) {
    return json({ caseId: s.id, status: "completed", result: zaslonMeta(JSON.parse(s.result)) });
  }
  return json({ caseId: s.id, status: s.status });
}

/** GET /v1/limity — saldo kredytów konta B2B albo limit i zużycie abonamentu w bieżącym okresie. */
export async function handleLimityApi(request: Request, env: Env): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Wymagane uwierzytelnienie", kod: "brak_uwierzytelnienia" }, 401);
  if (w.rodzaj === "kredyty") return json({ kredyty: await saldoKredytow(env, w.userId) });
  const z = await zuzycie(env, w.abonament, Date.now());
  return json({ produkt: w.produkt.nazwa, status: w.abonament.status, okres: z.okres, uzyte: z.uzyte, limit: z.limit, pozostalo: z.pozostalo });
}

// ─── Klucze API konta B2B ───────────────────────────────────────────────

/** POST /abonament/klucz — nowy klucz API konta B2B (jawna wartość tylko w tej odpowiedzi). */
export async function handleNowyKlucz(request: Request, env: Env): Promise<Response> {
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Wymagane uwierzytelnienie" }, 401);
  if (!(await kontoB2B(env, u.id))) {
    return json({ error: "Dostęp przez API obejmuje konta z pakietem kredytów B2B.", kod: "bez_api" }, 403);
  }
  let nazwa = "";
  try { nazwa = String(((await request.json()) as { nazwa?: unknown }).nazwa ?? "").trim().slice(0, 60); } catch { /* nazwa opcjonalna */ }
  const klucz = await nowyKluczKonta(env, u.id, nazwa);
  if (!klucz) return json({ error: "Nie udało się utworzyć klucza. Spróbuj ponownie.", kod: "klucz_niezapisany" }, 500);
  return json({ ...klucz, nazwa });
}

/** POST /abonament/klucz/uniewaznij — unieważnia klucz API zalogowanego konta. */
export async function handleUniewaznijKlucz(request: Request, env: Env): Promise<Response> {
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Wymagane uwierzytelnienie" }, 401);
  let id = "";
  try { id = String(((await request.json()) as { id?: unknown }).id ?? ""); } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  return (await uniewaznijKluczKonta(env, u.id, id)) ? json({ ok: true }) : json({ error: "Nie znaleziono klucza" }, 404);
}

// ─── Rezygnacja (witryna wykonuje ją w Stripe, Worker zapisuje stan) ────

async function abonamentDlaWitryny(request: Request, env: Env): Promise<WierszAbonamentu | Response> {
  const podany = request.headers.get("X-Worker-Secret") || "";
  if (!env.WORKER_SECRET || !rownyStaly(podany, env.WORKER_SECRET)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Wymagane uwierzytelnienie" }, 401);
  // ?rodzaj=konto wskazuje plan konta (rezygnacja z planu w panelu); bez parametru — abonament analiz.
  const rodzina: RodzinaAbonamentu = new URL(request.url).searchParams.get("rodzaj") === "konto" ? "konto" : "analizy";
  const a = await wierszPoUzytkowniku(env, u.id, rodzina);
  if (!a || !czyDostepny(a, Date.now())) {
    return json({ error: rodzina === "konto" ? "Brak aktywnego planu konta." : "Brak aktywnego abonamentu.", kod: "abonament_nieaktywny" }, 404);
  }
  return a;
}

/** GET /internal/abonament/stripe — identyfikator subskrypcji Stripe zalogowanego użytkownika (sesja + X-Worker-Secret). */
export async function handleSubskrypcjaStripe(request: Request, env: Env): Promise<Response> {
  const a = await abonamentDlaWitryny(request, env);
  if (a instanceof Response) return a;
  if (!a.stripe_subscription_id) return json({ error: "Abonament nie ma subskrypcji w Stripe.", kod: "bez_subskrypcji" }, 409);
  return json({ ok: true, abonamentId: a.id, subskrypcja: a.stripe_subscription_id, status: a.status });
}

/** POST /abonament/rezygnacja — zapis rezygnacji po jej przyjęciu przez Stripe (sesja + X-Worker-Secret). */
export async function handleRezygnacja(request: Request, env: Env): Promise<Response> {
  const a = await abonamentDlaWitryny(request, env);
  if (a instanceof Response) return a;
  let doKiedy: number | null = null;
  try {
    const sekundy = Number(((await request.json()) as { koniecOkresu?: unknown }).koniecOkresu);
    if (Number.isFinite(sekundy) && sekundy > 0) doKiedy = sekundy * 1000;
  } catch { /* data końca opcjonalna */ }
  const zapisano = await zapiszRezygnacje(env, a, doKiedy);
  return json({ ok: true, zapisano });
}
