// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import type { KontekstWykonania } from "../lib/ctx";
import { authenticate, createMagicToken, sha256Hex } from "../lib/auth";
import { alertOperatora } from "../lib/alert-operatora";
import { wyslijPoczte } from "../lib/resend";
import { templateSignupVerify } from "../lib/email-templates";
import {
  templateAbonamentRezygnacja, templateAbonamentZakonczony, templateAbonamentZalegly,
  templateOperatorProdukt, templatePotwierdzenieProduktu,
} from "../lib/email-produkty";
import {
  cenaProduktu, dodajMiesiace, kluczRezerwacji, nettoProduktu, nettoZBrutto, platnoscZgodna, produkt, PRODUKTY, rodzinaAbonamentu,
  rozbicieCenyDoKasy, sqlRodziny,
  type Produkt, type RodzinaAbonamentu,
} from "../lib/produkty";
import { DOMENA_USUNIETYCH } from "../lib/konto";
import { analyzeCase } from "./analyze";
import { zapiszZdarzenie } from "../lib/dziennik";
import { ADRES_STREFY_KLIENTA } from "../lib/pochodzenie";
import { EMAIL_RE, odczytajZgody, VALID_CATEGORIES } from "./cases";

/**
 * Zamówienia produktów spoza kreatora (abonamenty B2B, Pakiet rodzinny, LexArena, analiza VIP):
 * zamówienie ze zgodami, stan dla strony po płatności, dane sesji dla witryny, webhook Stripe,
 * wykaz i obsługa dla operatora.
 */

const FRONTEND = "https://e-kancelaria.app";
const SIGNUP_TTL_MS = 24 * 60 * 60 * 1000;
const GODZIN_MS = 60 * 60 * 1000;
const MINUT_MS = 60 * 1000;
// Sesja kasy abonamentu wygasa po 31 min (Stripe: minimum 30 min); witryna ustawia expires_at
// z odpowiedzi Workera. Rezerwacja adresu trwa dłużej o czas dostarczenia webhooka; każde
// ponowne otwarcie kasy ją odnawia, a checkout.session.expired zwalnia ją od razu.
export const SESJA_ABONAMENTU_MS = 31 * MINUT_MS;
const REZERWACJA_ABONAMENTU_MS = 45 * MINUT_MS;
// Płatność z opóźnionym rozliczeniem (SEPA) trzyma rezerwację do rozstrzygnięcia, ale nie
// bezterminowo: zgubione zdarzenie nie może na stałe zablokować zakupu dla adresu.
const REZERWACJA_ROZLICZENIA_MS = 21 * 24 * GODZIN_MS;
export const ZNACZNIK_NIEUDANEJ_SESJI = "nieudana-sesja:";
// Rabat early-access LexArena przypisany do jednego zamówienia (PŁ-05); po tym czasie bez płatności wraca do puli.
const REZERWACJA_RABATU_MS = 24 * GODZIN_MS;
// Statusy abonamentu, które trzymają subskrypcję w Stripe (blokują nowy zakup; usunięcie konta je anuluje).
export const STATUSY_TRWAJACE = "('aktywny', 'zalegly', 'rezygnacja', 'wstrzymany')";
const PRZYPOMNIENIE_PRZED_TERMINEM_MS = 12 * GODZIN_MS;
const MIN_OPIS_VIP = 40;
const MAKS_OPIS = 8000;

type Obiekt = Record<string, unknown>;

function json(dane: unknown, status = 200): Response {
  return new Response(JSON.stringify(dane), { status, headers: { "Content-Type": "application/json" } });
}

function tekst(v: unknown): string | null {
  return typeof v === "string" && v ? v : null;
}

function losowyToken(): string {
  const bajty = new Uint8Array(32);
  crypto.getRandomValues(bajty);
  return Array.from(bajty).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Jedna rezerwacja emaila obejmuje oczekujące checkouty i aktywny abonament jednej rodziny: plan konta
 * ma klucz „konto:<adres>”, więc nie blokuje abonamentu analiz dla tego samego adresu (i odwrotnie).
 */
async function rezerwujAbonament(
  env: Env, email: string, zamowienieId: string, wygasaAt: number | null, rodzina: RodzinaAbonamentu, teraz = Date.now(),
): Promise<boolean> {
  const wynik = await env.DB.prepare(
    `INSERT INTO abonament_rezerwacje (email, zamowienie_id, wygasa_at, updated_at)
     SELECT ?, ?, ?, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM abonamenty a WHERE lower(a.email) = lower(?)
         AND a.status IN ${STATUSY_TRWAJACE} AND a.zamowienie_id != ? AND ${sqlRodziny(rodzina, "a")}
     )
     ON CONFLICT(email) DO UPDATE SET
       zamowienie_id = excluded.zamowienie_id,
       wygasa_at = excluded.wygasa_at,
       updated_at = excluded.updated_at
     WHERE abonament_rezerwacje.zamowienie_id = excluded.zamowienie_id
        OR (abonament_rezerwacje.wygasa_at IS NOT NULL AND abonament_rezerwacje.wygasa_at <= ?)`,
  ).bind(kluczRezerwacji(email, rodzina), zamowienieId, wygasaAt, teraz, email, zamowienieId, teraz).run();
  return (wynik.meta?.changes ?? 0) > 0;
}

/** Zamówienie ma najwyżej jedną rezerwację (zamowienie_id jest unikalne), niezależnie od klucza adresu. */
async function zwolnijRezerwacjeAbonamentu(env: Env, zamowienieId: string): Promise<void> {
  await env.DB.prepare("DELETE FROM abonament_rezerwacje WHERE zamowienie_id = ?").bind(zamowienieId).run();
}

export function rownyStaly(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function zSekretem(request: Request, env: Env): boolean {
  const podany = request.headers.get("X-Worker-Secret") || "";
  return !!env.WORKER_SECRET && rownyStaly(podany, env.WORKER_SECRET);
}

/** Aktywne (nieusunięte) konto zalogowane ciasteczkiem sesji. */
export async function kontoZSesji(request: Request, env: Env): Promise<{ id: string; email: string } | null> {
  const sesja = await authenticate(request, env.JWT_SECRET, env.DB);
  if (!sesja) return null;
  const konto = await env.DB.prepare("SELECT id, email FROM users WHERE id = ? AND email NOT LIKE ?")
    .bind(sesja.sub, `%${DOMENA_USUNIETYCH}`).first<{ id: string; email: string }>();
  return konto ?? null;
}

function adresOperatora(env: Env): string {
  return (env.ALERT_EMAIL || "support@e-kancelaria.app").trim();
}

interface Zamowienie {
  id: string;
  produkt_id: string;
  rodzaj: string;
  email: string;
  user_id: string | null;
  kwota_gr: number;
  cena_bazowa_gr: number;
  waluta: string;
  rabat: string | null;
  status: string;
  access_token: string;
  case_id: string | null;
  dane: string | null;
  zgody_at: number | null;
  zgody_wersja: string | null;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  platnosc: string | null;
  obsluga_status: string | null;
  obsluga_termin_do: number | null;
  realizacja_at: number | null;
  created_at: number;
}

const KOLUMNY_ZAMOWIENIA = `id, produkt_id, rodzaj, email, user_id, kwota_gr, cena_bazowa_gr, waluta, rabat, status, access_token, case_id,
  dane, zgody_at, zgody_wersja, stripe_session_id, stripe_payment_intent, stripe_subscription_id, stripe_customer_id, platnosc,
  obsluga_status, obsluga_termin_do, realizacja_at, created_at`;

export async function wczytajZamowienie(env: Env, id: string): Promise<Zamowienie | null> {
  return env.DB.prepare(`SELECT ${KOLUMNY_ZAMOWIENIA} FROM zamowienia_produktow WHERE id = ?`).bind(id).first<Zamowienie>();
}

function daneZamowienia(z: Zamowienie): Record<string, unknown> {
  try {
    const w = JSON.parse(z.dane || "{}");
    return w && typeof w === "object" && !Array.isArray(w) ? w as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

// ─── GET /oferta/produkty ───────────────────────────────────────────────

export async function handleOfertaProduktow(env: Env): Promise<Response> {
  const wynik = [];
  for (const p of Object.values(PRODUKTY)) {
    const cena = await cenaProduktu(env.DB, p);
    wynik.push({
      id: p.id, nazwa: p.nazwa, rodzaj: p.rodzaj, dostepny: cena !== null,
      kwotaGr: cena?.kwotaGr ?? null, waluta: cena?.waluta ?? p.waluta,
      cenaWczesnaGr: p.cenaWczesnaGr ?? null, cenaWczesnaNettoGr: p.cenaWczesnaNettoGr ?? null,
      cenaNettoGr: p.cenaNettoGr ?? (cena ? nettoZBrutto(cena.bazaGr) : null), okresMiesiecy: p.rodzaj === "abonament" ? p.okresMiesiecy ?? 1 : null,
      wymagaKonta: !!p.wymagaKonta,
    });
  }
  return new Response(JSON.stringify({ produkty: wynik }), {
    status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=30" },
  });
}

// ─── POST /produkty/zamow ───────────────────────────────────────────────

interface DaneZamowienia {
  produkt?: unknown;
  email?: unknown;
  zgody?: Record<string, unknown>;
  dane?: Record<string, unknown>;
}

function oczyscDane(p: Produkt, wejscie: Record<string, unknown> | undefined): { dane: Record<string, string>; blad?: string } {
  const w = wejscie && typeof wejscie === "object" ? wejscie : {};
  const dane: Record<string, string> = {};
  const pole = (k: string, max: number): string => String(w[k] ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
  if (p.grupa === "b2b") {
    const firma = pole("firma", 200);
    if (firma.length < 2) return { dane, blad: "Podaj nazwę kancelarii albo firmy." };
    dane.firma = firma;
    const nip = pole("nip", 20).replace(/[\s-]/g, "");
    if (nip) {
      if (!/^\d{10}$/.test(nip)) return { dane, blad: "NIP powinien mieć 10 cyfr." };
      dane.nip = nip;
    }
  }
  if (p.wymagaSprawy) {
    const kategoria = pole("kategoria", 40);
    if (!VALID_CATEGORIES.includes(kategoria as typeof VALID_CATEGORIES[number])) return { dane, blad: "Wybierz rodzaj sprawy." };
    const opis = String(w.opis ?? "").trim().slice(0, MAKS_OPIS);
    if (opis.length < MIN_OPIS_VIP) return { dane, blad: `Opisz sprawę (co najmniej ${MIN_OPIS_VIP} znaków).` };
    dane.kategoria = kategoria;
    dane.opis = opis;
  }
  return { dane };
}

export async function handleZamowProdukt(request: Request, env: Env): Promise<Response> {
  const dlugosc = parseInt(request.headers.get("content-length") || "0", 10);
  if (dlugosc > 65_536) return json({ error: "Zbyt duże żądanie" }, 413);
  let body: DaneZamowienia;
  try { body = await request.json() as DaneZamowienia; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }

  const p = produkt(body.produkt);
  if (!p) return json({ error: "Nieznany produkt", kod: "nieznany_produkt" }, 400);
  let email = String(body.email ?? "").trim().toLowerCase();
  let userId: string | null = null;
  if (p.wymagaKonta) {
    // Plan konta i kredyty należą do konta: adres i właściciel pochodzą z sesji, nie z formularza.
    const konto = await kontoZSesji(request, env);
    if (!konto) return json({ error: "Zaloguj się, aby kupić plan konta albo kredyty.", kod: "wymagane_konto" }, 401);
    email = konto.email;
    userId = konto.id;
  }
  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: "Nieprawidłowy adres e-mail" }, 400);
  const zgody = odczytajZgody(body.zgody);
  if (!zgody) {
    return json({ error: "Zaznacz wymagane zgody i oświadczenia przed przejściem do płatności.", kod: "brak_zgod" }, 400);
  }
  const id = crypto.randomUUID();
  let cena = await cenaProduktu(env.DB, p, email);
  // Rabat z listy oczekujących jest jednorazowy: przypisujemy go temu zamówieniu atomowo; gdy trzyma go
  // inne (jeszcze nieopłacone) zamówienie tego adresu, to zamówienie dostaje cenę regularną (PŁ-05).
  if (cena?.rabat === "early-access" && !(await rezerwujRabat(env, email, id, Date.now()))) {
    cena = await cenaProduktu(env.DB, p);
  }
  if (!cena) {
    return json({
      error: "Zakup tego produktu przez stronę nie jest jeszcze włączony. Napisz do nas przez formularz kontaktowy (e-kancelaria.app/kontakt) albo na support@e-kancelaria.app, a przygotujemy ofertę.",
      kod: "niedostepny",
    }, 409);
  }
  const { dane, blad } = oczyscDane(p, body.dane);
  if (blad) return json({ error: blad, kod: "bledne_dane" }, 400);

  if (p.rodzaj === "abonament") {
    const rodzina = rodzinaAbonamentu(p.id);
    // Plan konta należy do konta: po zmianie adresu konta wiersz abonamentu ma jeszcze stary adres.
    const aktywny = await env.DB.prepare(
      `SELECT 1 AS jest FROM abonamenty WHERE (lower(email) = ? OR (? IS NOT NULL AND user_id = ?))
         AND status IN ${STATUSY_TRWAJACE} AND ${sqlRodziny(rodzina)} LIMIT 1`,
    ).bind(email, userId, userId).first();
    if (aktywny) {
      return json({
        error: rodzina === "konto"
          ? "To konto ma już plan płatny. Zmiana planu jest możliwa po zakończeniu bieżącego planu (rezygnacja w panelu konta)."
          : "To konto ma już aktywny abonament. Zarządzasz nim w panelu konta.",
        kod: "ma_abonament",
      }, 409);
    }
  }

  const token = losowyToken();
  const now = Date.now();
  const { opis: opisSprawy, ...daneZapisu } = dane;
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ipSkrot = ip ? (await sha256Hex(`zgody|${ip}`)).slice(0, 16) : null;
  const zapisZgod = JSON.stringify({ ...zgody, ip_skrot: ipSkrot, czas: now });

  let caseId: string | null = null;
  let caseToken: string | null = null;
  const instrukcje: D1PreparedStatement[] = [];
  if (p.wymagaSprawy) {
    // Analiza VIP idzie zwykłą ścieżką sprawy (najszerszy zakres automatyczny: pakiet-sprawy);
    // płatność za zamówienie uruchamia analizę, a wynik trafia do klienta jak z kreatora.
    caseId = crypto.randomUUID();
    caseToken = losowyToken();
    instrukcje.push(env.DB.prepare(
      `INSERT INTO cases (id, access_token, email, category, subtype, answers, file_keys, plan, addons, status,
                          zgody, zgody_wersja, zgody_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, ?, '[]', 'pakiet-sprawy', '[]', 'pending', ?, ?, ?, ?, ?)`,
    ).bind(caseId, caseToken, email, dane.kategoria, JSON.stringify({ opis: opisSprawy }), zapisZgod, zgody.wersja, now, now, now));
  }
  instrukcje.push(env.DB.prepare(
    `INSERT INTO zamowienia_produktow (id, produkt_id, rodzaj, email, user_id, kwota_gr, cena_bazowa_gr, waluta, rabat, status,
                                       access_token, case_id, dane, zgody, zgody_wersja, zgody_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'oczekuje', ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, p.id, p.rodzaj, email, userId, cena.kwotaGr, cena.bazaGr, cena.waluta, cena.rabat, token, caseId,
    JSON.stringify(daneZapisu), zapisZgod, zgody.wersja, now, now, now));
  if (p.rodzaj === "abonament" && !(await rezerwujAbonament(env, email, id, now + REZERWACJA_ABONAMENTU_MS, rodzinaAbonamentu(p.id), now))) {
    return json({
      error: "Dla tego adresu trwa już zakup abonamentu albo abonament jest aktywny. Dokończ płatność w otwartej kasie "
        + "(link w zamówieniu) albo spróbuj ponownie za 45 minut.",
      kod: "ma_abonament",
    }, 409);
  }
  try {
    await env.DB.batch(instrukcje);
  } catch (err) {
    if (p.rodzaj === "abonament") await zwolnijRezerwacjeAbonamentu(env, id);
    throw err;
  }

  return json({
    zamowienieId: id, token, kwotaGr: cena.kwotaGr, kwotaNettoGr: nettoProduktu(p, cena.kwotaGr), waluta: cena.waluta, rabat: cena.rabat,
    ...(caseId ? { caseId, caseToken } : {}),
  });
}

/** Przypisuje rabat early-access zamówieniu; false = rabat wykorzystany albo przypisany innemu, aktualnemu zamówieniu. */
async function rezerwujRabat(env: Env, email: string, zamowienieId: string, teraz: number): Promise<boolean> {
  const wynik = await env.DB.prepare(
    `UPDATE lexarena_lista SET zarezerwowano_dla = ?, zarezerwowano_at = ?
     WHERE email = ? AND wykorzystano_at IS NULL AND (token_hash IS NULL OR potwierdzono_at IS NOT NULL)
       AND (zarezerwowano_dla IS NULL OR zarezerwowano_dla = ? OR COALESCE(zarezerwowano_at, 0) < ?)`,
  ).bind(zamowienieId, teraz, email.trim().toLowerCase(), zamowienieId, teraz - REZERWACJA_RABATU_MS).run();
  return (wynik.meta?.changes ?? 0) > 0;
}

// ─── Stan zamówienia ────────────────────────────────────────────────────

export async function handleStanZamowienia(id: string, request: Request, env: Env): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") || "";
  const z = await wczytajZamowienie(env, id);
  if (!z || !rownyStaly(token, z.access_token)) return json({ error: "Nie znaleziono zamówienia" }, 404);
  const p = produkt(z.produkt_id);
  const odp: Record<string, unknown> = {
    id: z.id,
    produkt: p ? { id: p.id, nazwa: p.nazwa, rodzaj: p.rodzaj, grupa: p.grupa, okresMiesiecy: p.okresMiesiecy ?? 1 } : { id: z.produkt_id },
    status: z.status, kwotaGr: z.kwota_gr, kwotaNettoGr: p ? nettoProduktu(p, z.kwota_gr) : null, waluta: z.waluta, rabat: z.rabat,
  };
  if (z.status === "oplacone" && p) {
    if (p.rodzaj === "abonament") {
      const a = await env.DB.prepare("SELECT status, limit_miesieczny FROM abonamenty WHERE zamowienie_id = ?")
        .bind(z.id).first<{ status: string; limit_miesieczny: number | null }>();
      odp.abonament = a ? { status: a.status, limit: a.limit_miesieczny } : null;
    } else if (p.grupa === "lexarena") {
      const d = await env.DB.prepare("SELECT sesji_limit, rund_limit, dostep_do FROM lexarena_dostepy WHERE zamowienie_id = ?")
        .bind(z.id).first<{ sesji_limit: number; rund_limit: number; dostep_do: number }>();
      odp.lexarena = d ?? null;
    } else if (p.grupa === "vip") {
      const sprawa = z.case_id
        ? await env.DB.prepare("SELECT access_token FROM cases WHERE id = ?").bind(z.case_id).first<{ access_token: string | null }>()
        : null;
      odp.vip = { caseId: z.case_id, caseToken: sprawa?.access_token ?? null, terminDo: z.obsluga_termin_do };
    }
  }
  return json(odp);
}

/** Dane sesji płatności dla witryny: wyłącznie dla zamówienia czekającego na płatność. */
export async function handleDaneSesjiPlatnosci(id: string, request: Request, env: Env): Promise<Response> {
  if (!zSekretem(request, env)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const z = await wczytajZamowienie(env, id);
  const p = z ? produkt(z.produkt_id) : null;
  if (!z || !p) return json({ ok: false, kod: "brak_zamowienia" }, 404);
  const token = new URL(request.url).searchParams.get("token") || "";
  if (!rownyStaly(token, z.access_token)) return json({ ok: false, kod: "brak_zamowienia" }, 404);
  if (z.status !== "oczekuje" && z.status !== "nieudane") return json({ ok: false, kod: "juz_oplacone", status: z.status }, 409);
  // Płatność w rozliczeniu (SEPA): druga kasa tego samego zamówienia mogłaby pobrać opłatę drugi raz.
  if (z.platnosc === "oczekuje") return json({ ok: false, kod: "platnosc_w_toku" }, 409);
  const teraz = Date.now();
  // Kasa z ceną early-access tylko dla zamówienia, które nadal trzyma rabat (PŁ-05).
  if (z.rabat === "early-access" && !(await rezerwujRabat(env, z.email, z.id, teraz))) {
    return json({ ok: false, kod: "rabat_niedostepny" }, 409);
  }
  if (p.rodzaj === "abonament"
    && !(await rezerwujAbonament(env, z.email, z.id, teraz + REZERWACJA_ABONAMENTU_MS, rodzinaAbonamentu(p.id), teraz))) {
    return json({ ok: false, kod: "ma_abonament" }, 409);
  }
  return json({
    sesjaWygasaAt: p.rodzaj === "abonament" ? Math.floor((teraz + SESJA_ABONAMENTU_MS) / 1000) : null,
    ok: true, zamowienieId: z.id, produktId: p.id, nazwa: p.nazwa, rodzaj: p.rodzaj, email: z.email,
    kwotaGr: z.kwota_gr, waluta: z.waluta, okres: p.rodzaj !== "abonament" ? null : p.okresMiesiecy === 12 ? "year" : "month",
    opis: [rozbicieCenyDoKasy(p, z.kwota_gr, z.waluta === "eur" ? "eur" : "pln"), ...p.zakres.slice(0, 3)].filter(Boolean).join(" · "),
  });
}

// ─── Webhook: sesja opłacona ────────────────────────────────────────────

interface SesjaProduktu {
  id: string;
  mode?: string;
  payment_status?: string;
  payment_intent?: string | null;
  customer?: string | null;
  subscription?: string | null;
  amount_total?: number | null;
  currency?: string | null;
  customer_email?: string | null;
  customer_details?: { email?: string | null } | null;
  metadata?: Record<string, string> | null;
}

async function zapewnijKonto(env: Env, email: string, now: number): Promise<{ userId: string | null; nowy: boolean }> {
  const wstawiony = await env.DB.prepare(
    `INSERT INTO users (id, email, email_verified_at, terms_accepted_at, newsletter_opt_in_at,
                        paid_cases_count, last_active_at, created_at)
     VALUES (?, ?, NULL, ?, NULL, 0, ?, ?)
     ON CONFLICT(email) DO NOTHING`,
  ).bind(crypto.randomUUID(), email, now, now, now).run();
  const konto = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first<{ id: string }>();
  return { userId: konto?.id ?? null, nowy: (wstawiony.meta?.changes ?? 0) > 0 };
}

async function wyslijWeryfikacjeKonta(env: Env, email: string, userId: string, now: number): Promise<void> {
  try {
    const { plaintext, hash } = await createMagicToken();
    await env.DB.prepare(
      "INSERT INTO magic_links (token_hash, email, user_id, purpose, metadata, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).bind(hash, email, userId, "signup-verify", JSON.stringify({ terms_accepted: true, newsletter_opt_in: false }),
      now + SIGNUP_TTL_MS, now).run();
    const tpl = templateSignupVerify(email, `${ADRES_STREFY_KLIENTA}/potwierdz-email?token=${plaintext}&purpose=signup-verify`, true);
    await wyslijPoczte(env, "signup-verify", { to: email, subject: tpl.subject, html: tpl.html });
  } catch (err) {
    console.error("Weryfikacja konta po zakupie produktu nieudana:", err);
  }
}

export async function obsluzSesjeProduktu(
  sesja: SesjaProduktu,
  env: Env,
  ctx: KontekstWykonania,
): Promise<{ odpowiedz: Response; sprawaId: string | null }> {
  const id = tekst(sesja.metadata?.zamowienieId);
  if (!id) return { odpowiedz: new Response("Brak zamowienieId w metadata", { status: 400 }), sprawaId: null };
  const z = await wczytajZamowienie(env, id);
  const p = z ? produkt(z.produkt_id) : null;
  if (!z || !p) {
    await alertOperatora(env, "Płatność za produkt bez zamówienia — zamówienie nieznane", {
      zamowienie: id, sesja: sesja.id, payment_intent: sesja.payment_intent ?? "", kwota_gr: sesja.amount_total ?? "",
    });
    return { odpowiedz: json({ ok: true, pominiete: true }), sprawaId: id };
  }
  if (sesja.metadata?.produktId && sesja.metadata.produktId !== z.produkt_id) {
    await alertOperatora(env, "Płatność za produkt: produkt w sesji inny niż w zamówieniu", {
      zamowienie: id, sesja: sesja.id, produkt_zamowienia: z.produkt_id, produkt_sesji: sesja.metadata.produktId,
    });
    return { odpowiedz: json({ ok: true, pominiete: true }), sprawaId: id };
  }
  // Charge refund may reach this webhook before checkout.session.completed.
  if (z.platnosc === "zwrocona") {
    return { odpowiedz: json({ ok: true, pominiete: true, powod: "zwrot" }), sprawaId: id };
  }
  const now = Date.now();

  // Płatność z opóźnionym rozliczeniem (np. polecenie zapłaty SEPA): sesja zostaje przypięta do zamówienia,
  // dostęp rusza dopiero po checkout.session.async_payment_succeeded.
  if (sesja.payment_status !== "paid") {
    // async_payment_failed tej sesji dotarło wcześniej: nie wracamy do stanu oczekiwania ani rezerwacji.
    const nieudana = await env.DB.prepare("SELECT 1 AS jest FROM stripe_zdarzenia WHERE id = ?")
      .bind(ZNACZNIK_NIEUDANEJ_SESJI + sesja.id).first();
    if (nieudana) return { odpowiedz: json({ ok: true, pominiete: true, powod: "platnosc_nieudana" }), sprawaId: id };
    const oczekujaca = await env.DB.prepare(
      `UPDATE zamowienia_produktow SET stripe_session_id = ?, stripe_payment_intent = ?, stripe_customer_id = ?,
              stripe_subscription_id = ?, platnosc = 'oczekuje', platnosc_at = ?, updated_at = ?
       WHERE id = ? AND status IN ('oczekuje', 'nieudane')
         AND (stripe_session_id IS NULL OR stripe_session_id = '' OR stripe_session_id = ?)`,
    ).bind(sesja.id, tekst(sesja.payment_intent), tekst(sesja.customer), tekst(sesja.subscription), now, now, id, sesja.id).run();
    if ((oczekujaca.meta?.changes ?? 0) > 0 && p.rodzaj === "abonament"
      && !(await rezerwujAbonament(env, z.email, z.id, now + REZERWACJA_ROZLICZENIA_MS, rodzinaAbonamentu(p.id), now))) {
      await alertOperatora(env, "Oczekująca płatność abonamentu bez rezerwacji", {
        zamowienie: id, produkt: z.produkt_id, sesja: sesja.id, klient: z.email,
      });
    }
    return { odpowiedz: json({ ok: true, oczekuje: true }), sprawaId: id };
  }

  if (!platnoscZgodna(z, sesja)) {
    await alertOperatora(env, "Kwota płatności za produkt niezgodna z zamówieniem — dostęp nie został uruchomiony", {
      zamowienie: id, produkt: z.produkt_id, sesja: sesja.id, payment_intent: sesja.payment_intent ?? "",
      zaplacono_gr: sesja.amount_total ?? "", waluta_sesji: sesja.currency ?? "",
      oczekiwano_gr: z.kwota_gr, waluta_zamowienia: z.waluta,
    });
    return { odpowiedz: json({ ok: true, pominiete: true, powod: "kwota_niezgodna" }), sprawaId: id };
  }

  // Zmiana lease na bezterminową następuje przed przejściem zamówienia do paid.
  // Chroni to również sesje utworzone przed wdrożeniem tabeli rezerwacji.
  if (p.rodzaj === "abonament" && !(await rezerwujAbonament(env, z.email, z.id, null, rodzinaAbonamentu(p.id), now))) {
    await alertOperatora(env, "Opłacony abonament bez dostępu — rezerwacja należy do innego zamówienia", {
      zamowienie: id, produkt: z.produkt_id, sesja: sesja.id, klient: z.email,
    });
    return { odpowiedz: json({ ok: true, pominiete: true, powod: "abonament_konflikt" }), sprawaId: id };
  }

  // Jedno atomowe przejście do „opłacone”: wygrywa pierwsza opłacona sesja zamówienia, każda kolejna
  // daje changes = 0 i nie uruchamia dostępu drugi raz.
  const zmiana = await env.DB.prepare(
    `UPDATE zamowienia_produktow SET status = 'oplacone', stripe_session_id = ?,
            stripe_payment_intent = COALESCE(?, stripe_payment_intent), stripe_customer_id = COALESCE(?, stripe_customer_id),
            stripe_subscription_id = COALESCE(?, stripe_subscription_id), platnosc = 'oplacona', platnosc_at = ?, updated_at = ?
     WHERE id = ? AND status IN ('oczekuje', 'nieudane')
       AND COALESCE(platnosc, '') != 'zwrocona'`,
  ).bind(sesja.id, tekst(sesja.payment_intent), tekst(sesja.customer), tekst(sesja.subscription), now, now, id).run();

  if ((zmiana.meta?.changes ?? 0) === 0) {
    const zapisana = await wczytajZamowienie(env, id);
    if (zapisana?.platnosc === "zwrocona") await zwolnijRezerwacjeAbonamentu(env, id);
    // Ponowiona dostawa po błędzie w trakcie realizacji: płatność jest zapisana, realizacja nie (PŁ-02).
    // Realizacja dopisuje też kredyty, idempotentnie (unikalny indeks zamowienie_id + powod).
    if (zapisana?.status === "oplacone" && zapisana.stripe_session_id === sesja.id && !zapisana.realizacja_at) {
      return zrealizujZamowienie(env, ctx, zapisana, p, sesja, now);
    }
    if (zapisana?.stripe_session_id !== sesja.id) {
      // Druga opłacona sesja tego samego zamówienia: płatność do zwrotu, a jej subskrypcję witryna anuluje (PŁ-01).
      await zapiszNadmiarowa(env, "zamowienie", id, sesja);
      const subskrypcja = tekst(sesja.subscription);
      await alertOperatora(env, "Płatność za produkt bez realizacji — zamówienie już opłacone inną sesją (zwrot?)", {
        zamowienie: id, produkt: z.produkt_id, sesja: sesja.id, payment_intent: sesja.payment_intent ?? "",
        kwota_gr: sesja.amount_total ?? "", stan_zamówienia: zapisana?.status ?? "brak",
        sesja_zapisana: zapisana?.stripe_session_id ?? "",
        uwaga: subskrypcja ? `druga subskrypcja ${subskrypcja} anulowana przez witrynę; płatność do zwrotu` : "płatność do zwrotu",
      });
      return { odpowiedz: json({ ok: true, pominiete: true, ...(subskrypcja ? { anulujSubskrypcje: subskrypcja } : {}) }), sprawaId: id };
    }
    return { odpowiedz: json({ ok: true, pominiete: true }), sprawaId: id };
  }
  const oplacone = await wczytajZamowienie(env, id);
  return zrealizujZamowienie(env, ctx, oplacone ?? z, p, sesja, now);
}

/** Druga opłacona sesja sprawy albo zamówienia: osobny rejestr płatności do zwrotu (PŁ-01, PŁ-09). */
export async function zapiszNadmiarowa(
  env: Env, rodzaj: "sprawa" | "zamowienie", obiektId: string,
  sesja: { id: string; payment_intent?: string | null; subscription?: string | null; amount_total?: number | null; currency?: string | null },
): Promise<void> {
  const teraz = Date.now();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO platnosci_nadmiarowe (sesja_id, rodzaj, obiekt_id, payment_intent, subscription_id, kwota_gr, waluta, stan, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'do_zwrotu', ?, ?)`,
  ).bind(sesja.id, rodzaj, obiektId, tekst(sesja.payment_intent), tekst(sesja.subscription ?? null),
    typeof sesja.amount_total === "number" ? sesja.amount_total : null, tekst(sesja.currency ?? null), teraz, teraz).run();
}

/**
 * Realizacja opłaconego zamówienia: konto, abonament, dostęp LexArena, sprawa VIP, zadanie obsługi.
 * Każdy krok jest idempotentny (ON CONFLICT, warunkowe zapisy), więc ponowiona dostawa webhooka albo
 * cron dokańcza realizację przerwaną błędem; realizacja_at zamyka ją i blokuje drugie wiadomości (PŁ-02).
 */
async function zrealizujZamowienie(
  env: Env, ctx: KontekstWykonania, z: Zamowienie, p: Produkt, sesja: Pick<SesjaProduktu, "id" | "customer" | "subscription" | "payment_intent">, now: number,
): Promise<{ odpowiedz: Response; sprawaId: string | null }> {
  const id = z.id;
  // Plan konta i kredyty zamawia zalogowane konto: dostęp trafia do niego, nawet jeśli adres zmienił się przed płatnością.
  const { userId, nowy } = p.wymagaKonta && z.user_id ? { userId: z.user_id, nowy: false } : await zapewnijKonto(env, z.email, now);
  if (userId) {
    await env.DB.prepare("UPDATE zamowienia_produktow SET user_id = ? WHERE id = ?").bind(userId, id).run();
    await env.DB.prepare("UPDATE cases SET user_id = COALESCE(user_id, ?) WHERE id = ?").bind(userId, z.case_id ?? "").run();
  }

  let dostepDo: number | null = null;
  if (p.rodzaj === "abonament") {
    const aktywowano = await aktywujAbonament(env, z, p, userId, sesja, now);
    const istnieje = aktywowano || !!(await env.DB.prepare("SELECT 1 AS jest FROM abonamenty WHERE zamowienie_id = ?").bind(id).first());
    if (!istnieje) {
      const aktualne = await wczytajZamowienie(env, id);
      if (aktualne?.platnosc !== "zwrocona") {
        await alertOperatora(env, "Opłacone zamówienie abonamentu nie ma aktywnego dostępu", {
          zamowienie: id, produkt: z.produkt_id, sesja: sesja.id, klient: z.email,
        });
      }
      return { odpowiedz: json({ ok: true, pominiete: true, powod: "abonament_nieaktywny" }), sprawaId: id };
    }
  } else if (p.lexarena) {
    dostepDo = now + p.lexarena.dniDostepu * 24 * GODZIN_MS;
    const utworzonyDostep = await env.DB.prepare(
      `INSERT INTO lexarena_dostepy (id, zamowienie_id, user_id, email, pakiet, sesji_limit, rund_limit, dostep_do, created_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
       WHERE EXISTS (SELECT 1 FROM zamowienia_produktow z WHERE z.id = ? AND z.status = 'oplacone'
         AND COALESCE(z.platnosc, '') != 'zwrocona')
       ON CONFLICT(zamowienie_id) DO NOTHING`,
    ).bind(crypto.randomUUID(), id, userId, z.email, p.id, p.lexarena.sesji, p.lexarena.rund, dostepDo, now, id).run();
    if ((utworzonyDostep.meta?.changes ?? 0) === 0) {
      const istniejacy = await env.DB.prepare("SELECT dostep_do FROM lexarena_dostepy WHERE zamowienie_id = ?")
        .bind(id).first<{ dostep_do: number }>();
      if (!istniejacy) return { odpowiedz: json({ ok: true, pominiete: true, powod: "zwrot" }), sprawaId: id };
      dostepDo = istniejacy.dostep_do;
    }
    if (z.rabat === "early-access") {
      // Rabat zużywa wyłącznie zamówienie, któremu był przypisany (PŁ-05).
      const zuzyty = await env.DB.prepare(
        `UPDATE lexarena_lista SET wykorzystano_at = ?
         WHERE email = ? AND wykorzystano_at IS NULL AND (zarezerwowano_dla = ? OR zarezerwowano_dla IS NULL)`,
      ).bind(now, z.email, id).run();
      if ((zuzyty.meta?.changes ?? 0) === 0) {
        const wpis = await env.DB.prepare("SELECT wykorzystano_at, zarezerwowano_dla FROM lexarena_lista WHERE email = ?")
          .bind(z.email).first<{ wykorzystano_at: number | null; zarezerwowano_dla: string | null }>();
        if (wpis && wpis.zarezerwowano_dla !== id) {
          await alertOperatora(env, "Rabat early-access LexArena opłacony drugi raz — do wyjaśnienia (dopłata albo zwrot)", {
            zamowienie: id, produkt: z.produkt_id, klient: z.email, rabat_przypisany: wpis.zarezerwowano_dla ?? "",
          });
        }
      }
    }
  }
  if (p.kredyty) {
    if (!userId) {
      await alertOperatora(env, "Opłacone kredyty AI bez konta — nie dopisano salda", { zamowienie: id, produkt: z.produkt_id, klient: z.email });
      return { odpowiedz: json({ ok: true, pominiete: true, powod: "brak_konta" }), sprawaId: id };
    }
    // Unikalny indeks (zamowienie_id, powod) chroni przed podwójnym dopisaniem przy ponownej dostawie zdarzenia.
    await env.DB.prepare(
      `INSERT OR IGNORE INTO kredyty_ruchy (id, user_id, saldo, zmiana, powod, zamowienie_id, created_at)
       VALUES (?, ?, ?, ?, 'zakup', ?, ?)`,
    ).bind(crypto.randomUUID(), userId, p.kredyty.saldo, p.kredyty.ilosc, id, now).run();
  }
  if (p.wymagaSprawy && z.case_id) {
    const sprawa = await env.DB.prepare(
      `UPDATE cases SET stripe_session_id = ?, stripe_payment_intent = COALESCE(?, stripe_payment_intent),
              status = 'paid', platnosc = 'oplacona', platnosc_at = ?, updated_at = ?
       WHERE id = ? AND status = 'pending' AND (stripe_session_id IS NULL OR stripe_session_id = '' OR stripe_session_id = ?)`,
    ).bind(sesja.id, tekst(sesja.payment_intent ?? null), now, now, z.case_id, sesja.id).run();
    if ((sprawa.meta?.changes ?? 0) > 0) ctx.waitUntil(analyzeCase(z.case_id, env));
  }
  const terminDo = p.obsluga?.terminH ? now + p.obsluga.terminH * GODZIN_MS : null;
  if (p.obsluga) {
    await env.DB.prepare(
      "UPDATE zamowienia_produktow SET obsluga_status = 'nowe', obsluga_termin_do = ?, updated_at = ? WHERE id = ? AND obsluga_status IS NULL",
    ).bind(terminDo, now, id).run();
  }

  // Zamknięcie realizacji: tylko pierwszy zapis wysyła wiadomości (ponowienie nie dubluje potwierdzeń).
  const zamkniecie = await env.DB.prepare(
    "UPDATE zamowienia_produktow SET realizacja_at = ? WHERE id = ? AND realizacja_at IS NULL",
  ).bind(now, id).run();
  if ((zamkniecie.meta?.changes ?? 0) > 0) {
    ctx.waitUntil(wyslijPoZakupie(env, z, p, { userId, nowy, dostepDo, terminDo, now }));
  }
  return { odpowiedz: json({ ok: true }), sprawaId: id };
}

/** Cron co 15 min: opłacone zamówienia, których realizacja przerwała się błędem i nie wróciła z webhookiem (PŁ-02). */
export async function wznowRealizacjeProduktow(env: Env, ctx: KontekstWykonania): Promise<number> {
  const now = Date.now();
  const zalegle = await env.DB.prepare(
    `SELECT ${KOLUMNY_ZAMOWIENIA} FROM zamowienia_produktow
     WHERE status = 'oplacone' AND realizacja_at IS NULL AND COALESCE(platnosc, '') = 'oplacona' AND updated_at < ?
     ORDER BY updated_at LIMIT 5`,
  ).bind(now - 15 * MINUT_MS).all<Zamowienie>();
  let wznowione = 0;
  for (const z of zalegle.results ?? []) {
    const p = produkt(z.produkt_id);
    if (!p || !z.stripe_session_id) continue;
    await zapiszZdarzenie(env, "produkt.realizacja_wznowiona", { sprawa: z.id, produkt: z.produkt_id }, "warn");
    await zrealizujZamowienie(env, ctx, z, p, {
      id: z.stripe_session_id, customer: z.stripe_customer_id, subscription: z.stripe_subscription_id,
      payment_intent: z.stripe_payment_intent,
    }, now);
    wznowione++;
  }
  return wznowione;
}

async function aktywujAbonament(
  env: Env, z: Zamowienie, p: Produkt, userId: string | null,
  sesja: Pick<SesjaProduktu, "customer" | "subscription">, now: number,
): Promise<boolean> {
  // Plan konta nie daje analiz: limit 0 i plan „brak” wykluczają go z zakładania analiz w ramach abonamentu.
  const ab = p.abonament ?? { limitMiesieczny: 0, planAnalizy: "brak" };
  const koniec = dodajMiesiace(now, p.okresMiesiecy ?? 1);
  const wynik = await env.DB.prepare(
    `INSERT INTO abonamenty (id, zamowienie_id, user_id, email, produkt_id, status, limit_miesieczny, plan_analizy, okres_od,
                             oplacony_do, stripe_customer_id, stripe_subscription_id, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, 'aktywny', ?, ?, ?, ?, ?, ?, ?, ?
     WHERE EXISTS (SELECT 1 FROM zamowienia_produktow z WHERE z.id = ? AND z.status = 'oplacone'
       AND COALESCE(z.platnosc, '') != 'zwrocona')
       AND EXISTS (SELECT 1 FROM abonament_rezerwacje r WHERE r.zamowienie_id = ?)
     ON CONFLICT(zamowienie_id) DO NOTHING`,
  ).bind(crypto.randomUUID(), z.id, userId, z.email, p.id, ab.limitMiesieczny, ab.planAnalizy, now, koniec,
    tekst(sesja.customer), tekst(sesja.subscription), now, now, z.id, z.id).run();
  return (wynik.meta?.changes ?? 0) > 0;
}

async function wyslijPoZakupie(
  env: Env, z: Zamowienie, p: Produkt,
  d: { userId: string | null; nowy: boolean; dostepDo: number | null; terminDo: number | null; now: number },
): Promise<void> {
  const dane = daneZamowienia(z);
  const tokenSprawy = z.case_id
    ? (await env.DB.prepare("SELECT access_token FROM cases WHERE id = ?").bind(z.case_id).first<{ access_token: string | null }>())?.access_token
    : null;
  try {
    const tpl = templatePotwierdzenieProduktu(z.email, {
      zamowienieId: z.id, produkt: p, kwotaGr: z.kwota_gr, waluta: z.waluta === "eur" ? "eur" : "pln", rabat: z.rabat,
      zgodyAt: z.zgody_at, wersjaDokumentow: z.zgody_wersja,
      link: `${FRONTEND}/zamowienie/${z.id}?token=${encodeURIComponent(z.access_token)}`,
      dostepDo: d.dostepDo,
      linkSprawy: z.case_id ? `${FRONTEND}/wynik/${z.case_id}${tokenSprawy ? `?token=${encodeURIComponent(tokenSprawy)}` : ""}` : null,
    });
    await wyslijPoczte(env, "zamowienie-produktu", { to: z.email, subject: tpl.subject, html: tpl.html, replyTo: adresOperatora(env) });
  } catch (err) {
    console.error("Potwierdzenie zamówienia produktu nieudane:", err);
  }
  try {
    const op = templateOperatorProdukt({
      zamowienieId: z.id, produkt: p, kwotaGr: z.kwota_gr, waluta: z.waluta === "eur" ? "eur" : "pln", email: z.email,
      dane: { ...dane, ...(z.case_id ? { sprawa: z.case_id } : {}) }, terminDo: d.terminDo,
    });
    await wyslijPoczte(env, "zamowienie-produktu-operator", {
      to: adresOperatora(env), subject: op.subject, html: op.html, replyTo: z.email,
    });
  } catch (err) {
    console.error("Powiadomienie obsługi o zamówieniu produktu nieudane:", err);
  }
  if (d.nowy && d.userId) await wyslijWeryfikacjeKonta(env, z.email, d.userId, d.now);
}

export async function platnoscNieudanaProduktu(sesja: SesjaProduktu, env: Env): Promise<string | null> {
  const id = tekst(sesja.metadata?.zamowienieId);
  if (!id) return null;
  const now = Date.now();
  const zmiana = await env.DB.prepare(
    `UPDATE zamowienia_produktow SET status = 'nieudane', platnosc = 'nieudana', stripe_session_id = NULL,
            platnosc_at = ?, updated_at = ?
     WHERE id = ? AND stripe_session_id = ? AND status = 'oczekuje' AND platnosc = 'oczekuje'`,
  ).bind(now, now, id, sesja.id).run();
  if ((zmiana.meta?.changes ?? 0) > 0) {
    const z = await wczytajZamowienie(env, id);
    if (z?.rodzaj === "abonament") await zwolnijRezerwacjeAbonamentu(env, id);
  }
  // Stripe nie gwarantuje kolejności: gdy completed z płatnością oczekującą przyjdzie dopiero
  // po tym zdarzeniu, znacznik sesji nie pozwoli mu założyć rezerwacji ani stanu oczekiwania.
  await env.DB.prepare("INSERT OR IGNORE INTO stripe_zdarzenia (id, typ, sprawa_id, created_at) VALUES (?, ?, ?, ?)")
    .bind(ZNACZNIK_NIEUDANEJ_SESJI + sesja.id, "znacznik.sesja_nieudana", id, now).run();
  return id;
}

/**
 * checkout.session.expired: porzucona kasa zwalnia rezerwację adresu, jeśli zamówienie nie ma
 * opłaconej ani rozliczanej sesji i od otwarcia tej sesji nikt nie otworzył kolejnej (lease nieodnowiony).
 */
export async function sesjaProduktuWygasla(sesja: SesjaProduktu & { created?: number }, env: Env): Promise<string | null> {
  const id = tekst(sesja.metadata?.zamowienieId);
  if (!id) return null;
  const z = await wczytajZamowienie(env, id);
  if (!z) return null;
  if (z.rodzaj !== "abonament") return id;
  // Lease odnawia się tuż przed utworzeniem sesji; 5 s zapasu na zaokrąglenie `created` do sekund.
  const otwartaDo = typeof sesja.created === "number" ? sesja.created * 1000 + 5000 : Number.MAX_SAFE_INTEGER;
  await env.DB.prepare(
    `DELETE FROM abonament_rezerwacje
     WHERE zamowienie_id = ? AND wygasa_at IS NOT NULL AND updated_at <= ?
       AND EXISTS (SELECT 1 FROM zamowienia_produktow z WHERE z.id = abonament_rezerwacje.zamowienie_id
         AND z.status IN ('oczekuje', 'nieudane') AND COALESCE(z.platnosc, '') != 'oczekuje'
         AND (z.stripe_session_id IS NULL OR z.stripe_session_id = ''))`,
  ).bind(id, otwartaDo).run();
  return id;
}

// ─── Webhook: cykl życia abonamentu ─────────────────────────────────────

interface Abonament {
  id: string;
  zamowienie_id: string;
  email: string;
  produkt_id: string;
  status: string;
  oplacony_do: number | null;
}

async function abonamentPoSubskrypcji(env: Env, idSubskrypcji: string | null): Promise<Abonament | null> {
  if (!idSubskrypcji) return null;
  return env.DB.prepare(
    "SELECT id, zamowienie_id, email, produkt_id, status, oplacony_do FROM abonamenty WHERE stripe_subscription_id = ?",
  ).bind(idSubskrypcji).first<Abonament>();
}

function idSubskrypcjiFaktury(faktura: Obiekt): string | null {
  const bezposrednio = tekst(faktura.subscription);
  if (bezposrednio) return bezposrednio;
  const rodzic = faktura.parent as Obiekt | undefined;
  const szczegoly = rodzic?.subscription_details as Obiekt | undefined;
  return tekst(szczegoly?.subscription);
}

/** Identyfikator zamówienia z metadanych faktury (subskrypcja przenosi je w subscription_data[metadata]). */
function zamowienieZFaktury(faktura: Obiekt): string | null {
  const zrodla: unknown[] = [
    (faktura.subscription_details as Obiekt | undefined)?.metadata,
    ((faktura.parent as Obiekt | undefined)?.subscription_details as Obiekt | undefined)?.metadata,
    ((((faktura.lines as Obiekt | undefined)?.data as Obiekt[] | undefined) ?? [])[0])?.metadata,
    faktura.metadata,
  ];
  for (const m of zrodla) {
    const id = tekst((m as Obiekt | undefined)?.zamowienieId);
    if (id) return id;
  }
  return null;
}

function sekundyNaMs(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v * 1000 : null;
}

function nazwaProduktu(id: string): string {
  return produkt(id)?.nazwa ?? id;
}

/** Zdarzenia faktur i subskrypcji Stripe. Subskrypcja nieznana w D1 (inny serwis na wspólnym koncie) jest pomijana. */
export async function obsluzZdarzenieAbonamentu(typ: string, obiekt: Obiekt, env: Env): Promise<string | null> {
  const now = Date.now();
  if (typ === "invoice.paid" || typ === "invoice.payment_failed") {
    const ab = await abonamentPoSubskrypcji(env, idSubskrypcjiFaktury(obiekt));
    const zamowienieId = ab?.zamowienie_id ?? zamowienieZFaktury(obiekt);
    if (!ab && (typ === "invoice.payment_failed" || !zamowienieId)) return null;
    if (typ === "invoice.payment_failed" && ab) {
      if (ab.status === "aktywny") {
        const zmiana = await env.DB.prepare(
          "UPDATE abonamenty SET status = 'zalegly', updated_at = ? WHERE id = ? AND status = 'aktywny'",
        ).bind(now, ab.id).run();
        if ((zmiana.meta?.changes ?? 0) === 0) return ab.id;
        const tpl = templateAbonamentZalegly(ab.email, nazwaProduktu(ab.produkt_id));
        await wyslijPoczte(env, "abonament-zalegly", { to: ab.email, subject: tpl.subject, html: tpl.html, replyTo: adresOperatora(env) });
        await alertOperatora(env, "Płatność za abonament nieudana", {
          abonament: ab.id, produkt: ab.produkt_id, klient: ab.email, faktura: obiekt.id ?? "",
          proba: obiekt.attempt_count ?? "",
        });
      }
      return ab.id;
    }
    const linie = ((obiekt.lines as Obiekt | undefined)?.data as Obiekt[] | undefined) ?? [];
    const okres = linie[0]?.period as Obiekt | undefined;
    const koniec = sekundyNaMs(okres?.end) ?? sekundyNaMs(obiekt.period_end);
    const fakturaId = tekst(obiekt.id);
    if (fakturaId && zamowienieId) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO abonamenty_platnosci (faktura_id, zamowienie_id, abonament_id, payment_intent, kwota_gr, okres_od, okres_do, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(fakturaId, zamowienieId, ab?.id ?? null, tekst(obiekt.payment_intent),
        typeof obiekt.amount_paid === "number" ? obiekt.amount_paid : null,
        sekundyNaMs(okres?.start) ?? sekundyNaMs(obiekt.period_start), koniec, now).run();
    }
    if (!ab) return zamowienieId;
    await env.DB.prepare(
      `UPDATE abonamenty SET oplacony_do = COALESCE(?, oplacony_do), updated_at = ?,
              status = CASE WHEN status IN ('zalegly', 'wstrzymany') THEN 'aktywny' ELSE status END
       WHERE id = ?`,
    ).bind(koniec, now, ab.id).run();
    return ab.id;
  }

  if (typ === "customer.subscription.updated" || typ === "customer.subscription.deleted") {
    const ab = await abonamentPoSubskrypcji(env, tekst(obiekt.id));
    if (!ab) return null;
    if (typ === "customer.subscription.deleted") {
      const zmiana = await env.DB.prepare(
        "UPDATE abonamenty SET status = 'zakonczony', zakonczono_at = ?, updated_at = ? WHERE id = ? AND status != 'zakonczony'",
      ).bind(now, now, ab.id).run();
      await zwolnijRezerwacjeAbonamentu(env, ab.zamowienie_id);
      if ((zmiana.meta?.changes ?? 0) > 0) {
        await env.DB.prepare("UPDATE abonamenty_klucze SET uniewazniono_at = ? WHERE abonament_id = ? AND uniewazniono_at IS NULL")
          .bind(now, ab.id).run();
        const tpl = templateAbonamentZakonczony(ab.email, nazwaProduktu(ab.produkt_id), rodzinaAbonamentu(ab.produkt_id) === "konto");
        await wyslijPoczte(env, "abonament-zakonczony", { to: ab.email, subject: tpl.subject, html: tpl.html, replyTo: adresOperatora(env) });
      }
      return ab.id;
    }
    const koniecOkresu = sekundyNaMs(obiekt.current_period_end)
      ?? sekundyNaMs((((obiekt.items as Obiekt | undefined)?.data as Obiekt[] | undefined) ?? [])[0]?.current_period_end);
    // Stan subskrypcji w Stripe (PŁ-04): `unpaid` po wyczerpaniu ponowień płatności odbiera dostęp do czasu
    // zapłaty zaległości (status wstrzymany), `past_due` to zaległość (dostęp ustaje w terminie płatności, bez karencji), `active` przywraca dostęp.
    const stanStripe = tekst(obiekt.status);
    if (stanStripe === "unpaid" || stanStripe === "incomplete_expired") {
      const zmiana = await env.DB.prepare(
        "UPDATE abonamenty SET status = 'wstrzymany', updated_at = ? WHERE id = ? AND status IN ('aktywny', 'zalegly', 'rezygnacja')",
      ).bind(now, ab.id).run();
      if ((zmiana.meta?.changes ?? 0) > 0) {
        await alertOperatora(env, "Abonament wstrzymany — subskrypcja nieopłacona po ponowieniach płatności", {
          abonament: ab.id, produkt: ab.produkt_id, klient: ab.email, status_stripe: stanStripe,
        });
      }
      return ab.id;
    }
    if (stanStripe === "past_due" && ab.status === "aktywny") {
      await env.DB.prepare("UPDATE abonamenty SET status = 'zalegly', updated_at = ? WHERE id = ? AND status = 'aktywny'")
        .bind(now, ab.id).run();
    } else if (stanStripe === "active" && (ab.status === "wstrzymany" || ab.status === "zalegly")) {
      await env.DB.prepare(
        "UPDATE abonamenty SET status = 'aktywny', oplacony_do = COALESCE(?, oplacony_do), updated_at = ? WHERE id = ? AND status IN ('wstrzymany', 'zalegly')",
      ).bind(koniecOkresu, now, ab.id).run();
    }
    if (obiekt.cancel_at_period_end === true) {
      await zapiszRezygnacje(env, ab, koniecOkresu ?? ab.oplacony_do);
    } else if (ab.status === "rezygnacja") {
      await env.DB.prepare("UPDATE abonamenty SET status = 'aktywny', rezygnacja_at = NULL, updated_at = ? WHERE id = ?").bind(now, ab.id).run();
    }
    return ab.id;
  }
  return null;
}

/** Rezygnacja do końca okresu: zapis stanu i wiadomości wychodzą raz, niezależnie od kolejności wywołań. */
export async function zapiszRezygnacje(env: Env, ab: Abonament, doKiedy: number | null): Promise<boolean> {
  const now = Date.now();
  const zmiana = await env.DB.prepare(
    `UPDATE abonamenty SET status = 'rezygnacja', rezygnacja_at = ?, oplacony_do = COALESCE(?, oplacony_do), updated_at = ?
     WHERE id = ? AND status IN ('aktywny', 'zalegly')`,
  ).bind(now, doKiedy, now, ab.id).run();
  if ((zmiana.meta?.changes ?? 0) === 0) return false;
  const tpl = templateAbonamentRezygnacja(ab.email, nazwaProduktu(ab.produkt_id), doKiedy ?? ab.oplacony_do);
  await wyslijPoczte(env, "abonament-rezygnacja", { to: ab.email, subject: tpl.subject, html: tpl.html, replyTo: adresOperatora(env) });
  await alertOperatora(env, "Rezygnacja z abonamentu", {
    abonament: ab.id, produkt: ab.produkt_id, klient: ab.email,
    dziala_do: (doKiedy ?? ab.oplacony_do) ? new Date((doKiedy ?? ab.oplacony_do) as number).toISOString() : "",
  });
  return true;
}

// ─── Webhook: zwroty i spory dotyczące produktów ────────────────────────

/** Zamówienie produktu, do którego należy płatność (zwrot, spór), i abonament wskazany przez zapisaną fakturę. */
async function zamowieniePlatnosci(
  env: Env, typ: string, obiekt: Obiekt, alarmuj = false,
): Promise<{ zamowienie: Zamowienie; abonamentId: string | null } | null> {
  const metadane = obiekt.metadata as Obiekt | undefined;
  const pi = tekst(obiekt.payment_intent);
  const fakturaId = tekst(obiekt.invoice);
  let zamowienie: Zamowienie | null = null;
  let abonamentId: string | null = null;

  const idZam = tekst(metadane?.zamowienieId);
  if (idZam) zamowienie = await wczytajZamowienie(env, idZam);
  if (!zamowienie && pi) {
    zamowienie = await env.DB.prepare(`SELECT ${KOLUMNY_ZAMOWIENIA} FROM zamowienia_produktow WHERE stripe_payment_intent = ?`)
      .bind(pi).first<Zamowienie>();
  }
  if (!zamowienie && (pi || fakturaId)) {
    const pl = await env.DB.prepare(
      "SELECT zamowienie_id, abonament_id FROM abonamenty_platnosci WHERE (payment_intent = ? AND ? IS NOT NULL) OR faktura_id = ?",
    ).bind(pi, pi, fakturaId ?? "").first<{ zamowienie_id: string; abonament_id: string | null }>();
    if (pl) {
      abonamentId = pl.abonament_id;
      zamowienie = await wczytajZamowienie(env, pl.zamowienie_id);
    }
  }
  // Bez powiązania przez zamówienie, PaymentIntent albo fakturę płatność nie jest przypisywana po samym kliencie
  // Stripe: konto jest wspólne z innymi serwisami, a zwrot ich płatności kończył nasz abonament (PŁ-06).
  // Gdy klient ma u nas abonament, obsługa dostaje sygnał do ręcznego sprawdzenia; stan zostaje bez zmian.
  const klient = tekst(obiekt.customer);
  if (!zamowienie && klient && typ === "charge.refunded" && alarmuj) {
    const abonamentKlienta = await env.DB.prepare(
      "SELECT id FROM zamowienia_produktow WHERE stripe_customer_id = ? AND rodzaj = 'abonament' ORDER BY created_at DESC LIMIT 1",
    ).bind(klient).first<{ id: string }>();
    if (abonamentKlienta) {
      await alertOperatora(env, "Zwrot płatności klienta z abonamentem bez powiązania z zamówieniem — abonament bez zmian", {
        zamowienie_klienta: abonamentKlienta.id, charge: obiekt.id ?? "", payment_intent: pi ?? "", faktura: fakturaId ?? "",
        uwaga: "sprawdź w Stripe, czego dotyczy zwrot; abonament nie został zakończony automatycznie",
      });
    }
  }
  return zamowienie ? { zamowienie, abonamentId } : null;
}

function zwrotPelny(charge: Obiekt): { pelny: boolean; kwota: number; zwrocono: number } {
  const kwota = Number(charge.amount ?? 0);
  const zwrocono = Number(charge.amount_refunded ?? 0);
  return { pelny: charge.refunded === true || (kwota > 0 && zwrocono >= kwota), kwota, zwrocono };
}

async function abonamentZamowienia(
  env: Env, zamowienieId: string, abonamentId: string | null,
): Promise<(Abonament & { stripe_subscription_id: string | null }) | null> {
  return env.DB.prepare(
    `SELECT id, zamowienie_id, email, produkt_id, status, oplacony_do, stripe_subscription_id FROM abonamenty
     WHERE id = ? OR zamowienie_id = ? ORDER BY CASE WHEN id = ? THEN 0 ELSE 1 END LIMIT 1`,
  ).bind(abonamentId ?? "", zamowienieId, abonamentId ?? "").first<Abonament & { stripe_subscription_id: string | null }>();
}

/**
 * Subskrypcja Stripe do anulowania ze skutkiem natychmiastowym po pełnym zwrocie płatności za abonament.
 * Wynik zależy tylko od zdarzenia i D1, więc ponowna dostawa zwraca ten sam identyfikator; anulowanie
 * wykonuje witryna (klucz Stripe jest tylko w jej środowisku).
 */
export async function subskrypcjaDoAnulowania(obiekt: Obiekt, env: Env): Promise<string | null> {
  if (!zwrotPelny(obiekt).pelny) return null;
  const wynik = await zamowieniePlatnosci(env, "charge.refunded", obiekt);
  if (!wynik || produkt(wynik.zamowienie.produkt_id)?.rodzaj !== "abonament") return null;
  const ab = await abonamentZamowienia(env, wynik.zamowienie.id, wynik.abonamentId);
  return tekst(ab?.stripe_subscription_id) ?? tekst(wynik.zamowienie.stripe_subscription_id);
}

/** Pełny zwrot za abonament: wygaszenie, unieważnienie kluczy API i mail do klienta raz, jak po zakończeniu subskrypcji. */
async function zakonczAbonamentPoZwrocie(env: Env, ab: Abonament, now: number): Promise<boolean> {
  const zmiana = await env.DB.prepare(
    "UPDATE abonamenty SET status = 'zakonczony', zakonczono_at = ?, updated_at = ? WHERE id = ? AND status != 'zakonczony'",
  ).bind(now, now, ab.id).run();
  if ((zmiana.meta?.changes ?? 0) === 0) return false;
  await env.DB.prepare("UPDATE abonamenty_klucze SET uniewazniono_at = ? WHERE abonament_id = ? AND uniewazniono_at IS NULL")
    .bind(now, ab.id).run();
  const tpl = templateAbonamentZakonczony(ab.email, nazwaProduktu(ab.produkt_id), rodzinaAbonamentu(ab.produkt_id) === "konto");
  await wyslijPoczte(env, "abonament-zakonczony", { to: ab.email, subject: tpl.subject, html: tpl.html, replyTo: adresOperatora(env) });
  return true;
}

/**
 * Zwrot albo spór płatności za produkt (sprawy z kreatora obsługuje webhook.ts). Zwraca identyfikator
 * zamówienia albo null, gdy płatność nie należy do żadnego produktu.
 */
export async function obsluzPlatnoscProduktu(typ: string, obiekt: Obiekt, env: Env): Promise<string | null> {
  const wynik = await zamowieniePlatnosci(env, typ, obiekt, true);
  if (!wynik) return null;
  const { zamowienie, abonamentId } = wynik;

  const now = Date.now();
  const p = produkt(zamowienie.produkt_id);
  if (typ === "charge.refunded") {
    const { pelny, kwota, zwrocono } = zwrotPelny(obiekt);
    // Każde zdarzenie zwrotu daje wpis i alert (drugi zwrot częściowy także); powtórną dostawę
    // tego samego zdarzenia zatrzymuje przejęcie zdarzenia w handleWebhook.
    // Stan zwrotu jest monotoniczny: spóźnione zdarzenie częściowego zwrotu nie cofa pełnego (PŁ-08).
    // Pełny zwrot zamówienia jednorazowego anuluje też zadanie obsługi (VIP, LexArena Live), żeby nikt
    // nie realizował usługi po zwrocie (PŁ-07).
    await env.DB.prepare(
      `UPDATE zamowienia_produktow SET platnosc = CASE WHEN platnosc = 'zwrocona' THEN 'zwrocona' ELSE ? END,
              platnosc_at = ?, updated_at = ?,
              status = CASE WHEN ? = 1 AND status = 'oplacone' AND rodzaj = 'jednorazowy' THEN 'zwrocone' ELSE status END,
              obsluga_status = CASE WHEN ? = 1 AND rodzaj = 'jednorazowy' AND obsluga_status IN ('nowe', 'w_realizacji')
                                    THEN 'anulowane' ELSE obsluga_status END
       WHERE id = ?`,
    ).bind(pelny ? "zwrocona" : "zwrocona_czesciowo", now, now, pelny ? 1 : 0, pelny ? 1 : 0, zamowienie.id).run();
    // Pełny zwrot za kredyty odejmuje kupioną pulę (saldo może zejść poniżej zera, jeśli kredyty już wykorzystano).
    if (pelny && p?.kredyty) {
      const kupione = await env.DB.prepare(
        "SELECT user_id, saldo, zmiana FROM kredyty_ruchy WHERE zamowienie_id = ? AND powod = 'zakup'",
      ).bind(zamowienie.id).first<{ user_id: string; saldo: string; zmiana: number }>();
      if (kupione) {
        await env.DB.prepare(
          `INSERT OR IGNORE INTO kredyty_ruchy (id, user_id, saldo, zmiana, powod, zamowienie_id, created_at)
           VALUES (?, ?, ?, ?, 'zwrot_platnosci', ?, ?)`,
        ).bind(crypto.randomUUID(), kupione.user_id, kupione.saldo, -kupione.zmiana, zamowienie.id, now).run();
      }
    }
    // Pełny zwrot za LexArenę kończy okres dostępu (Regulamin § 8b ust. 10).
    if (pelny && p?.grupa === "lexarena") {
      await env.DB.prepare("UPDATE lexarena_dostepy SET dostep_do = ? WHERE zamowienie_id = ? AND dostep_do > ?")
        .bind(now, zamowienie.id, now).run();
    }
    let uwaga = "";
    let ab: Abonament | null = null;
    if (p?.rodzaj === "abonament") {
      ab = await abonamentZamowienia(env, zamowienie.id, abonamentId);
      if (pelny && ab) await zakonczAbonamentPoZwrocie(env, ab, now);
      if (pelny) await zwolnijRezerwacjeAbonamentu(env, zamowienie.id);
      uwaga = !pelny
        ? "Zwrot częściowy — abonament i dostęp bez zmian."
        : "Abonament zakończony, klucze API unieważnione; subskrypcja w Stripe anulowana ze skutkiem natychmiastowym przez witrynę.";
    }
    await zapiszZdarzenie(env, "produkt.zwrot", {
      sprawa: zamowienie.id, produkt: zamowienie.produkt_id, kod: pelny ? "pelny" : "czesciowy", kwota_gr: kwota, zwrocono_gr: zwrocono,
    }, "warn");
    await alertOperatora(env, pelny ? "Zwrot płatności za produkt (pełny)" : "Zwrot płatności za produkt (częściowy)", {
      zamowienie: zamowienie.id, produkt: zamowienie.produkt_id, klient: zamowienie.email,
      abonament: ab?.id ?? abonamentId ?? "", charge: obiekt.id ?? "", kwota_gr: kwota, zwrocono_gr: zwrocono, uwaga,
    });
    return zamowienie.id;
  }
  if (typ === "charge.dispute.created" || typ === "charge.dispute.closed") {
    const stan = typ === "charge.dispute.created" ? "spor"
      : obiekt.status === "won" ? "spor_wygrany" : obiekt.status === "lost" ? "spor_przegrany" : "spor";
    await env.DB.prepare("UPDATE zamowienia_produktow SET platnosc = ?, platnosc_at = ?, updated_at = ? WHERE id = ?")
      .bind(stan, now, now, zamowienie.id).run();
    await alertOperatora(env, typ === "charge.dispute.created" ? "Spór płatności za produkt (chargeback) otwarty" : "Spór płatności za produkt zamknięty", {
      zamowienie: zamowienie.id, produkt: zamowienie.produkt_id, klient: zamowienie.email, spor: obiekt.id ?? "",
      status_sporu: obiekt.status ?? "", powod: obiekt.reason ?? "", kwota_gr: obiekt.amount ?? "",
      termin_odpowiedzi: (obiekt.evidence_details as Obiekt | undefined)?.due_by ?? "",
    });
    return zamowienie.id;
  }
  return null;
}

// ─── Obsługa: wykaz, zmiana stanu, przypomnienia ────────────────────────

/** GET /internal/produkty?status=&obsluga= — wykaz zamówień produktów dla operatora (X-Worker-Secret). */
export async function handleWykazProduktow(request: Request, env: Env): Promise<Response> {
  if (!zSekretem(request, env)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const url = new URL(request.url);
  const warunki: string[] = [];
  const wartosci: string[] = [];
  const status = url.searchParams.get("status");
  if (status) { warunki.push("z.status = ?"); wartosci.push(status); }
  const obsluga = url.searchParams.get("obsluga");
  if (obsluga) { warunki.push("z.obsluga_status = ?"); wartosci.push(obsluga); }
  const wynik = await env.DB.prepare(
    `SELECT z.id, z.produkt_id, z.email, z.kwota_gr, z.waluta, z.status, z.platnosc, z.rabat, z.obsluga_status,
            z.obsluga_termin_do, z.case_id, z.created_at, a.status AS abonament_status, a.limit_miesieczny
     FROM zamowienia_produktow z LEFT JOIN abonamenty a ON a.zamowienie_id = z.id
     ${warunki.length ? "WHERE " + warunki.join(" AND ") : ""}
     ORDER BY z.created_at DESC LIMIT 100`,
  ).bind(...wartosci).all();
  return json({ ok: true, zamowienia: wynik.results ?? [] });
}

/** POST /internal/produkty/:id/obsluga — akcja w_realizacji albo zrealizowane. */
export async function handleObslugaProduktu(id: string, request: Request, env: Env): Promise<Response> {
  if (!zSekretem(request, env)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  let body: { akcja?: unknown };
  try { body = await request.json() as typeof body; } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  // Dozwolone przejścia (API-09): zrealizowane nie wraca do pracy bez jawnego „wznow”, anulowane po zwrocie
  // nie wraca wcale; powtórzona akcja na tym samym stanie jest bezskutecznym potwierdzeniem.
  const PRZEJSCIA: Record<string, { cel: string; z: readonly string[] }> = {
    w_realizacji: { cel: "w_realizacji", z: ["nowe", "w_realizacji"] },
    zrealizowane: { cel: "zrealizowane", z: ["nowe", "w_realizacji", "zrealizowane"] },
    wznow: { cel: "w_realizacji", z: ["zrealizowane"] },
  };
  const przejscie = PRZEJSCIA[String(body.akcja ?? "")];
  if (!przejscie) return json({ ok: false, kod: "nieznana_akcja" }, 400);
  const zmiana = await env.DB.prepare(
    `UPDATE zamowienia_produktow SET obsluga_status = ?, updated_at = ?
     WHERE id = ? AND obsluga_status IN (SELECT value FROM json_each(?))`,
  ).bind(przejscie.cel, Date.now(), id, JSON.stringify(przejscie.z)).run();
  if ((zmiana.meta?.changes ?? 0) === 0) {
    const obecny = await env.DB.prepare("SELECT obsluga_status FROM zamowienia_produktow WHERE id = ?")
      .bind(id).first<{ obsluga_status: string | null }>();
    if (!obecny?.obsluga_status) return json({ ok: false, kod: "brak_zamowienia_do_obslugi" }, 404);
    return json({ ok: false, kod: "niedozwolone_przejscie", stan: obecny.obsluga_status }, 409);
  }
  return json({ ok: true });
}

/** Cron co 15 min: zamówienie z terminem realizacji, które zbliża się do końca, dostaje jedno przypomnienie. */
export async function przypomnijObsluge(env: Env): Promise<void> {
  const now = Date.now();
  await env.DB.prepare("DELETE FROM abonament_rezerwacje WHERE wygasa_at IS NOT NULL AND wygasa_at <= ?")
    .bind(now).run();
  // Rezerwacja bezterminowa bez trwającego abonamentu (nieudana aktywacja, zgubione zakończenie)
  // nie może blokować adresu na stałe; doba zapasu obejmuje aktywację w toku.
  await env.DB.prepare(
    `DELETE FROM abonament_rezerwacje
     WHERE wygasa_at IS NULL AND updated_at <= ?
       AND NOT EXISTS (SELECT 1 FROM abonamenty a WHERE a.zamowienie_id = abonament_rezerwacje.zamowienie_id
         AND a.status IN ${STATUSY_TRWAJACE})`,
  ).bind(now - 24 * GODZIN_MS).run();
  const zalegle = await env.DB.prepare(
    `SELECT id, produkt_id, email, obsluga_termin_do FROM zamowienia_produktow
     WHERE obsluga_status IN ('nowe', 'w_realizacji') AND obsluga_termin_do IS NOT NULL
       AND obsluga_przypomniano IS NULL AND obsluga_termin_do < ? LIMIT 10`,
  ).bind(now + PRZYPOMNIENIE_PRZED_TERMINEM_MS).all<{ id: string; produkt_id: string; email: string; obsluga_termin_do: number }>();
  for (const z of zalegle.results ?? []) {
    const wyslane = await alertOperatora(env, z.obsluga_termin_do < now ? "Termin realizacji zamówienia MINĄŁ" : "Termin realizacji zamówienia zbliża się", {
      zamowienie: z.id, produkt: nazwaProduktu(z.produkt_id), klient: z.email,
      termin: new Date(z.obsluga_termin_do).toISOString(), uwaga: "Zamówienie nie ma stanu „zrealizowane”.",
    });
    // Znacznik tylko po wysłanym przypomnieniu: nieudana wysyłka wraca w kolejnym przebiegu (API-06).
    if (wyslane) await env.DB.prepare("UPDATE zamowienia_produktow SET obsluga_przypomniano = ? WHERE id = ?").bind(now, z.id).run();
  }
}

/** Retencja LexArena (FAQ strony): transkrypty i raporty sesji znikają po upływie okresu dostępu pakietu. */
export async function usunWygasleSesjeLexArena(env: Env): Promise<number> {
  const wynik = await env.DB.prepare(
    "DELETE FROM lexarena_sesje WHERE dostep_id IN (SELECT id FROM lexarena_dostepy WHERE dostep_do < ?)",
  ).bind(Date.now()).run();
  return wynik.meta?.changes ?? 0;
}

// ─── RODO: eksport i usunięcie danych produktów ─────────────────────────

/**
 * Trwające abonamenty i plany konta, które trzymają subskrypcję w Stripe. Samodzielne usunięcie konta ich nie blokuje
 * (rejestr § 13.2 pkt 1): handler usunięcia najpierw anuluje te subskrypcje w Stripe, żeby płacąca subskrypcja
 * nie została bez konta.
 */
export async function trwajaceSubskrypcje(env: Env, userId: string, adres: string): Promise<Array<{ id: string; subskrypcja: string | null }>> {
  const w = await env.DB.prepare(
    `SELECT id, stripe_subscription_id AS subskrypcja FROM abonamenty
     WHERE (user_id = ? OR lower(email) = ?) AND status IN ${STATUSY_TRWAJACE}`,
  ).bind(userId, adres).all<{ id: string; subskrypcja: string | null }>();
  return w.results ?? [];
}

/**
 * Anonimizacja zamówień i dostępów konta: zostają dane rozliczeniowe i dowód zgód (identyfikatory, kwoty,
 * stan płatności, Stripe, zgody), znikają adres, dane firmy, klucze API, transkrypty i raporty LexArena.
 */
export function instrukcjeUsunieciaProduktow(env: Env, userId: string, adres: string, pseudonim: string, teraz: number): D1PreparedStatement[] {
  return [
    env.DB.prepare("DELETE FROM abonament_rezerwacje WHERE lower(email) = ? OR email = ?").bind(adres, `konto:${adres}`),
    env.DB.prepare(
      `UPDATE abonamenty_klucze SET uniewazniono_at = COALESCE(uniewazniono_at, ?)
       WHERE abonament_id IN (SELECT id FROM abonamenty WHERE user_id = ? OR lower(email) = ?)`,
    ).bind(teraz, userId, adres),
    env.DB.prepare(
      `DELETE FROM lexarena_sesje WHERE dostep_id IN (SELECT id FROM lexarena_dostepy WHERE user_id = ? OR lower(email) = ?)`,
    ).bind(userId, adres),
    env.DB.prepare("UPDATE lexarena_dostepy SET email = ?, user_id = NULL WHERE user_id = ? OR lower(email) = ?").bind(pseudonim, userId, adres),
    env.DB.prepare("DELETE FROM lexarena_lista WHERE email = ?").bind(adres),
    env.DB.prepare("UPDATE abonamenty SET email = ?, user_id = NULL, updated_at = ? WHERE user_id = ? OR lower(email) = ?").bind(pseudonim, teraz, userId, adres),
    env.DB.prepare(
      `UPDATE zamowienia_produktow SET email = ?, dane = NULL, user_id = NULL, access_token = lower(hex(randomblob(32))), updated_at = ?
       WHERE user_id = ? OR lower(email) = ?`,
    ).bind(pseudonim, teraz, userId, adres),
  ];
}

/** Dane produktów konta do eksportu (art. 15 i 20 RODO): zamówienia, abonamenty, dostępy i sesje LexArena. */
export async function eksportProduktow(env: Env, userId: string, adres: string): Promise<Record<string, unknown>> {
  const adresLc = adres.trim().toLowerCase();
  const wszystko = async (sql: string) => (await env.DB.prepare(sql).bind(userId, adresLc).all()).results ?? [];
  return {
    zamowienia: await wszystko(
      `SELECT id, produkt_id, kwota_gr, waluta, rabat, status, platnosc, dane, zgody_wersja, zgody_at, created_at
       FROM zamowienia_produktow WHERE user_id = ? OR lower(email) = ? ORDER BY created_at DESC`),
    abonamenty: await wszystko(
      `SELECT id, produkt_id, status, limit_miesieczny, okres_od, oplacony_do, rezygnacja_at, zakonczono_at, created_at
       FROM abonamenty WHERE user_id = ? OR lower(email) = ? ORDER BY created_at DESC`),
    lexarena: await wszystko(
      `SELECT s.id, s.kategoria, s.brief, s.status, s.rundy, s.transkrypt, s.raport, s.created_at
       FROM lexarena_sesje s JOIN lexarena_dostepy d ON d.id = s.dostep_id
       WHERE d.user_id = ? OR lower(d.email) = ? ORDER BY s.created_at DESC`),
    // Historia płatności abonamentu i wpis na liście oczekujących LexArena (DANE-05-04).
    platnosciAbonamentu: await wszystko(
      `SELECT p.faktura_id, p.zamowienie_id, p.kwota_gr, p.okres_od, p.okres_do, p.stan, p.created_at
       FROM abonamenty_platnosci p JOIN zamowienia_produktow z ON z.id = p.zamowienie_id
       WHERE z.user_id = ? OR lower(z.email) = ? ORDER BY p.created_at DESC`),
    listaLexArena: (await env.DB.prepare("SELECT email, zrodlo, created_at, wykorzystano_at FROM lexarena_lista WHERE email = ?")
      .bind(adresLc).all()).results ?? [],
  };
}
