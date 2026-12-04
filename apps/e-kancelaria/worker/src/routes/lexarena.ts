// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import { wyslijPoczte } from "../lib/resend";
import { templateLexArenaPotwierdzenie, templateLexArenaRaport } from "../lib/email-produkty";
import { sha256Hex } from "../lib/auth";
import { wywolajLexArene } from "../lib/engine-cli";
import { EMAIL_RE, VALID_CATEGORIES } from "./cases";
import { rownyStaly } from "./produkty";

/**
 * LexArena — symulator rozprawy w trybie tekstowym dla klientów, którzy kupili pakiet.
 * Sesja: opis sprawy, rundy pytań AI-sędziego i AI-przeciwnika, raport (scoring, ryzyka, skrypt odpowiedzi).
 * Rozmowę prowadzi osobny engine LexArena przez proxy (/engine/lexarena/<krok>); każde wywołanie mieści się w minucie.
 * Engine jest bezstanowy: źródłem prawdy jest D1, więc każde wywołanie niesie cały brief, pełny transkrypt i źródła z LEX.
 */

const FRONTEND = "https://e-kancelaria.app";
const MIN_BRIEF = 200;
// Granice techniczne (ciało zlecenia engine do 300 000 B), nie limity biznesowe; tekstu nie przycinamy po cichu —
// dłuższy dostaje jawny błąd (rozpoznanie L-8, 13.10.2026; dawniej 6000 i 1500 znaków z cichym obcięciem).
export const MAKS_BRIEF = 20_000;
export const MAKS_ODPOWIEDZI = 5_000;
/** Górna granica transkryptu wysyłanego do engine (limit ciała engine to 300 000 B, zapas na brief i źródła). */
const MAKS_TRANSKRYPT_BAJTOW = 200_000;
const LIMIT_ZRODLA_MS = 55_000;
const LIMIT_KROKU_MS = 58_000;
/** Zamiennik źródeł, gdy wyszukiwanie w LEX zawiodło: engine nie podaje wtedy żadnej sygnatury. */
const ZRODLA_BRAK = { brak: ["zrodla_niedostepne"] };

function json(dane: unknown, status = 200): Response {
  return new Response(JSON.stringify(dane), { status, headers: { "Content-Type": "application/json" } });
}

export interface WpisTranskryptu {
  rola: "uzytkownik" | "sedzia" | "przeciwnik";
  tresc: string;
  czas: number;
}

interface DostepSesji {
  dostep_id: string;
  sesji_limit: number;
  rund_limit: number;
  dostep_do: number;
  email: string;
  pakiet: string;
  zamowienie_id: string;
  token: string;
}

async function dostepPoZamowieniu(env: Env, zamowienieId: string, token: string): Promise<DostepSesji | null> {
  const w = await env.DB.prepare(
    `SELECT d.id AS dostep_id, d.sesji_limit, d.rund_limit, d.dostep_do, d.email, d.pakiet, d.zamowienie_id,
            z.access_token AS token
     FROM lexarena_dostepy d JOIN zamowienia_produktow z ON z.id = d.zamowienie_id
     WHERE d.zamowienie_id = ?`,
  ).bind(zamowienieId).first<DostepSesji>();
  return w && rownyStaly(token, w.token) ? w : null;
}

interface WierszSesji {
  id: string;
  dostep_id: string;
  kategoria: string;
  brief: string;
  status: string;
  rundy: number;
  transkrypt: string;
  raport: string | null;
  zrodla: string | null;
  created_at: number;
}

async function sesjaZDostepem(env: Env, id: string, token: string): Promise<{ sesja: WierszSesji; dostep: DostepSesji } | null> {
  const s = await env.DB.prepare(
    "SELECT id, dostep_id, kategoria, brief, status, rundy, transkrypt, raport, zrodla, created_at FROM lexarena_sesje WHERE id = ?",
  ).bind(id).first<WierszSesji>();
  if (!s) return null;
  const d = await env.DB.prepare(
    `SELECT d.id AS dostep_id, d.sesji_limit, d.rund_limit, d.dostep_do, d.email, d.pakiet, d.zamowienie_id,
            z.access_token AS token
     FROM lexarena_dostepy d JOIN zamowienia_produktow z ON z.id = d.zamowienie_id WHERE d.id = ?`,
  ).bind(s.dostep_id).first<DostepSesji>();
  return d && rownyStaly(token, d.token) ? { sesja: s, dostep: d } : null;
}

export function wpisy(transkrypt: string): WpisTranskryptu[] {
  try {
    const w = JSON.parse(transkrypt);
    return Array.isArray(w) ? w as WpisTranskryptu[] : [];
  } catch {
    return [];
  }
}

function dostepAktywny(d: Pick<DostepSesji, "dostep_do">, teraz: number): boolean {
  return d.dostep_do > teraz;
}

// ─── Dostęp i sesje ─────────────────────────────────────────────────────

/** GET /lexarena/dostep/:zamowienie?token= — limity pakietu i lista sesji. */
export async function handleDostepLexArena(zamowienieId: string, request: Request, env: Env): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") || "";
  const d = await dostepPoZamowieniu(env, zamowienieId, token);
  if (!d) return json({ error: "Nie znaleziono dostępu" }, 404);
  const sesje = await env.DB.prepare(
    "SELECT id, kategoria, status, rundy, created_at, zakonczona_at FROM lexarena_sesje WHERE dostep_id = ? ORDER BY created_at DESC",
  ).bind(d.dostep_id).all();
  return json({
    pakiet: d.pakiet, sesjiLimit: d.sesji_limit, rundLimit: d.rund_limit, dostepDo: d.dostep_do,
    aktywny: dostepAktywny(d, Date.now()), sesje: sesje.results ?? [],
  });
}

/** POST /lexarena/sesje — nowa sesja w ramach limitu pakietu. */
export async function handleNowaSesja(request: Request, env: Env): Promise<Response> {
  let b: { zamowienie?: string; token?: string; kategoria?: string; brief?: string };
  try { b = await request.json() as typeof b; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const d = await dostepPoZamowieniu(env, String(b.zamowienie ?? ""), String(b.token ?? ""));
  if (!d) return json({ error: "Nie znaleziono dostępu" }, 404);
  const teraz = Date.now();
  if (!dostepAktywny(d, teraz)) return json({ error: "Dostęp do LexArena wygasł.", kod: "dostep_wygasl" }, 403);
  const kategoria = String(b.kategoria ?? "");
  if (!VALID_CATEGORIES.includes(kategoria as typeof VALID_CATEGORIES[number])) return json({ error: "Wybierz rodzaj sprawy.", kod: "zla_kategoria" }, 400);
  const brief = String(b.brief ?? "").trim();
  if (brief.length < MIN_BRIEF) return json({ error: `Opisz sprawę (co najmniej ${MIN_BRIEF} znaków): strony, żądania, dowody, etap postępowania.`, kod: "krotki_opis" }, 400);
  if (brief.length > MAKS_BRIEF) return json({ error: `Opis sprawy jest zbyt długi (najwyżej ${MAKS_BRIEF} znaków).`, kod: "dlugi_opis" }, 400);
  const id = crypto.randomUUID();
  // Limit sesji sprawdza to samo zapytanie, które zakłada sesję.
  const wstawiona = await env.DB.prepare(
    `INSERT INTO lexarena_sesje (id, dostep_id, kategoria, brief, status, rundy, transkrypt, created_at, updated_at)
     SELECT ?, ?, ?, ?, 'w_toku', 0, '[]', ?, ? WHERE (SELECT COUNT(*) FROM lexarena_sesje WHERE dostep_id = ?) < ?`,
  ).bind(id, d.dostep_id, kategoria, brief, teraz, teraz, d.dostep_id, d.sesji_limit).run();
  if ((wstawiona.meta?.changes ?? 0) === 0) return json({ error: "Wykorzystano wszystkie sesje pakietu.", kod: "limit_sesji" }, 409);
  await zapiszZrodla(env, id, kategoria, brief);
  return json({ sesjaId: id });
}

/**
 * Jednorazowe wyszukanie przepisów i orzeczeń w LEX dla nowej sesji. Błąd (503 bazy, przekroczony czas, engine
 * wyłączony) nie blokuje sesji: kolumna zostaje pusta, a rundy idą bez źródeł i bez powoływania sygnatur.
 */
async function zapiszZrodla(env: Env, sesjaId: string, kategoria: string, brief: string): Promise<boolean> {
  try {
    const wynik = await wywolajLexArene("zrodla", { sesja_id: sesjaId, kategoria, brief }, env, LIMIT_ZRODLA_MS);
    if (!wynik.ok || !wynik.zrodla) return false;
    await env.DB.prepare("UPDATE lexarena_sesje SET zrodla = ? WHERE id = ?").bind(JSON.stringify(wynik.zrodla), sesjaId).run();
    return true;
  } catch {
    return false;
  }
}

/** Źródła sesji do engine; brak albo uszkodzony zapis to zamiennik bez źródeł. */
function zrodlaDoEngine(zapis: string | null): Record<string, unknown> {
  if (!zapis) return ZRODLA_BRAK;
  try {
    const z = JSON.parse(zapis);
    return z && typeof z === "object" && !Array.isArray(z) ? z as Record<string, unknown> : ZRODLA_BRAK;
  } catch {
    return ZRODLA_BRAK;
  }
}

/** GET /lexarena/sesje/:id?token= — przebieg sesji i raport. */
export async function handleStanSesjiLexArena(id: string, request: Request, env: Env): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") || "";
  const w = await sesjaZDostepem(env, id, token);
  if (!w) return json({ error: "Nie znaleziono sesji" }, 404);
  const { sesja, dostep } = w;
  if (!dostepAktywny(dostep, Date.now())) {
    return json({ error: "Dostęp do LexArena wygasł.", kod: "dostep_wygasl" }, 403);
  }
  return json({
    id: sesja.id, kategoria: sesja.kategoria, status: sesja.status, rundy: sesja.rundy, rundLimit: dostep.rund_limit,
    transkrypt: wpisy(sesja.transkrypt), raport: sesja.raport ? JSON.parse(sesja.raport) : null,
    aktywny: dostepAktywny(dostep, Date.now()),
  });
}

// ─── Runda ──────────────────────────────────────────────────────────────

const WZORZEC_RUNDY = /^\s*S[ĘE]DZIA\s*:\s*([\s\S]*?)\n+\s*PE[ŁL]NOMOCNIK PRZECIWNIKA\s*:\s*([\s\S]+)$/i;

/** Dzieli odpowiedź rundy na pytanie sędziego i zarzut przeciwnika; bez znaczników całość to pytanie sędziego. */
export function podzielRunde(odpowiedz: string): { sedzia: string; przeciwnik: string } {
  const m = WZORZEC_RUNDY.exec(odpowiedz);
  if (m && m[1].trim() && m[2].trim()) return { sedzia: m[1].trim(), przeciwnik: m[2].trim() };
  return { sedzia: odpowiedz.trim(), przeciwnik: "" };
}

/** Pełny transkrypt dla engine: [{rola, tresc}] bez skracania (czas wpisu zostaje w D1). */
function transkryptDoEngine(transkrypt: WpisTranskryptu[]): Array<{ rola: string; tresc: string }> {
  return transkrypt.map((w) => ({
    rola: w.rola === "uzytkownik" ? "uzytkownik" : w.rola === "sedzia" ? "sedzia" : "przeciwnik",
    tresc: w.tresc,
  }));
}

function zaDuzyTranskrypt(transkrypt: Array<{ rola: string; tresc: string }>): boolean {
  return new TextEncoder().encode(JSON.stringify(transkrypt)).length > MAKS_TRANSKRYPT_BAJTOW;
}

/** POST /lexarena/sesje/:id/tura — odpowiedź uczestnika (poza pierwszą rundą) i kolejna runda pytań. */
export async function handleTura(id: string, request: Request, env: Env): Promise<Response> {
  let b: { token?: string; odpowiedz?: string };
  try { b = await request.json() as typeof b; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const w = await sesjaZDostepem(env, id, String(b.token ?? ""));
  if (!w) return json({ error: "Nie znaleziono sesji" }, 404);
  const { sesja, dostep } = w;
  const teraz = Date.now();
  if (!dostepAktywny(dostep, teraz)) return json({ error: "Dostęp do LexArena wygasł.", kod: "dostep_wygasl" }, 403);
  if (sesja.status !== "w_toku") return json({ error: "Sesja jest już zakończona.", kod: "sesja_zakonczona" }, 409);
  if (sesja.rundy >= dostep.rund_limit) return json({ error: "Wykorzystano wszystkie rundy sesji — zakończ sesję i pobierz raport.", kod: "limit_rund" }, 409);

  const transkrypt = wpisy(sesja.transkrypt);
  const odpowiedz = String(b.odpowiedz ?? "").trim();
  if (odpowiedz.length > MAKS_ODPOWIEDZI) return json({ error: `Odpowiedź jest zbyt długa (najwyżej ${MAKS_ODPOWIEDZI} znaków).`, kod: "dluga_odpowiedz" }, 400);
  if (sesja.rundy > 0 && odpowiedz.length < 3) return json({ error: "Wpisz odpowiedź na pytanie sędziego.", kod: "brak_odpowiedzi" }, 400);

  const pelny = transkryptDoEngine(transkrypt);
  if (zaDuzyTranskrypt(pelny)) return json({ error: "Transkrypt sesji jest zbyt duży — zakończ sesję i pobierz raport.", kod: "transkrypt_zbyt_duzy" }, 413);
  const wynik = await wywolajLexArene("runda", {
    sesja_id: sesja.id, kategoria: sesja.kategoria, brief: sesja.brief,
    zrodla: zrodlaDoEngine(sesja.zrodla), transkrypt: pelny,
    odpowiedz: sesja.rundy === 0 ? "" : odpowiedz,
    runda: sesja.rundy + 1, rund_limit: dostep.rund_limit,
  }, env, LIMIT_KROKU_MS);
  if (!wynik.ok || !wynik.odpowiedz) {
    return json({ error: "Symulator chwilowo niedostępny. Spróbuj ponownie za chwilę.", kod: wynik.kod || "engine_niedostepny" }, 503);
  }
  const { sedzia, przeciwnik } = podzielRunde(wynik.odpowiedz);
  const nowe: WpisTranskryptu[] = [
    ...(sesja.rundy > 0 ? [{ rola: "uzytkownik" as const, tresc: odpowiedz, czas: teraz }] : []),
    { rola: "sedzia", tresc: sedzia, czas: teraz },
    ...(przeciwnik ? [{ rola: "przeciwnik" as const, tresc: przeciwnik, czas: teraz }] : []),
  ];
  // Warunek na liczbie rund chroni przed równoległymi żądaniami tej samej sesji.
  const zapis = await env.DB.prepare(
    `UPDATE lexarena_sesje SET transkrypt = ?, rundy = rundy + 1, updated_at = ?
     WHERE id = ? AND rundy = ? AND status = 'w_toku'
       AND EXISTS (SELECT 1 FROM lexarena_dostepy d WHERE d.id = lexarena_sesje.dostep_id AND d.dostep_do > ?)`,
  ).bind(JSON.stringify([...transkrypt, ...nowe]), teraz, sesja.id, sesja.rundy, teraz).run();
  if ((zapis.meta?.changes ?? 0) === 0) {
    const aktualnyDostep = await env.DB.prepare("SELECT dostep_do FROM lexarena_dostepy WHERE id = ?")
      .bind(dostep.dostep_id).first<{ dostep_do: number }>();
    if (!aktualnyDostep || !dostepAktywny(aktualnyDostep, Date.now())) {
      return json({ error: "Dostęp do LexArena wygasł.", kod: "dostep_wygasl" }, 403);
    }
    return json({ error: "Ta runda została już zapisana. Odśwież sesję.", kod: "rownolegle" }, 409);
  }
  return json({
    rundy: sesja.rundy + 1, rundLimit: dostep.rund_limit, sedzia, przeciwnik, koniec: sesja.rundy + 1 >= dostep.rund_limit,
  });
}

// ─── Raport ─────────────────────────────────────────────────────────────

/** Pierwszy obiekt JSON z odpowiedzi modelu (model bywa otacza go tekstem albo blokiem kodu). */
export function wytnijObiektJson(tekst: string): Record<string, unknown> | null {
  const start = tekst.indexOf("{");
  const koniec = tekst.lastIndexOf("}");
  if (start < 0 || koniec <= start) return null;
  try {
    const w = JSON.parse(tekst.slice(start, koniec + 1));
    return w && typeof w === "object" && !Array.isArray(w) ? w as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** Zawęża ocenę z modelu do pól raportu: scoring 0–100, ryzyka i rekomendacje jako teksty. */
export function normalizujOcene(w: Record<string, unknown>): Record<string, unknown> | null {
  const scoring = Number(w.scoring);
  if (!Number.isFinite(scoring)) return null;
  const tekst = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const ryzyka = (Array.isArray(w.ryzyka) ? w.ryzyka : []).slice(0, 5).map((r) => {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    return { tytul: tekst(o.tytul, 160), opis: tekst(o.opis, 700), podstawa: tekst(o.podstawa, 300) };
  }).filter((r) => r.tytul || r.opis);
  const lista = (v: unknown, n: number) => (Array.isArray(v) ? v : []).slice(0, n).map((x) => tekst(x, 400)).filter(Boolean);
  return {
    scoring: Math.max(0, Math.min(100, Math.round(scoring))),
    uzasadnienieScoringu: tekst(w.uzasadnienie_scoringu, 900),
    ryzyka, spojnosc: tekst(w.spojnosc, 600), ton: tekst(w.ton, 600),
    przepisyPowolane: lista(w.przepisy_powolane, 12), rekomendacje: lista(w.rekomendacje, 8),
  };
}

/** Zawęża skrypt odpowiedzi: dziesięć pytań z sugerowaną odpowiedzią oraz kierunki orzecznicze do weryfikacji. */
export function normalizujSkrypt(w: Record<string, unknown>): Record<string, unknown> | null {
  const tekst = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const pytania = (Array.isArray(w.pytania) ? w.pytania : []).slice(0, 10).map((p) => {
    const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    return { pytanie: tekst(o.pytanie, 400), sugerowanaOdpowiedz: tekst(o.sugerowana_odpowiedz, 800), uwaga: tekst(o.uwaga, 300) };
  }).filter((p) => p.pytanie && p.sugerowanaOdpowiedz);
  if (!pytania.length) return null;
  const kierunki = (Array.isArray(w.kierunki_orzecznicze) ? w.kierunki_orzecznicze : []).slice(0, 8).map((k) => {
    const o = (k && typeof k === "object" ? k : {}) as Record<string, unknown>;
    // Sygnatura opcjonalna: engine podaje ją wyłącznie ze źródeł LEX, inaczej pusty tekst.
    return { przepis: tekst(o.przepis, 200), sygnatura: tekst(o.sygnatura, 120), znaczenie: tekst(o.znaczenie, 500) };
  }).filter((k) => k.przepis);
  return { pytania, kierunkiOrzecznicze: kierunki };
}

/** POST /lexarena/sesje/:id/raport — krok 1 (ocena i ryzyka) albo krok 2 (skrypt odpowiedzi); każdy to jedno wywołanie. */
export async function handleRaport(id: string, request: Request, env: Env): Promise<Response> {
  let b: { token?: string; krok?: number };
  try { b = await request.json() as typeof b; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const w = await sesjaZDostepem(env, id, String(b.token ?? ""));
  if (!w) return json({ error: "Nie znaleziono sesji" }, 404);
  const { sesja, dostep } = w;
  const krok = Number(b.krok);
  if (krok !== 1 && krok !== 2) return json({ error: "Nieznany krok raportu", kod: "zly_krok" }, 400);
  let raport: Record<string, unknown> = {};
  try { raport = sesja.raport ? JSON.parse(sesja.raport) as Record<string, unknown> : {}; } catch { /* uszkodzony zapis: raport od nowa */ }
  const klucz = krok === 1 ? "ocena" : "skrypt";
  const teraz = Date.now();
  if (!dostepAktywny(dostep, teraz)) return json({ error: "Dostęp do LexArena wygasł.", kod: "dostep_wygasl" }, 403);
  if (raport[klucz]) return json({ gotowy: !!raport.ocena && !!raport.skrypt, krok, raport });
  if (krok === 2 && !raport.ocena) return json({ error: "Najpierw krok 1 raportu.", kod: "kolejnosc_krokow" }, 409);

  const transkrypt = wpisy(sesja.transkrypt);
  if (!transkrypt.some((x) => x.rola === "uzytkownik")) {
    return json({ error: "Odpowiedz na co najmniej jedno pytanie sędziego, zanim zakończysz sesję.", kod: "za_krotka_sesja" }, 409);
  }
  if (sesja.status === "w_toku") {
    await env.DB.prepare("UPDATE lexarena_sesje SET status = 'zakonczona', zakonczona_at = ?, updated_at = ? WHERE id = ? AND status = 'w_toku'")
      .bind(teraz, teraz, sesja.id).run();
  }

  const pelny = transkryptDoEngine(transkrypt);
  if (zaDuzyTranskrypt(pelny)) return json({ error: "Transkrypt sesji jest zbyt duży, by przygotować raport.", kod: "transkrypt_zbyt_duzy" }, 413);
  const wynik = await wywolajLexArene(krok === 1 ? "ocena" : "skrypt", {
    sesja_id: sesja.id, kategoria: sesja.kategoria, brief: sesja.brief,
    zrodla: zrodlaDoEngine(sesja.zrodla), transkrypt: pelny, rund_limit: dostep.rund_limit,
  }, env, LIMIT_KROKU_MS);
  if (!wynik.ok || !wynik.odpowiedz) {
    return json({ error: "Generowanie raportu chwilowo niedostępne. Ponów krok za chwilę.", kod: wynik.kod || "engine_niedostepny" }, 503);
  }
  const obiekt = wytnijObiektJson(wynik.odpowiedz);
  const czesc = obiekt ? (krok === 1 ? normalizujOcene(obiekt) : normalizujSkrypt(obiekt)) : null;
  if (!czesc) return json({ error: "Model zwrócił niepełny raport. Ponów krok.", kod: "zla_odpowiedz_modelu" }, 502);
  raport[klucz] = czesc;
  const gotowy = !!raport.ocena && !!raport.skrypt;
  const zapis = await env.DB.prepare(
    `UPDATE lexarena_sesje SET raport = ?, status = ?, updated_at = ?
     WHERE id = ? AND raport IS ?
       AND EXISTS (SELECT 1 FROM lexarena_dostepy d WHERE d.id = lexarena_sesje.dostep_id AND d.dostep_do > ?)`,
  ).bind(JSON.stringify(raport), gotowy ? "raport_gotowy" : "zakonczona", Date.now(), sesja.id, sesja.raport, Date.now()).run();
  if ((zapis.meta?.changes ?? 0) === 0) {
    const stan = await env.DB.prepare(
      `SELECT s.raport, d.dostep_do FROM lexarena_sesje s
       JOIN lexarena_dostepy d ON d.id = s.dostep_id WHERE s.id = ?`,
    ).bind(sesja.id).first<{ raport: string | null; dostep_do: number }>();
    if (!stan || !dostepAktywny(stan, Date.now())) {
      return json({ error: "Dostęp do LexArena wygasł.", kod: "dostep_wygasl" }, 403);
    }
    let aktualny: Record<string, unknown> = {};
    try { aktualny = stan.raport ? JSON.parse(stan.raport) as Record<string, unknown> : {}; } catch { /* pusty */ }
    return aktualny[klucz]
      ? json({ gotowy: !!aktualny.ocena && !!aktualny.skrypt, krok, raport: aktualny })
      : json({ error: "Raport został równolegle zmieniony. Odśwież sesję.", kod: "rownolegle" }, 409);
  }
  if (gotowy) {
    const link = `${FRONTEND}/lexarena/dostep/${dostep.zamowienie_id}?token=${encodeURIComponent(String(b.token))}&sesja=${sesja.id}`;
    const tpl = templateLexArenaRaport(dostep.email, link);
    await wyslijPoczte(env, "lexarena-raport", { to: dostep.email, subject: tpl.subject, html: tpl.html });
  }
  return json({ gotowy, krok, raport });
}

// ─── Lista oczekujących (rabat early-access) ────────────────────────────

/** POST /internal/lexarena/lista — dopisanie adresu do listy oczekujących (X-Worker-Secret). */
export async function handleListaOczekujacych(request: Request, env: Env): Promise<Response> {
  const podany = request.headers.get("X-Worker-Secret") || "";
  if (!env.WORKER_SECRET || !rownyStaly(podany, env.WORKER_SECRET)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  let b: { email?: string; zrodlo?: string };
  try { b = await request.json() as typeof b; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const email = String(b.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ ok: false, kod: "zly_email" }, 400);
  const jest = await env.DB.prepare("SELECT token_hash, potwierdzono_at FROM lexarena_lista WHERE email = ?")
    .bind(email).first<{ token_hash: string | null; potwierdzono_at: number | null }>();
  if (jest && (jest.potwierdzono_at || !jest.token_hash)) return json({ ok: true, potwierdzony: true });
  // Rabat early-access dopiero po kliknięciu odsyłacza: formularz przyjmował dowolny adres bez udziału jego właściciela.
  const token = losowyToken();
  await env.DB.prepare(
    `INSERT INTO lexarena_lista (email, zrodlo, created_at, token_hash) VALUES (?, ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET token_hash = excluded.token_hash WHERE lexarena_lista.potwierdzono_at IS NULL`,
  ).bind(email, String(b.zrodlo ?? "formularz").slice(0, 40), Date.now(), await sha256Hex(token)).run();
  const tpl = templateLexArenaPotwierdzenie(email, `${FRONTEND}/lexarena/potwierdz?token=${token}`);
  const wysylka = await wyslijPoczte(env, "lexarena-lista", { to: email, subject: tpl.subject, html: tpl.html });
  return json({ ok: true, potwierdzony: false, wyslano: wysylka.ok }, wysylka.ok ? 200 : 502);
}

/**
 * POST /lexarena/lista/potwierdz {token} — przycisk na stronie witryny (/lexarena/potwierdz) potwierdza wpis z rabatem.
 * Odsyłacz z wiadomości prowadzi na tę stronę: skaner poczty otwierający odsyłacz niczego nie potwierdza.
 */
export async function handlePotwierdzenieListy(request: Request, env: Env): Promise<Response> {
  let b: { token?: unknown };
  try { b = await request.json() as typeof b; } catch { return json({ ok: false, kod: "zly_json" }, 400); }
  const token = typeof b.token === "string" ? b.token : "";
  if (!/^[0-9a-f]{64}$/.test(token)) return json({ ok: false, kod: "nieprawidlowy" }, 400);
  const hash = await sha256Hex(token);
  await env.DB.prepare("UPDATE lexarena_lista SET potwierdzono_at = ? WHERE token_hash = ? AND potwierdzono_at IS NULL")
    .bind(Date.now(), hash).run();
  const potwierdzony = await env.DB.prepare("SELECT 1 AS jest FROM lexarena_lista WHERE token_hash = ? AND potwierdzono_at IS NOT NULL")
    .bind(hash).first<{ jest: number }>();
  return potwierdzony ? json({ ok: true }) : json({ ok: false, kod: "nieprawidlowy" }, 404);
}

function losowyToken(): string {
  const bajty = crypto.getRandomValues(new Uint8Array(32));
  return [...bajty].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** Dane raportu do PDF: wynik w układzie raportu analizy (generator PDF) — tylko dla witryny (X-Worker-Secret + token). */
export async function handleRaportDlaWitryny(id: string, request: Request, env: Env): Promise<Response> {
  const podany = request.headers.get("X-Worker-Secret") || "";
  if (!env.WORKER_SECRET || !rownyStaly(podany, env.WORKER_SECRET)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const token = new URL(request.url).searchParams.get("token") || "";
  const w = await sesjaZDostepem(env, id, token);
  if (!w || !w.sesja.raport) return json({ ok: false, kod: "brak_raportu" }, 404);
  // Ta sama kontrola okresu dostępu co przy odczycie sesji: PDF raportu nie jest furtką po wygaśnięciu (SEC-05).
  if (!dostepAktywny(w.dostep, Date.now())) return json({ ok: false, kod: "dostep_wygasl" }, 403);
  let raport: { ocena?: unknown; skrypt?: unknown };
  try { raport = JSON.parse(w.sesja.raport) as typeof raport; } catch { return json({ ok: false, kod: "brak_raportu" }, 404); }
  if (!raport.ocena || !raport.skrypt) return json({ ok: false, kod: "raport_niekompletny" }, 409);
  return json({ ok: true, sesjaId: w.sesja.id, kategoria: w.sesja.kategoria, utworzono: w.sesja.created_at, raport });
}
