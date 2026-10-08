import type { Env } from "../index";
import { authenticate, sha256Hex } from "../lib/auth";
import {
  abonamentMaDostep, nowyKluczApi, okresAbonamentu, produkt, sqlRodziny, WZORZEC_KLUCZA_API, type Produkt,
  type RodzinaAbonamentu,
} from "../lib/produkty";
import { alertOperatora } from "../lib/alert-operatora";
import { analyzeCase } from "./analyze";
import { VALID_CATEGORIES, zaslonMeta } from "./cases";
import { KARENCJA_ZALEGLOSCI_MS, rownyStaly, zapiszRezygnacje } from "./produkty";

/**
 * Dostęp w ramach abonamentu (Starter, Professional, Enterprise, Pakiet rodzinny): stan i limit,
 * zakładanie analiz bez płatności za sprawę, klucze API, rezygnacja do końca okresu.
 *
 * Analizy z limitu miesięcznego idą tą samą ścieżką co zakup z kreatora (status paid, dalej analiza CLI),
 * w pakiecie przypisanym do planu abonamentu.
 */

const DOBA_MS = 24 * 60 * 60 * 1000;
const MAKS_KLUCZY = 5;
const MAKS_POL_ODPOWIEDZI = 40;
const MAKS_ZNAKOW_POLA = 8000;
const MAKS_ZNAKOW_LACZNIE = 60_000;
const MIN_ZNAKOW_SPRAWY = 20;
// Plany bez limitu (Enterprise, Pakiet rodzinny) nie są blokowane; obsługa dostaje jednorazowy alert przy tym progu.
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

/**
 * Abonament daje dostęp w statusach aktywny, zalegly i rezygnacja: rezygnacja do końca opłaconego okresu,
 * zaległość z karencją KARENCJA_ZALEGLOSCI_MS po jego końcu (PŁ-04). Wstrzymany (subskrypcja `unpaid`) nie daje.
 */
export function czyDostepny(a: Pick<WierszAbonamentu, "status" | "oplacony_do">, teraz: number): boolean {
  if (!abonamentMaDostep(a.status)) return false;
  if (a.status === "zalegly" && a.oplacony_do !== null && teraz > a.oplacony_do + KARENCJA_ZALEGLOSCI_MS) return false;
  return !(a.status === "rezygnacja" && a.oplacony_do !== null && teraz > a.oplacony_do + DOBA_MS);
}

interface Wywolujacy {
  abonament: WierszAbonamentu;
  produkt: Produkt;
  zKlucza: boolean;
}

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

/** Wywołujący z kluczem API (Authorization: Bearer ek_live_...) albo sesją konta; null = brak uwierzytelnienia. */
async function wywolujacy(request: Request, env: Env): Promise<Wywolujacy | null> {
  const naglowek = request.headers.get("Authorization") || "";
  const klucz = naglowek.startsWith("Bearer ") ? naglowek.slice(7).trim() : "";
  if (klucz) {
    if (!WZORZEC_KLUCZA_API.test(klucz)) return null;
    const skrot = await sha256Hex(klucz);
    const a = await env.DB.prepare(
      `SELECT ${KOLUMNY.split(", ").map((k) => `a.${k.trim()}`).join(", ")}, k.id AS klucz_id
       FROM abonamenty_klucze k JOIN abonamenty a ON a.id = k.abonament_id
       WHERE k.skrot = ? AND k.uniewazniono_at IS NULL`,
    ).bind(skrot).first<WierszAbonamentu & { klucz_id: string }>();
    const p = a ? produkt(a.produkt_id) : null;
    if (!a || !p?.abonament?.api) return null;
    await env.DB.prepare("UPDATE abonamenty_klucze SET uzyto_at = ? WHERE id = ?").bind(Date.now(), a.klucz_id).run();
    return { abonament: a, produkt: p, zKlucza: true };
  }
  const u = await uzytkownikZSesji(request, env);
  if (!u) return null;
  const a = await wierszPoUzytkowniku(env, u.id);
  const p = a ? produkt(a.produkt_id) : null;
  return a && p ? { abonament: a, produkt: p, zKlucza: false } : null;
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

export async function handleStanAbonamentu(request: Request, env: Env): Promise<Response> {
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Unauthorized" }, 401);
  const a = await wierszPoUzytkowniku(env, u.id);
  const p = a ? produkt(a.produkt_id) : null;
  if (!a || !p) return json({ abonament: null });
  const teraz = Date.now();
  const z = await zuzycie(env, a, teraz);
  const klucze = p.abonament?.api
    ? (await env.DB.prepare(
      `SELECT id, prefiks, nazwa, created_at, uzyto_at FROM abonamenty_klucze
       WHERE abonament_id = ? AND uniewazniono_at IS NULL ORDER BY created_at DESC`,
    ).bind(a.id).all()).results ?? []
    : [];
  return json({
    abonament: {
      id: a.id, produkt: { id: p.id, nazwa: p.nazwa, zakres: p.zakres, api: !!p.abonament?.api },
      status: a.status, dostep: czyDostepny(a, teraz), rezygnacjaAt: a.rezygnacja_at, oplaconyDo: a.oplacony_do,
      okres: z.okres, uzyte: z.uzyte, limit: z.limit, pozostalo: z.pozostalo, klucze,
    },
  });
}

// ─── Zakładanie analiz w ramach abonamentu ──────────────────────────────

interface DaneAnalizy {
  kategoria?: unknown;
  podtyp?: unknown;
  odpowiedzi?: unknown;
  opis?: unknown;
}

function odpowiedziZDanych(d: DaneAnalizy): { odpowiedzi: Record<string, string> } | { blad: string } {
  const odpowiedzi: Record<string, string> = {};
  if (d.odpowiedzi && typeof d.odpowiedzi === "object" && !Array.isArray(d.odpowiedzi)) {
    const wpisy = Object.entries(d.odpowiedzi as Record<string, unknown>);
    if (wpisy.length > MAKS_POL_ODPOWIEDZI) return { blad: `Najwyżej ${MAKS_POL_ODPOWIEDZI} pól odpowiedzi.` };
    for (const [k, v] of wpisy) {
      if (typeof v !== "string" || !k || k.length > 80) return { blad: "Odpowiedzi muszą być tekstami z krótkimi nazwami pól." };
      odpowiedzi[k] = v.slice(0, MAKS_ZNAKOW_POLA);
    }
  }
  if (typeof d.opis === "string" && d.opis.trim()) odpowiedzi.opis = d.opis.trim().slice(0, MAKS_ZNAKOW_POLA);
  const lacznie = Object.values(odpowiedzi).reduce((s, v) => s + v.length, 0);
  if (lacznie < MIN_ZNAKOW_SPRAWY) return { blad: `Opisz sprawę (co najmniej ${MIN_ZNAKOW_SPRAWY} znaków).` };
  if (lacznie > MAKS_ZNAKOW_LACZNIE) return { blad: "Opis sprawy jest zbyt długi." };
  return { odpowiedzi };
}

/** POST /abonament/analiza i POST /v1/analizy — nowa analiza zużywająca limit miesięczny abonamentu. */
export async function handleNowaAnaliza(request: Request, env: Env): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Unauthorized", kod: "brak_uwierzytelnienia" }, 401);
  const teraz = Date.now();
  if (!czyDostepny(w.abonament, teraz)) return json({ error: "Abonament nie jest aktywny.", kod: "abonament_nieaktywny" }, 403);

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

  const a = w.abonament;
  const okres = okresAbonamentu(a.okres_od, teraz);
  const id = crypto.randomUUID();
  const bajty = new Uint8Array(32);
  crypto.getRandomValues(bajty);
  const token = Array.from(bajty).map((b) => b.toString(16).padStart(2, "0")).join("");
  // Jedno zapytanie sprawdza limit i zakłada sprawę, więc równoległe żądania nie przekroczą limitu.
  const wstawiona = await env.DB.prepare(
    `INSERT INTO cases (id, access_token, email, category, subtype, answers, file_keys, plan, addons, status,
                        user_id, abonament_id, platnosc, platnosc_at, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, ?, '[]', ?, '[]', 'paid', ?, ?, 'abonament', ?, ?, ?
     WHERE ? IS NULL OR (SELECT COUNT(*) FROM cases WHERE abonament_id = ? AND created_at >= ? AND created_at < ?) < ?`,
  ).bind(id, token, a.email, kategoria, podtyp, JSON.stringify(dane.odpowiedzi), a.plan_analizy, a.user_id, a.id,
    teraz, teraz, teraz, a.limit_miesieczny, a.id, okres.od, okres.do, a.limit_miesieczny).run();
  if ((wstawiona.meta?.changes ?? 0) === 0) {
    return json({
      error: "Limit analiz w bieżącym okresie rozliczeniowym został wykorzystany.", kod: "limit_wyczerpany",
      limit: a.limit_miesieczny, okresDo: okres.do,
    }, 429);
  }
  env.ctx.waitUntil(analyzeCase(id, env));
  const z = await zuzycie(env, a, teraz);
  if (a.limit_miesieczny === null && z.uzyte === PROG_ALERTU_BEZ_LIMITU) {
    env.ctx.waitUntil(alertOperatora(env, "Abonament bez limitu: duże zużycie w okresie rozliczeniowym", {
      abonament: a.id, produkt: a.produkt_id, klient: a.email, analiz_w_okresie: z.uzyte, okres_do: new Date(z.okres.do).toISOString(),
    }));
  }
  return json({ caseId: id, accessToken: token, status: "paid", pozostalo: z.pozostalo, limit: z.limit });
}

// ─── Lista i wynik analiz abonamentu ────────────────────────────────────

/** GET /abonament/analizy i GET /v1/analizy — ostatnie analizy abonamentu. */
export async function handleListaAnaliz(request: Request, env: Env): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Unauthorized", kod: "brak_uwierzytelnienia" }, 401);
  const wiersze = await env.DB.prepare(
    `SELECT id, category, subtype, plan, status, created_at, updated_at FROM cases
     WHERE abonament_id = ? ORDER BY created_at DESC LIMIT 50`,
  ).bind(w.abonament.id).all();
  return json({ analizy: wiersze.results ?? [] });
}

/** GET /abonament/analizy/:id i GET /v1/analizy/:id — stan i wynik analizy założonej w ramach abonamentu. */
export async function handleWynikAnalizy(id: string, request: Request, env: Env): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Unauthorized", kod: "brak_uwierzytelnienia" }, 401);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const s = await env.DB.prepare("SELECT id, status, result, plan, category FROM cases WHERE id = ? AND abonament_id = ?")
    .bind(id, w.abonament.id).first<{ id: string; status: string; result: string | null; plan: string; category: string }>();
  if (!s) return json({ error: "Nie znaleziono analizy" }, 404);
  if (s.status === "completed" && s.result) {
    return json({ caseId: s.id, status: "completed", result: zaslonMeta(JSON.parse(s.result)) });
  }
  return json({ caseId: s.id, status: s.status });
}

/** GET /v1/limity — limit i zużycie w bieżącym okresie. */
export async function handleLimityApi(request: Request, env: Env): Promise<Response> {
  const w = await wywolujacy(request, env);
  if (!w) return json({ error: "Unauthorized", kod: "brak_uwierzytelnienia" }, 401);
  const z = await zuzycie(env, w.abonament, Date.now());
  return json({ produkt: w.produkt.nazwa, status: w.abonament.status, okres: z.okres, uzyte: z.uzyte, limit: z.limit, pozostalo: z.pozostalo });
}

// ─── Klucze API ─────────────────────────────────────────────────────────

/** POST /abonament/klucz — nowy klucz API (jawna wartość tylko w tej odpowiedzi). */
export async function handleNowyKlucz(request: Request, env: Env): Promise<Response> {
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Unauthorized" }, 401);
  const a = await wierszPoUzytkowniku(env, u.id);
  const p = a ? produkt(a.produkt_id) : null;
  if (!a || !p || !czyDostepny(a, Date.now())) return json({ error: "Brak aktywnego abonamentu.", kod: "abonament_nieaktywny" }, 403);
  if (!p.abonament?.api) return json({ error: "Ten plan nie obejmuje dostępu do API.", kod: "bez_api" }, 403);
  let nazwa = "";
  try { nazwa = String(((await request.json()) as { nazwa?: unknown }).nazwa ?? "").trim().slice(0, 60); } catch { /* nazwa opcjonalna */ }
  const ile = await env.DB.prepare("SELECT COUNT(*) AS n FROM abonamenty_klucze WHERE abonament_id = ? AND uniewazniono_at IS NULL")
    .bind(a.id).first<{ n: number }>();
  if ((ile?.n ?? 0) >= MAKS_KLUCZY) return json({ error: `Najwyżej ${MAKS_KLUCZY} aktywnych kluczy.`, kod: "za_duzo_kluczy" }, 409);
  const { jawny, prefiks } = nowyKluczApi();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO abonamenty_klucze (id, abonament_id, prefiks, skrot, nazwa, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).bind(id, a.id, prefiks, await sha256Hex(jawny), nazwa || null, Date.now()).run();
  return json({ id, klucz: jawny, prefiks, nazwa });
}

/** POST /abonament/klucz/uniewaznij — unieważnia klucz abonamentu zalogowanego użytkownika. */
export async function handleUniewaznijKlucz(request: Request, env: Env): Promise<Response> {
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Unauthorized" }, 401);
  let id = "";
  try { id = String(((await request.json()) as { id?: unknown }).id ?? ""); } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const a = await wierszPoUzytkowniku(env, u.id);
  if (!a) return json({ error: "Brak abonamentu" }, 404);
  const zmiana = await env.DB.prepare(
    "UPDATE abonamenty_klucze SET uniewazniono_at = ? WHERE id = ? AND abonament_id = ? AND uniewazniono_at IS NULL",
  ).bind(Date.now(), id, a.id).run();
  return (zmiana.meta?.changes ?? 0) > 0 ? json({ ok: true }) : json({ error: "Nie znaleziono klucza" }, 404);
}

// ─── Rezygnacja (witryna wykonuje ją w Stripe, Worker zapisuje stan) ────

async function abonamentDlaWitryny(request: Request, env: Env): Promise<WierszAbonamentu | Response> {
  const podany = request.headers.get("X-Worker-Secret") || "";
  if (!env.WORKER_SECRET || !rownyStaly(podany, env.WORKER_SECRET)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const u = await uzytkownikZSesji(request, env);
  if (!u) return json({ error: "Unauthorized" }, 401);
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
