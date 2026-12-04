// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import { rowneStalyCzas, sekretZgodny } from "../lib/auth";
import { produkt } from "../lib/produkty";
import {
  koniecTygodnia, planUzytkownika, planWygasly, saldo, SQL_BAJTY_SPRAWY, SQL_ZAJETA_PRZESTRZEN, zachowajSprawe, zajetaPrzestrzen,
  zuzycieTygodnia, zuzyjZapytanie, zwrocZapytanie,
} from "../lib/plan-konta";
import { ALLOWED_MIME_TYPES, dolaczPlikDoSprawy, zawartoscZgodnaZTypem } from "./cases";
import { kontoZSesji } from "./produkty";
import { blad as bladDziennika, zapiszZdarzenie } from "../lib/dziennik";
import { REPLY_TO_DEFAULT, wyslijPoczte } from "../lib/resend";
import { templateZamowienieEksportu } from "../lib/email-templates";
import { CENA_EKSPORTU_NETTO_GR, opisKwoty } from "../lib/produkty";
import { kontoB2B } from "../lib/kredyty-b2b";
import { OKRESY_DNI } from "../lib/retencja";

/**
 * Zaplecze konta klienta: stan planu, przestrzeń na pliki (pliki, notatki, eksporty z bazy LEX,
 * zachowane analizy), dołączanie plików z przestrzeni do zlecenia analizy, zamówienia konta oraz
 * zużycie zapytań wyszukiwarki AI (wywoływane przez serwer witryny z sekretem i ciasteczkiem sesji).
 */

const MB = 1024 * 1024;
const MAKS_ROZMIAR_PLIKU = 20 * MB;
// Notatka to plik tekstowy: ten sam techniczny sufit co plik (20 MB, rejestr § 4 pkt 2).
// Ogranicza ją przede wszystkim przestrzeń konta zgodnie z planem. Liczby pozycji
// w przestrzeni nie ograniczamy; stała poniżej to wyłącznie górna granica jednej
// odpowiedzi wykazu (rozmiar odpowiedzi D1), nie limit konta.
const MAKS_NOTATKI_B = MAKS_ROZMIAR_PLIKU;
const MAKS_POZYCJI_W_WYKAZIE = 20000;
const WZOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TYPY_PRZESTRZENI = [...ALLOWED_MIME_TYPES];
const RODZAJE = ["plik", "notatka", "eksport-lex"] as const;
type RodzajPozycji = typeof RODZAJE[number];

function json(dane: unknown, status = 200, naglowki: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(dane), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...naglowki } });
}

const BRAK_SESJI = () => json({ error: "Zaloguj się, aby korzystać z konta.", kod: "wymagane_konto" }, 401);

interface PozycjaPrzestrzeni {
  id: string;
  rodzaj: RodzajPozycji;
  nazwa: string;
  typ: string;
  rozmiar: number;
  klucz: string;
  zrodlo: string | null;
  created_at: number;
  updated_at: number;
}

function czytelnyRozmiar(b: number): string {
  return b >= MB ? `${(b / MB).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

function oczyscNazwe(nazwa: string, zapas: string): string {
  return nazwa.replace(/[\u0000-\u001f\u007f/\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200) || zapas;
}

function oczyscZrodlo(wartosc: unknown): string | null {
  if (typeof wartosc !== "string" || !wartosc.trim()) return null;
  try {
    const obiekt = JSON.parse(wartosc) as Record<string, unknown>;
    if (!obiekt || typeof obiekt !== "object" || Array.isArray(obiekt)) return null;
    const czyste: Record<string, string> = {};
    for (const [k, v] of Object.entries(obiekt).slice(0, 8)) {
      if (/^[a-z_]{1,30}$/.test(k) && (typeof v === "string" || typeof v === "number")) czyste[k] = String(v).slice(0, 300);
    }
    return Object.keys(czyste).length ? JSON.stringify(czyste) : null;
  } catch {
    return null;
  }
}

// ─── Stan konta ─────────────────────────────────────────────────────────

/** GET /konto/stan — plan, przestrzeń i wyszukiwarka AI. Odpowiedź nie zawiera przelicznika kredytów. */
async function stanKonta(request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  const teraz = Date.now();
  const { plan, abonament, dostep, przyznany } = await planUzytkownika(env, u.id, teraz);
  const [zajete, plikow, wykorzystane, zapytania, kredyty] = await Promise.all([
    zajetaPrzestrzen(env, u.id),
    env.DB.prepare("SELECT COUNT(*) AS n FROM konto_pliki WHERE user_id = ? AND status = 'gotowy'").bind(u.id).first<{ n: number }>(),
    zuzycieTygodnia(env, u.id, teraz),
    saldo(env, u.id, "zapytania"),
    saldo(env, u.id, "kredyty"),
  ]);
  const p = abonament ? produkt(abonament.produkt_id) : null;
  // Plan konta nieopłacany: zawartość przestrzeni zapisana przed końcem planu znika 30 dni po nim (lib/retencja.ts).
  const wygasly = !dostep && !przyznany && abonament ? await planWygasly(env, u.id, teraz) : null;
  return json({
    email: u.email,
    plan: {
      id: plan.id, nazwa: plan.nazwa, przestrzenB: plan.przestrzenB, zapytanAiTydzien: plan.zapytanAiTydzien, przyznany,
      abonament: !przyznany && abonament && p ? {
        produktId: p.id, nazwa: p.nazwa, status: abonament.status, dostep, oplaconyDo: abonament.oplacony_do,
        rezygnacjaAt: abonament.rezygnacja_at, okresMiesiecy: p.okresMiesiecy ?? 1,
      } : null,
    },
    przestrzen: {
      zajeteB: zajete, limitB: plan.przestrzenB, plikow: plikow?.n ?? 0, przekroczona: zajete > plan.przestrzenB,
      koniecPlanuAt: wygasly?.koniec ?? null,
      usuwanaPo: wygasly ? wygasly.koniec + OKRESY_DNI.przestrzenPoPlanie * 24 * 60 * 60 * 1000 : null,
      terminMinal: wygasly ? wygasly.koniec + OKRESY_DNI.przestrzenPoPlanie * 24 * 60 * 60 * 1000 <= teraz : false,
    },
    lexAi: {
      limitTygodniowy: plan.zapytanAiTydzien,
      wykorzystaneWTygodniu: Math.min(wykorzystane, plan.zapytanAiTydzien),
      odnowienieAt: koniecTygodnia(teraz),
      zapytaniaJednorazowe: Math.max(0, zapytania),
      kredyty: Math.max(0, kredyty),
    },
  });
}

// ─── Przestrzeń: wykaz, zapis, pobranie, usunięcie ──────────────────────

async function wykazPrzestrzeni(request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  const pozycje = await env.DB.prepare(
    `SELECT id, rodzaj, nazwa, typ, rozmiar, zrodlo, created_at, updated_at FROM konto_pliki
     WHERE user_id = ? AND status = 'gotowy' ORDER BY created_at DESC LIMIT ${MAKS_POZYCJI_W_WYKAZIE}`,
  ).bind(u.id).all<Omit<PozycjaPrzestrzeni, "klucz">>();
  const analizy = await env.DB.prepare(
    `SELECT id, category, plan, konto_bajty, konto_zachowane_at, created_at FROM cases
     WHERE user_id = ? AND konto_zachowane_at IS NOT NULL ORDER BY konto_zachowane_at DESC LIMIT 500`,
  ).bind(u.id).all();
  return json({
    pozycje: (pozycje.results ?? []).map((p) => ({ ...p, zrodlo: p.zrodlo ? JSON.parse(p.zrodlo) : null })),
    analizy: analizy.results ?? [],
  });
}

/**
 * Rezerwacja miejsca jednym zapytaniem: wpis „rezerwacja” powstaje tylko wtedy, gdy suma zajętej przestrzeni
 * z nową pozycją mieści się w limicie planu. Treść trafia do R2 dopiero po rezerwacji.
 */
async function zarezerwuj(
  env: Env, userId: string, limitB: number, poz: { id: string; rodzaj: RodzajPozycji; nazwa: string; typ: string; rozmiar: number; zrodlo: string | null },
): Promise<string | null> {
  const klucz = `konto/${userId}/${poz.id}`;
  const teraz = Date.now();
  const w = await env.DB.prepare(
    `INSERT INTO konto_pliki (id, user_id, rodzaj, nazwa, typ, rozmiar, klucz, zrodlo, status, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'rezerwacja', ?, ?
     WHERE ${SQL_ZAJETA_PRZESTRZEN} + ? <= ?`,
  ).bind(poz.id, userId, poz.rodzaj, poz.nazwa, poz.typ, poz.rozmiar, klucz, poz.zrodlo, teraz, teraz,
    userId, userId, poz.rozmiar, limitB).run();
  return (w.meta?.changes ?? 0) > 0 ? klucz : null;
}

async function brakMiejsca(env: Env, userId: string, limitB: number, rozmiar: number): Promise<Response> {
  const zajete = await zajetaPrzestrzen(env, userId);
  return json({
    error: `Brak miejsca w przestrzeni konta: zajęte ${czytelnyRozmiar(zajete)} z ${czytelnyRozmiar(limitB)}, `
      + `potrzeba ${czytelnyRozmiar(rozmiar)}. Usuń zbędne pliki albo wybierz wyższy plan.`,
    kod: "brak_miejsca", zajeteB: zajete, limitB,
  }, 413);
}

/** Zapis treści po rezerwacji; niepowodzenie usuwa rezerwację, a obiekt R2 (jeśli powstał) — też. */
async function zapiszTresc(env: Env, id: string, klucz: string, tresc: ReadableStream | ArrayBuffer | string, typ: string): Promise<boolean> {
  try {
    await env.FILES.put(klucz, tresc, { httpMetadata: { contentType: typ } });
    await env.DB.prepare("UPDATE konto_pliki SET status = 'gotowy', updated_at = ? WHERE id = ?").bind(Date.now(), id).run();
    return true;
  } catch (err) {
    try { await env.FILES.delete(klucz); } catch { /* obiekt usunie sprzątanie rezerwacji */ }
    await env.DB.prepare("DELETE FROM konto_pliki WHERE id = ?").bind(id).run();
    await bladDziennika(env, "przestrzen_konta_zapis", err);
    return false;
  }
}

/** POST /konto/pliki — plik z dysku albo eksport PDF z bazy LEX (multipart: file, rodzaj, zrodlo). */
async function wgrajPlik(request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  let dane: FormData;
  try { dane = await request.formData(); } catch { return json({ error: "Nieprawidłowe żądanie" }, 400); }
  const surowy = dane.get("file");
  if (!surowy || typeof surowy === "string") return json({ error: "Brak pliku" }, 400);
  const plik = surowy as unknown as File;
  if (plik.size === 0) return json({ error: "Plik jest pusty" }, 400);
  if (plik.size > MAKS_ROZMIAR_PLIKU) return json({ error: `Plik przekracza ${MAKS_ROZMIAR_PLIKU / MB} MB.`, kod: "plik_za_duzy" }, 413);
  const typ = (plik.type || "").split(";")[0].trim().toLowerCase();
  if (!TYPY_PRZESTRZENI.includes(typ)) {
    return json({ error: "Niedozwolony typ pliku. Akceptowane: PDF, JPEG, PNG, DOC, DOCX, TXT.", kod: "zly_typ" }, 400);
  }
  if (typ !== "text/plain") {
    const poczatek = new Uint8Array(await plik.slice(0, 1024).arrayBuffer());
    if (!zawartoscZgodnaZTypem(typ, poczatek)) return json({ error: "Zawartość pliku nie odpowiada jego typowi.", kod: "zly_typ" }, 400);
  }
  const rodzaj: RodzajPozycji = dane.get("rodzaj") === "eksport-lex" ? "eksport-lex" : "plik";
  const { plan } = await planUzytkownika(env, u.id);
  const id = crypto.randomUUID();
  const nazwa = oczyscNazwe(String(plik.name || ""), "dokument");
  const klucz = await zarezerwuj(env, u.id, plan.przestrzenB, {
    id, rodzaj, nazwa, typ: typ === "text/plain" ? "text/plain; charset=utf-8" : typ, rozmiar: plik.size, zrodlo: oczyscZrodlo(dane.get("zrodlo")),
  });
  if (!klucz) return brakMiejsca(env, u.id, plan.przestrzenB, plik.size);
  if (!(await zapiszTresc(env, id, klucz, plik.stream(), typ))) return json({ error: "Nie udało się zapisać pliku. Spróbuj ponownie." }, 500);
  return json({ ok: true, id, nazwa, rozmiar: plik.size });
}

/** POST /konto/notatki — nowa notatka (tytuł, treść, opcjonalnie źródło w bazie LEX). */
async function nowaNotatka(request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  let d: { tytul?: unknown; tresc?: unknown; zrodlo?: unknown };
  try { d = await request.json() as typeof d; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const tytul = oczyscNazwe(String(d.tytul ?? ""), "Notatka");
  const tresc = String(d.tresc ?? "").replace(/\u0000/g, "").trim();
  if (!tresc) return json({ error: "Notatka jest pusta." }, 400);
  const bajty = new TextEncoder().encode(`${tytul}\n\n${tresc}`);
  if (bajty.length > MAKS_NOTATKI_B) return json({ error: `Notatka jest zbyt długa (najwyżej ${MAKS_NOTATKI_B / MB} MB).`, kod: "za_dluga" }, 413);
  const { plan } = await planUzytkownika(env, u.id);
  const id = crypto.randomUUID();
  const zrodlo = typeof d.zrodlo === "object" && d.zrodlo ? oczyscZrodlo(JSON.stringify(d.zrodlo)) : oczyscZrodlo(d.zrodlo);
  const klucz = await zarezerwuj(env, u.id, plan.przestrzenB, { id, rodzaj: "notatka", nazwa: tytul, typ: "text/plain; charset=utf-8", rozmiar: bajty.length, zrodlo });
  if (!klucz) return brakMiejsca(env, u.id, plan.przestrzenB, bajty.length);
  if (!(await zapiszTresc(env, id, klucz, bajty.buffer as ArrayBuffer, "text/plain; charset=utf-8"))) {
    return json({ error: "Nie udało się zapisać notatki." }, 500);
  }
  return json({ ok: true, id, nazwa: tytul, rozmiar: bajty.length });
}

/** POST /konto/notatki/:id — zmiana treści notatki; różnica rozmiaru musi zmieścić się w limicie. */
async function zmienNotatke(id: string, request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  if (!WZOR_ID.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  let d: { tytul?: unknown; tresc?: unknown };
  try { d = await request.json() as typeof d; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const poz = await env.DB.prepare("SELECT id, nazwa, rozmiar, klucz FROM konto_pliki WHERE id = ? AND user_id = ? AND rodzaj = 'notatka' AND status = 'gotowy'")
    .bind(id, u.id).first<{ id: string; nazwa: string; rozmiar: number; klucz: string }>();
  if (!poz) return json({ error: "Nie znaleziono notatki" }, 404);
  const tytul = d.tytul === undefined ? poz.nazwa : oczyscNazwe(String(d.tytul), poz.nazwa);
  const tresc = String(d.tresc ?? "").replace(/\u0000/g, "").trim();
  if (!tresc) return json({ error: "Notatka jest pusta." }, 400);
  const bajty = new TextEncoder().encode(`${tytul}\n\n${tresc}`);
  if (bajty.length > MAKS_NOTATKI_B) return json({ error: `Notatka jest zbyt długa (najwyżej ${MAKS_NOTATKI_B / MB} MB).`, kod: "za_dluga" }, 413);
  const { plan } = await planUzytkownika(env, u.id);
  const zmiana = await env.DB.prepare(
    `UPDATE konto_pliki SET nazwa = ?, rozmiar = ?, updated_at = ?
     WHERE id = ? AND user_id = ? AND (? <= rozmiar OR ${SQL_ZAJETA_PRZESTRZEN} - rozmiar + ? <= ?)`,
  ).bind(tytul, bajty.length, Date.now(), id, u.id, bajty.length, u.id, u.id, bajty.length, plan.przestrzenB).run();
  if ((zmiana.meta?.changes ?? 0) === 0) return brakMiejsca(env, u.id, plan.przestrzenB, bajty.length - poz.rozmiar);
  await env.FILES.put(poz.klucz, bajty.buffer as ArrayBuffer, { httpMetadata: { contentType: "text/plain; charset=utf-8" } });
  return json({ ok: true, id, nazwa: tytul, rozmiar: bajty.length });
}

function nazwaWNaglowku(nazwa: string): string {
  const ascii = nazwa.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L")
    .replace(/[^A-Za-z0-9._ -]/g, "_").slice(0, 120) || "plik";
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nazwa.slice(0, 200))}`;
}

const ROZSZERZENIA: Record<string, string> = {
  "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png", "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
};

/** GET /konto/pliki/:id/pobierz — treść pozycji wyłącznie dla właściciela, zawsze jako załącznik. */
async function pobierz(id: string, request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  if (!WZOR_ID.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const poz = await env.DB.prepare("SELECT nazwa, typ, rodzaj, klucz FROM konto_pliki WHERE id = ? AND user_id = ? AND status = 'gotowy'")
    .bind(id, u.id).first<{ nazwa: string; typ: string; rodzaj: string; klucz: string }>();
  if (!poz) return json({ error: "Nie znaleziono pliku" }, 404);
  const obiekt = await env.FILES.get(poz.klucz);
  if (!obiekt) return json({ error: "Nie znaleziono pliku" }, 404);
  const typ = poz.typ.split(";")[0];
  const rozszerzenie = typ === "text/plain" ? ".txt" : ROZSZERZENIA[typ] ?? "";
  const nazwa = poz.nazwa.toLowerCase().endsWith(rozszerzenie) ? poz.nazwa : `${poz.nazwa}${rozszerzenie}`;
  return new Response(obiekt.body, {
    headers: { "Content-Type": poz.typ, "Content-Disposition": nazwaWNaglowku(nazwa), "Cache-Control": "private, no-store" },
  });
}

/** POST /konto/pliki/:id/usun — usunięcie pozycji z przestrzeni (najpierw R2, potem wpis). */
async function usun(id: string, request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  if (!WZOR_ID.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const poz = await env.DB.prepare("SELECT klucz FROM konto_pliki WHERE id = ? AND user_id = ?").bind(id, u.id).first<{ klucz: string }>();
  if (!poz) return json({ error: "Nie znaleziono pliku" }, 404);
  await env.FILES.delete(poz.klucz);
  await env.DB.prepare("DELETE FROM konto_pliki WHERE id = ? AND user_id = ?").bind(id, u.id).run();
  return json({ ok: true });
}

// ─── Pliki z przestrzeni w zleceniu analizy ─────────────────────────────

/**
 * POST /konto/pliki/do-sprawy — kopiuje wskazane pliki z przestrzeni do sprawy zleconej z panelu.
 * Sprawa musi należeć do konta albo być zgłoszona na jego adres, a żądanie musi znać token sprawy.
 */
async function doSprawy(request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  let d: { caseId?: unknown; accessToken?: unknown; pliki?: unknown };
  try { d = await request.json() as typeof d; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const caseId = String(d.caseId ?? "");
  const token = String(d.accessToken ?? "");
  const ids = Array.isArray(d.pliki) ? d.pliki.filter((x): x is string => typeof x === "string" && WZOR_ID.test(x)) : [];
  if (!WZOR_ID.test(caseId) || !ids.length) return json({ error: "Wskaż sprawę i pliki." }, 400);
  const sprawa = await env.DB.prepare("SELECT email, user_id, access_token FROM cases WHERE id = ?")
    .bind(caseId).first<{ email: string; user_id: string | null; access_token: string | null }>();
  const wlasna = !!sprawa && (sprawa.user_id === u.id || (!sprawa.user_id && sprawa.email.trim().toLowerCase() === u.email.trim().toLowerCase()));
  if (!sprawa || !wlasna || !sprawa.access_token || !(await rowneStalyCzas(token, sprawa.access_token))) {
    return json({ error: "Brak uprawnień do tej sprawy" }, 403);
  }
  const wyniki: Array<{ id: string; ok: boolean; blad?: string }> = [];
  for (const id of ids) {
    const poz = await env.DB.prepare("SELECT nazwa, typ, rozmiar, klucz FROM konto_pliki WHERE id = ? AND user_id = ? AND status = 'gotowy'")
      .bind(id, u.id).first<{ nazwa: string; typ: string; rozmiar: number; klucz: string }>();
    if (!poz) { wyniki.push({ id, ok: false, blad: "Nie znaleziono pliku" }); continue; }
    const obiekt = await env.FILES.get(poz.klucz);
    if (!obiekt) { wyniki.push({ id, ok: false, blad: "Nie znaleziono pliku" }); continue; }
    const typ = poz.typ.split(";")[0];
    const nazwa = poz.nazwa.toLowerCase().endsWith(ROZSZERZENIA[typ] ?? "") ? poz.nazwa : `${poz.nazwa}${ROZSZERZENIA[typ] ?? ""}`;
    const w = await dolaczPlikDoSprawy(env, caseId, { nazwa, typ, rozmiar: poz.rozmiar, tresc: await obiekt.arrayBuffer() });
    wyniki.push(w.ok ? { id, ok: true } : { id, ok: false, blad: w.blad });
  }
  // Sprawa zlecona z panelu należy do konta od chwili dołączenia plików (wynik widoczny w panelu bez tokenu).
  if (!sprawa.user_id) await env.DB.prepare("UPDATE cases SET user_id = ? WHERE id = ? AND user_id IS NULL").bind(u.id, caseId).run();
  return json({ ok: wyniki.every((w) => w.ok), wyniki }, wyniki.some((w) => w.ok) ? 200 : 409);
}

// ─── Analizy w przestrzeni konta ────────────────────────────────────────

async function zachowaj(caseId: string, request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  if (!WZOR_ID.test(caseId)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const { plan } = await planUzytkownika(env, u.id);
  if (await zachowajSprawe(env, caseId, u.id, plan.przestrzenB)) return json({ ok: true });
  const s = await env.DB.prepare(`SELECT status, result IS NOT NULL AS tresc, konto_zachowane_at, ${SQL_BAJTY_SPRAWY} AS bajty FROM cases WHERE id = ? AND user_id = ?`)
    .bind(caseId, u.id).first<{ status: string; tresc: number; konto_zachowane_at: number | null; bajty: number }>();
  if (!s) return json({ error: "Nie znaleziono sprawy" }, 404);
  if (s.konto_zachowane_at) return json({ ok: true });
  if (s.status !== "completed" || !s.tresc) return json({ error: "W przestrzeni można zachować zakończoną analizę, której treść nie została jeszcze usunięta.", kod: "niedostepna" }, 409);
  return brakMiejsca(env, u.id, plan.przestrzenB, Number(s.bajty));
}

/**
 * Zwolnienie analizy z przestrzeni: od tej chwili biegnie standardowy 30-dniowy okres przechowywania.
 * Znacznik konto_zwolniona_at nie pozwala retencji przenieść analizy z powrotem do przestrzeni.
 */
async function zwolnij(caseId: string, request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  if (!WZOR_ID.test(caseId)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const teraz = Date.now();
  const w = await env.DB.prepare(
    `UPDATE cases SET konto_zachowane_at = NULL, konto_bajty = 0, konto_zwolniona_at = ?, updated_at = ?
     WHERE id = ? AND user_id = ? AND konto_zachowane_at IS NOT NULL`,
  ).bind(teraz, teraz, caseId, u.id).run();
  return (w.meta?.changes ?? 0) > 0 ? json({ ok: true, usunieciePo: teraz + 30 * 24 * 60 * 60 * 1000 }) : json({ error: "Nie znaleziono analizy w przestrzeni" }, 404);
}

// ─── Zamówienia konta ───────────────────────────────────────────────────

async function zamowienia(request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  const wiersze = await env.DB.prepare(
    `SELECT id, produkt_id, kwota_gr, waluta, status, platnosc, access_token, created_at FROM zamowienia_produktow
     WHERE (user_id = ? OR lower(email) = ?) AND status != 'oczekuje' ORDER BY created_at DESC LIMIT 100`,
  ).bind(u.id, u.email.trim().toLowerCase()).all<{ id: string; produkt_id: string; kwota_gr: number; waluta: string; status: string; platnosc: string | null; access_token: string; created_at: number }>();
  return json({
    zamowienia: (wiersze.results ?? []).map((z) => ({
      id: z.id, produkt: produkt(z.produkt_id)?.nazwa ?? z.produkt_id, produktId: z.produkt_id, kwotaGr: z.kwota_gr, waluta: z.waluta,
      status: z.status, platnosc: z.platnosc, token: z.access_token, createdAt: z.created_at,
    })),
  });
}

// ─── Zamówienie eksportu danych konta ───────────────────────────────────

const MAKS_UWAG = 2000;

/**
 * POST /konto/eksport-danych — zamówienie odpłatnego eksportu danych konta. Adres pochodzi z sesji,
 * zgłoszenie trafia mailem do obsługi serwisu; płatność obsługa uzgadnia z klientem przed wykonaniem eksportu.
 */
async function zamowEksport(request: Request, env: Env): Promise<Response> {
  const u = await kontoZSesji(request, env);
  if (!u) return BRAK_SESJI();
  let dane: { zgodaNaPlatnosc?: unknown; uwagi?: unknown };
  try { dane = (await request.json()) as typeof dane; } catch { return json({ error: "Nieprawidłowe żądanie." }, 400); }
  if (dane?.zgodaNaPlatnosc !== true) {
    return json({ error: "Zaznacz zgodę na płatność za eksport danych.", kod: "brak_zgody" }, 400);
  }
  const uwagi = String(dane.uwagi ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim();
  if (uwagi.length > MAKS_UWAG) return json({ error: `Uwagi są zbyt długie (najwyżej ${MAKS_UWAG} znaków).`, kod: "uwagi_za_dlugie" }, 400);
  const teraz = Date.now();
  const tpl = templateZamowienieEksportu(u.email, `${opisKwoty(CENA_EKSPORTU_NETTO_GR, "pln")} netto + VAT 23%`, uwagi, teraz);
  const wynik = await wyslijPoczte(env, "eksport-danych", { to: REPLY_TO_DEFAULT, subject: tpl.subject, html: tpl.html, replyTo: u.email });
  if (!wynik.ok) {
    return json({ error: `Nie udało się wysłać zamówienia. Napisz na ${REPLY_TO_DEFAULT}.`, kod: "wysylka_nieudana" }, 502);
  }
  await zapiszZdarzenie(env, "konto.eksport_zamowiony", { kod: "eksport-danych" });
  return json({ ok: true });
}

// ─── Wyszukiwarka AI: zużycie i zwrot zapytania (serwer witryny) ────────

async function zuzyj(request: Request, env: Env): Promise<Response> {
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const u = await kontoZSesji(request, env);
  if (!u) return json({ ok: false, kod: "wymagane_konto", error: "Wyszukiwarka z asystentem wymaga konta." }, 401);
  let trasa = "";
  try { trasa = String(((await request.json()) as { trasa?: unknown }).trasa ?? "").slice(0, 40); } catch { /* trasa opcjonalna */ }
  const teraz = Date.now();
  const { plan } = await planUzytkownika(env, u.id, teraz);
  const konto = (await kontoB2B(env, u.id)) ? "b2b" : "prywatne";
  const wynik = await zuzyjZapytanie(env, u.id, plan, trasa || "nieznana", teraz, konto);
  if (!wynik) {
    return json({
      ok: false, kod: "limit_wyczerpany", odnowienieAt: plan.zapytanAiTydzien > 0 ? koniecTygodnia(teraz) : null,
      error: plan.zapytanAiTydzien > 0
        ? "Limit zapytań do wyszukiwarki z asystentem w tym tygodniu został wykorzystany. Dokup zapytania albo kredyty w panelu konta."
        : "Wyszukiwarka z asystentem jest dostępna w planach płatnych albo po dokupieniu zapytań lub kredytów w panelu konta.",
    }, 402);
  }
  return json({ ok: true, id: wynik.id, zrodlo: wynik.zrodlo });
}

async function zwrot(request: Request, env: Env): Promise<Response> {
  if (!(await sekretZgodny(request, env.WORKER_SECRET))) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const u = await kontoZSesji(request, env);
  if (!u) return json({ ok: false, kod: "wymagane_konto" }, 401);
  let id = "";
  try { id = String(((await request.json()) as { id?: unknown }).id ?? ""); } catch { return json({ ok: false }, 400); }
  if (!WZOR_ID.test(id)) return json({ ok: false }, 400);
  return json({ ok: await zwrocZapytanie(env, u.id, id) });
}

/** Rozdział tras konta; null = ścieżka nie należy do konta. */
export async function obsluzKonto(path: string, metoda: string, request: Request, env: Env): Promise<Response | null> {
  if (metoda === "GET" && path === "/konto/stan") return stanKonta(request, env);
  if (metoda === "GET" && path === "/konto/pliki") return wykazPrzestrzeni(request, env);
  if (metoda === "POST" && path === "/konto/pliki") return wgrajPlik(request, env);
  if (metoda === "POST" && path === "/konto/pliki/do-sprawy") return doSprawy(request, env);
  if (metoda === "GET" && path === "/konto/zamowienia") return zamowienia(request, env);
  if (metoda === "POST" && path === "/konto/notatki") return nowaNotatka(request, env);
  if (metoda === "POST" && path === "/konto/eksport-danych") return zamowEksport(request, env);
  if (metoda === "POST" && path === "/internal/lex-ai/zuzyj") return zuzyj(request, env);
  if (metoda === "POST" && path === "/internal/lex-ai/zwrot") return zwrot(request, env);
  const czlony = path.split("/");
  // /konto/<zasob>/<id>[/<czynnosc>]
  if (czlony[1] !== "konto" || czlony.length < 4 || czlony.length > 5) return null;
  const [, , zasob, id, czynnosc] = czlony;
  if (zasob === "pliki" && czynnosc === "pobierz" && metoda === "GET") return pobierz(id, request, env);
  if (zasob === "pliki" && czynnosc === "usun" && metoda === "POST") return usun(id, request, env);
  if (zasob === "notatki" && czynnosc === undefined && metoda === "POST") return zmienNotatke(id, request, env);
  if (zasob === "sprawy" && czynnosc === "zachowaj" && metoda === "POST") return zachowaj(id, request, env);
  if (zasob === "sprawy" && czynnosc === "zwolnij" && metoda === "POST") return zwolnij(id, request, env);
  return null;
}
