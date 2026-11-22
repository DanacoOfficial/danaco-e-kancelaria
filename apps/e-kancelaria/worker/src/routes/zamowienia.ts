// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import { authenticate, sha256Hex } from "../lib/auth";
import { odczytajZgody } from "./cases";
import { wyslijPoczte } from "../lib/resend";
import {
  CENY_PAKIETOW, czyPakiet, dodatkiDoDokupienia, kwotaDokupienia,
} from "../lib/oferta";
import {
  templateKonsultacjaKlient, templateKonsultacjaOperator, templateKonsultacjaTermin,
} from "../lib/email-templates";
import { SQL_OPLACONA } from "../lib/platnosc";
import { zapiszZdarzenie } from "../lib/dziennik";
import { DOMENA_USUNIETYCH } from "../lib/konto";

/**
 * Zamówienia spoza kreatora (od 07.10.2026): „Rozbudowa analizy” i dodatek dokupiony
 * z linku w mailu z wynikiem oraz Konsultacja ekspercka (umówienie terminu, operator).
 */

const FRONTEND = "https://e-kancelaria.app";
const MAKS_POZIOMOW = 10;
const DOSTEP_EKSPERTA_MS = 7 * 24 * 60 * 60 * 1000;
const ODPOWIEDZ_EKSPERTA_MS = 24 * 60 * 60 * 1000;
const POTWIERDZENIE_EKSPERTA_MS = 2 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Sprawa {
  id: string;
  email: string;
  category: string;
  subtype: string | null;
  answers: string | null;
  plan: string | null;
  addons: string | null;
  status: string;
  result: string | null;
  access_token: string | null;
  user_id: string | null;
  parent_case_id: string | null;
}

function json(dane: unknown, status = 200): Response {
  return new Response(JSON.stringify(dane), { status, headers: { "Content-Type": "application/json" } });
}

function rownyStaly(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function lista(tekst: string | null): string[] {
  try {
    const w = JSON.parse(tekst || "[]");
    return Array.isArray(w) ? w.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

async function wczytaj(env: Env, id: string): Promise<Sprawa | null> {
  return env.DB.prepare(
    `SELECT id, email, category, subtype, answers, plan, addons, status, result, access_token, user_id, parent_case_id
     FROM cases WHERE id = ?`,
  ).bind(id).first<Sprawa>();
}

/** Dostęp do sprawy: token z linku w mailu albo sesja właściciela. */
async function maDostep(request: Request, env: Env, sprawa: Sprawa, token: unknown): Promise<boolean> {
  if (typeof token === "string" && sprawa.access_token && rownyStaly(token, sprawa.access_token)) return true;
  if (!sprawa.user_id) return false;
  const sesja = await authenticate(request, env.JWT_SECRET, env.DB);
  return !!sesja && sesja.sub === sprawa.user_id;
}

/**
 * Pakiet bazowy i dodatki kupione dla sprawy: idzie w górę łańcucha dokupień
 * do sprawy z kreatora i zbiera opłacone dodatki dokupione po drodze.
 */
export async function pakietBazowy(env: Env, sprawa: Sprawa): Promise<{ plan: string; dodatki: string[] }> {
  let biezaca: Sprawa | null = sprawa;
  const dodatki = new Set<string>();
  for (let i = 0; biezaca && i < MAKS_POZIOMOW; i++) {
    const plan = biezaca.plan || "basic";
    if (czyPakiet(plan)) {
      lista(biezaca.addons).forEach((d) => dodatki.add(d));
      // Dodatek liczy się jako kupiony dopiero po rozliczonej płatności: sama przypięta sesja Stripe
      // (oczekująca, nieudana, zwrócona) nie daje uprawnienia (PŁ-10).
      const dokupione = await env.DB.prepare(
        `SELECT plan FROM cases WHERE parent_case_id = ? AND plan IN ('lex-boost', 'lex-boost-plus') AND ${SQL_OPLACONA}`,
      ).bind(biezaca.id).all<{ plan: string }>();
      (dokupione.results ?? []).forEach((w) => dodatki.add(w.plan));
      return { plan, dodatki: [...dodatki] };
    }
    if (plan === "lex-boost" || plan === "lex-boost-plus") dodatki.add(plan);
    biezaca = biezaca.parent_case_id ? await wczytaj(env, biezaca.parent_case_id) : null;
  }
  return { plan: "basic", dodatki: [...dodatki] };
}

/** Kontekst sprawy macierzystej dla engine: pakiet, dodatki, poprzedni wynik i odpowiedzi. */
export async function kontekstRodzica(env: Env, parentId: string): Promise<{
  rodzic: { plan: string; dodatki: string[]; wynik: unknown; odpowiedzi: Record<string, string> } | null;
}> {
  const rodzic = await wczytaj(env, parentId);
  if (!rodzic || rodzic.status !== "completed" || !rodzic.result) return { rodzic: null };
  const { plan, dodatki } = await pakietBazowy(env, rodzic);
  let wynik: unknown = null;
  let odpowiedzi: Record<string, string> = {};
  try { wynik = JSON.parse(rodzic.result); } catch { wynik = null; }
  try { odpowiedzi = JSON.parse(rodzic.answers || "{}"); } catch { odpowiedzi = {}; }
  return { rodzic: { plan, dodatki, wynik, odpowiedzi } };
}

/** GET /dokupienie/:id?token= — co można dokupić do zakończonej sprawy i za ile. */
export async function handleOfertaDokupienia(id: string, request: Request, env: Env): Promise<Response> {
  if (!UUID.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const sprawa = await wczytaj(env, id);
  const token = new URL(request.url).searchParams.get("token");
  if (!sprawa || !(await maDostep(request, env, sprawa, token))) return json({ error: "Nie znaleziono sprawy" }, 404);
  if (sprawa.status !== "completed") return json({ error: "Analiza tej sprawy nie jest jeszcze gotowa", kod: "niegotowa" }, 409);
  if (!sprawa.result) return json({ error: "Dane tej sprawy zostały usunięte po upływie okresu przechowywania", kod: "wygasla" }, 410);
  const { plan, dodatki } = await pakietBazowy(env, sprawa);
  const produkty = ["rozbudowa-analizy", ...dodatkiDoDokupienia(plan, dodatki)]
    .map((p) => ({ id: p, kwota: kwotaDokupienia(p) }));
  return json({ sprawa: id, pakiet: plan, kategoria: sprawa.category, produkty });
}

/**
 * POST /dokupienie — nowa sprawa powiązana z zakończoną (parent_case_id) w stanie
 * 'pending'; analizę uruchamia płatność (webhook), jak przy zamówieniu z kreatora.
 */
export async function handleDokupienie(request: Request, env: Env): Promise<Response> {
  let body: { rodzic?: string; token?: string; rodzaj?: string; opis?: string; zgody?: Record<string, unknown> };
  try { body = await request.json(); } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const rodzaj = String(body.rodzaj || "");
  if (!body.rodzic || !UUID.test(body.rodzic) || kwotaDokupienia(rodzaj) === null) {
    return json({ error: "Nieprawidłowe zamówienie" }, 400);
  }
  const rodzic = await wczytaj(env, body.rodzic);
  if (!rodzic || !(await maDostep(request, env, rodzic, body.token))) return json({ error: "Nie znaleziono sprawy" }, 404);
  if (rodzic.status !== "completed") return json({ error: "Analiza tej sprawy nie jest jeszcze gotowa", kod: "niegotowa" }, 409);
  if (!rodzic.result) return json({ error: "Dane tej sprawy zostały usunięte po upływie okresu przechowywania", kod: "wygasla" }, 410);

  const opis = String(body.opis || "").trim().slice(0, 8000);
  if (rodzaj === "rozbudowa-analizy" && opis.length < 20) {
    return json({ error: "Opisz nowe okoliczności albo nowy dokument (co najmniej 20 znaków)", kod: "brak_opisu" }, 400);
  }
  if (rodzaj !== "rozbudowa-analizy") {
    const { plan, dodatki } = await pakietBazowy(env, rodzic);
    if (!dodatkiDoDokupienia(plan, dodatki).includes(rodzaj)) {
      return json({ error: "Ten dodatek nie jest dostępny dla pakietu sprawy albo został już kupiony", kod: "niedostepny" }, 409);
    }
  }
  // Zgody i oświadczenia z art. 38 pkt 13 upk — jak przy zamówieniu z kreatora (/cases).
  const zgody = odczytajZgody(body.zgody);
  if (!zgody) {
    return json({ error: "Zaznacz wymagane zgody i oświadczenia przed przejściem do płatności.", kod: "brak_zgod" }, 400);
  }

  const now = Date.now();
  const odpowiedzi = opis ? { "Nowe okoliczności (rozbudowa analizy)": opis } : {};
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ipSkrot = ip ? (await sha256Hex(`zgody|${ip}`)).slice(0, 16) : null;
  const zapisZgod = JSON.stringify({ ...zgody, ip_skrot: ipSkrot, czas: now });

  // Ponowne wejście w kasę dla tego samego dokupienia (ustalenie audytu z 19.10.2026: dwie równoległe sprawy dokupienia tego samego dodatku) wraca do nieopłaconej sprawy zamiast
  // tworzyć kolejną: opis i zgody są aktualizowane, a w bazie zostaje jedna sprawa oczekująca.
  const istniejaca = await env.DB.prepare(
    `SELECT id, access_token FROM cases
     WHERE parent_case_id = ? AND plan = ? AND status = 'pending' AND COALESCE(platnosc, '') NOT IN ('oplacona')
     ORDER BY created_at DESC LIMIT 1`,
  ).bind(rodzic.id, rodzaj).first<{ id: string; access_token: string | null }>();
  if (istniejaca?.access_token) {
    await env.DB.prepare(
      "UPDATE cases SET answers = ?, zgody = ?, zgody_wersja = ?, zgody_at = ?, updated_at = ? WHERE id = ? AND status = 'pending'",
    ).bind(JSON.stringify(odpowiedzi), zapisZgod, zgody.wersja, now, now, istniejaca.id).run();
    return json({ caseId: istniejaca.id, accessToken: istniejaca.access_token, kategoria: rodzic.category, email: rodzic.email, kwota: kwotaDokupienia(rodzaj) });
  }

  const id = crypto.randomUUID();
  const bajty = new Uint8Array(32);
  crypto.getRandomValues(bajty);
  const accessToken = Array.from(bajty).map((b) => b.toString(16).padStart(2, "0")).join("");
  // Klucze plików dopisuje wyłącznie /files (tokenem tej sprawy) — klient nie wskazuje obiektów R2.
  await env.DB.prepare(
    `INSERT INTO cases (id, access_token, email, category, subtype, answers, file_keys, plan, addons, status,
                        user_id, parent_case_id, zgody, zgody_wersja, zgody_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, '[]', ?, '[]', 'pending', ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, accessToken, rodzic.email, rodzic.category, rodzic.subtype, JSON.stringify(odpowiedzi),
    rodzaj, rodzic.user_id, rodzic.id, zapisZgod, zgody.wersja,
    now, now, now).run();
  return json({ caseId: id, accessToken, kategoria: rodzic.category, email: rodzic.email, kwota: kwotaDokupienia(rodzaj) });
}

// ─── Konsultacja ekspercka ──────────────────────────────────────────────

// Ten sam adres obsługi co alerty płatności etapu 3 (ALERT_EMAIL, domyślnie support@).
function adresOperatora(env: Env): string {
  return (env.ALERT_EMAIL || "support@e-kancelaria.app").trim();
}

/**
 * Po opłaceniu konsultacji: wpis w D1, powiadomienie operatora i klienta (link do umówienia terminu).
 * Wpis jest idempotentny, a wiadomości wychodzą, dopóki powiadomiono_at jest puste — przerwana realizacja
 * wraca w cronie (odtworzKonsultacje, API-05).
 */
export async function przyjmijKonsultacje(env: Env, caseId: string): Promise<void> {
  const sprawa = await wczytaj(env, caseId);
  if (!sprawa) return;
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO konsultacje (case_id, email, status, dostep_do, odpowiedz_do, created_at, updated_at)
     VALUES (?, ?, 'oczekuje_na_potwierdzenie', ?, ?, ?, ?) ON CONFLICT(case_id) DO NOTHING`,
  ).bind(caseId, sprawa.email, now + DOSTEP_EKSPERTA_MS, now + ODPOWIEDZ_EKSPERTA_MS, now, now).run();
  const k = await env.DB.prepare("SELECT powiadomiono_at FROM konsultacje WHERE case_id = ?")
    .bind(caseId).first<{ powiadomiono_at: number | null }>();
  if (!k || k.powiadomiono_at) return;
  const link = `${FRONTEND}/konsultacja/termin/${caseId}?token=${encodeURIComponent(sprawa.access_token ?? "")}`;
  const klient = templateKonsultacjaKlient(sprawa.email, link);
  const doKlienta = await wyslijPoczte(env, "konsultacja-klient", { to: sprawa.email, subject: klient.subject, html: klient.html });
  const operator = templateKonsultacjaOperator({
    sprawa: caseId, email: sprawa.email, kategoria: sprawa.category, zdarzenie: "Opłacona konsultacja ekspercka — potwierdź dostępność eksperta w ciągu 2 godzin",
  });
  const doObslugi = await wyslijPoczte(env, "konsultacja-operator", { to: adresOperatora(env), subject: operator.subject, html: operator.html, replyTo: sprawa.email });
  if (doKlienta.ok && doObslugi.ok) {
    await env.DB.prepare("UPDATE konsultacje SET powiadomiono_at = ? WHERE case_id = ? AND powiadomiono_at IS NULL")
      .bind(Date.now(), caseId).run();
  }
}

/**
 * Cron co 15 min (API-05): opłacona konsultacja, której realizacja przerwała się po zapisie płatności —
 * bez wpisu w konsultacje albo bez wysłanych powiadomień — dostaje je ponownie.
 */
export async function odtworzKonsultacje(env: Env): Promise<number> {
  const prog = Date.now() - 15 * 60 * 1000;
  const sprawy = await env.DB.prepare(
    `SELECT c.id FROM cases c
     WHERE c.plan = ? AND c.status IN ('paid', 'analyzing', 'completed', 'error') AND COALESCE(c.platnosc_at, c.created_at) < ?
       AND ${SQL_OPLACONA.replace(/\b(stripe_session_id|platnosc)\b/g, "c.$1")}
       AND c.email NOT LIKE ?
       AND NOT EXISTS (SELECT 1 FROM konsultacje k WHERE k.case_id = c.id AND k.powiadomiono_at IS NOT NULL)
     ORDER BY c.created_at LIMIT 5`,
  ).bind(PAKIET_KONSULTACJI, prog, `%${DOMENA_USUNIETYCH}`).all<{ id: string }>();
  let odtworzone = 0;
  for (const { id } of sprawy.results ?? []) {
    await zapiszZdarzenie(env, "konsultacja.odtworzona", { sprawa: id }, "warn");
    await przyjmijKonsultacje(env, id);
    odtworzone++;
  }
  return odtworzone;
}

/** GET /konsultacje/:id?token= — stan konsultacji dla strony umawiania terminu. */
export async function handleStanKonsultacji(id: string, request: Request, env: Env): Promise<Response> {
  if (!UUID.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  const sprawa = await wczytaj(env, id);
  const token = new URL(request.url).searchParams.get("token");
  if (!sprawa || !(await maDostep(request, env, sprawa, token))) return json({ error: "Nie znaleziono konsultacji" }, 404);
  const k = await env.DB.prepare(
    "SELECT status, terminy_klienta, termin, forma, dostep_do, odpowiedz_do FROM konsultacje WHERE case_id = ?",
  ).bind(id).first<{ status: string; terminy_klienta: string | null; termin: string | null; forma: string | null; dostep_do: number; odpowiedz_do: number }>();
  if (!k) return json({ error: "Konsultacja nie została jeszcze opłacona", kod: "nieoplacona" }, 404);
  return json({ ...k, terminy_klienta: lista(k.terminy_klienta), analiza: sprawa.status });
}

const FORMY = ["pisemna", "telefon", "wideo"] as const;

/** POST /konsultacje/:id/termin — klient proponuje do trzech terminów i formę konsultacji. */
export async function handleTerminKonsultacji(id: string, request: Request, env: Env): Promise<Response> {
  if (!UUID.test(id)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
  let body: { token?: string; terminy?: unknown; forma?: string; telefon?: string; uwagi?: string };
  try { body = await request.json(); } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const sprawa = await wczytaj(env, id);
  if (!sprawa || !(await maDostep(request, env, sprawa, body.token))) return json({ error: "Nie znaleziono konsultacji" }, 404);
  const terminy = (Array.isArray(body.terminy) ? body.terminy : [])
    .filter((t): t is string => typeof t === "string" && !Number.isNaN(Date.parse(t)) && Date.parse(t) > Date.now())
    .slice(0, 3);
  const forma = FORMY.includes(body.forma as typeof FORMY[number]) ? body.forma as string : "";
  // Forma pisemna nie wymaga terminu: odpowiedź przychodzi e-mailem (KONW-6).
  if (!forma || (!terminy.length && forma !== "pisemna")) {
    return json({ error: "Podaj co najmniej jeden przyszły termin i formę konsultacji", kod: "brak_terminu" }, 400);
  }
  const telefon = String(body.telefon || "").replace(/[^0-9+ ]/g, "").slice(0, 20);
  if (forma === "telefon" && telefon.replace(/\D/g, "").length < 9) {
    return json({ error: "Podaj numer telefonu do konsultacji telefonicznej", kod: "brak_telefonu" }, 400);
  }
  const uwagi = String(body.uwagi || "").trim().slice(0, 2000);
  const zmiana = await env.DB.prepare(
    `UPDATE konsultacje SET status = 'termin_zaproponowany', terminy_klienta = ?, forma = ?, kontakt = ?, uwagi = ?, updated_at = ?
     WHERE case_id = ? AND status IN ('oczekuje_na_potwierdzenie', 'potwierdzona', 'termin_zaproponowany')`,
  ).bind(JSON.stringify(terminy), forma, telefon || null, uwagi || null, Date.now(), id).run();
  if ((zmiana.meta?.changes ?? 0) === 0) return json({ error: "Termin tej konsultacji jest już ustalony", kod: "termin_ustalony" }, 409);
  const operator = templateKonsultacjaOperator({
    sprawa: id, email: sprawa.email, kategoria: sprawa.category,
    zdarzenie: `Klient proponuje termin konsultacji (${forma}): ${terminy.length ? terminy.join(", ") : "bez terminu"}${telefon ? `; telefon ${telefon}` : ""}${uwagi ? `; uwagi: ${uwagi}` : ""}`,
  });
  await wyslijPoczte(env, "konsultacja-operator", { to: adresOperatora(env), subject: operator.subject, html: operator.html, replyTo: sprawa.email });
  return json({ ok: true, status: "termin_zaproponowany" });
}

function zSekretem(request: Request, env: Env): boolean {
  const podany = request.headers.get("X-Worker-Secret") || "";
  return !!env.WORKER_SECRET && rownyStaly(podany, env.WORKER_SECRET);
}

/** GET /internal/konsultacje — wykaz konsultacji dla operatora (sekret Workera). */
export async function handleWykazKonsultacji(request: Request, env: Env): Promise<Response> {
  if (!zSekretem(request, env)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  const wynik = await env.DB.prepare(
    `SELECT k.case_id, k.email, k.status, k.terminy_klienta, k.termin, k.forma, k.kontakt, k.uwagi,
            k.dostep_do, k.odpowiedz_do, k.created_at, c.status AS analiza
     FROM konsultacje k LEFT JOIN cases c ON c.id = k.case_id ORDER BY k.created_at DESC LIMIT 100`,
  ).all();
  return json({ ok: true, konsultacje: wynik.results ?? [] });
}

/**
 * POST /internal/konsultacje/:id — decyzja operatora: `potwierdz` (ekspert dostępny),
 * `ustal_termin` (z polem `termin`, mail do klienta), `zakoncz`.
 */
export async function handleDecyzjaKonsultacji(id: string, request: Request, env: Env): Promise<Response> {
  if (!zSekretem(request, env)) return json({ ok: false, kod: "brak_upowaznienia" }, 401);
  let body: { akcja?: string; termin?: string; forma?: string; uwagi?: string };
  try { body = await request.json(); } catch { return json({ error: "Nieprawidłowy JSON" }, 400); }
  const k = await env.DB.prepare("SELECT email, forma FROM konsultacje WHERE case_id = ?").bind(id).first<{ email: string; forma: string | null }>();
  if (!k) return json({ ok: false, kod: "brak_konsultacji" }, 404);
  const now = Date.now();
  // Potwierdzenie dostępności eksperta jest osobnym znacznikiem: klient może zaproponować termin wcześniej,
  // a przypomnienie o braku potwierdzenia nadal działa (API-08).
  if (body.akcja === "potwierdz") {
    await env.DB.prepare(
      `UPDATE konsultacje SET status = CASE WHEN status = 'oczekuje_na_potwierdzenie' THEN 'potwierdzona' ELSE status END,
              potwierdzono_at = COALESCE(potwierdzono_at, ?), updated_at = ? WHERE case_id = ? AND status != 'zakonczona'`,
    ).bind(now, now, id).run();
    return json({ ok: true });
  }
  if (body.akcja === "ustal_termin") {
    // Termin tylko przyszły i tylko dla konsultacji niezakończonej: spóźnione albo powtórzone polecenie operatora
    // nie otwiera zakończonej konsultacji ani nie wysyła klientowi terminu z przeszłości (API-09).
    if (!body.termin || Number.isNaN(Date.parse(body.termin)) || Date.parse(body.termin) <= now) {
      return json({ ok: false, kod: "zly_termin" }, 400);
    }
    const forma = FORMY.includes(body.forma as typeof FORMY[number]) ? body.forma as string : (k.forma || "pisemna");
    const zmiana = await env.DB.prepare(
      `UPDATE konsultacje SET status = 'termin_ustalony', termin = ?, forma = ?, potwierdzono_at = COALESCE(potwierdzono_at, ?),
              updated_at = ? WHERE case_id = ? AND status != 'zakonczona'`,
    ).bind(body.termin, forma, now, now, id).run();
    if (!zmiana.meta?.changes) return json({ ok: false, kod: "konsultacja_zakonczona" }, 409);
    const tpl = templateKonsultacjaTermin(k.email, body.termin, forma, String(body.uwagi || "").slice(0, 1000));
    await wyslijPoczte(env, "konsultacja-termin", { to: k.email, subject: tpl.subject, html: tpl.html, replyTo: adresOperatora(env) });
    return json({ ok: true });
  }
  if (body.akcja === "zakoncz") {
    await env.DB.prepare("UPDATE konsultacje SET status = 'zakonczona', updated_at = ? WHERE case_id = ?").bind(now, id).run();
    return json({ ok: true });
  }
  return json({ ok: false, kod: "nieznana_akcja" }, 400);
}

/** Cron co 15 min: konsultacja bez potwierdzenia eksperta po 2 h — jedno przypomnienie operatorowi. */
export async function przypomnijKonsultacje(env: Env): Promise<void> {
  const zalegle = await env.DB.prepare(
    `SELECT case_id, email FROM konsultacje
     WHERE potwierdzono_at IS NULL AND status != 'zakonczona' AND przypomniano IS NULL AND created_at < ? LIMIT 10`,
  ).bind(Date.now() - POTWIERDZENIE_EKSPERTA_MS).all<{ case_id: string; email: string }>();
  for (const k of zalegle.results ?? []) {
    const tpl = templateKonsultacjaOperator({
      sprawa: k.case_id, email: k.email, kategoria: "",
      zdarzenie: "PRZYPOMNIENIE: minęły 2 godziny od opłacenia konsultacji, a dostępność eksperta nie jest potwierdzona",
    });
    const wynik = await wyslijPoczte(env, "konsultacja-przypomnienie", { to: adresOperatora(env), subject: tpl.subject, html: tpl.html });
    // Znacznik tylko po wysłanym przypomnieniu: nieudana wysyłka wraca w kolejnym przebiegu (API-06).
    if (wynik.ok) await env.DB.prepare("UPDATE konsultacje SET przypomniano = ? WHERE case_id = ?").bind(Date.now(), k.case_id).run();
  }
}

export const PAKIET_KONSULTACJI = "konsultacja-ekspercka";
export const CENA_KONSULTACJI_ZL = CENY_PAKIETOW[PAKIET_KONSULTACJI];
