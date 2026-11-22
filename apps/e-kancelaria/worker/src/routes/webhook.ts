// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { Env } from "../index";
import type { KontekstWykonania } from "../lib/ctx";
import { analyzeCase } from "./analyze";
import { createMagicToken } from "../lib/auth";
import { wyslijPoczte } from "../lib/resend";
import {
  templateSignupVerify,
  templateNewsletterWelcome,
  templatePotwierdzenieZamowienia,
  templatePlatnoscDoWyjasnienia,
} from "../lib/email-templates";
import { markRecovered } from "./abandonment";
import { alertOperatora } from "../lib/alert-operatora";
import {
  planDozwolony, produktDokupienia, dodatkiZMetadanych, dozwoloneDodatki,
  kwotaDokupienia, kwotaOplaconaZgodna, kwotaZamowienia, nazwaZamowienia,
} from "../lib/oferta";
import { bruttoZNetto } from "../lib/produkty";
import { przyjmijKonsultacje, PAKIET_KONSULTACJI } from "./zamowienia";
import {
  obsluzPlatnoscProduktu, obsluzSesjeProduktu, obsluzZdarzenieAbonamentu, platnoscNieudanaProduktu,
  sesjaProduktuWygasla, subskrypcjaDoAnulowania, zapiszNadmiarowa, ZNACZNIK_NIEUDANEJ_SESJI,
} from "./produkty";
import { zapiszZdarzenie, blad as bladDziennika } from "../lib/dziennik";
import { sqlLicznikOplaconych } from "../lib/platnosc";
import { zapiszZdarzenieLejka } from "../lib/lejek";
import { zliczLejek } from "../lib/licznik-lejka";
import { ADRES_STREFY_KLIENTA } from "../lib/pochodzenie";

const FRONTEND = "https://e-kancelaria.app";
const SIGNUP_TTL_MS = 24 * 60 * 60 * 1000; // 24h

const MAX_TIMESTAMP_DRIFT_S = 300; // 5 minut — tolerancja na zegar

/**
 * Weryfikacja HMAC podpisu między Next.js a tym Workerem.
 * Next.js wysyła: X-Worker-Timestamp + X-Worker-Signature = HMAC-SHA256(secret, timestamp.body)
 * Chroni przed: replay attacks (timestamp), tampering (HMAC), brute-force (timing-safe compare).
 */
async function verifyWorkerSignature(request: Request, body: string, env: Env): Promise<boolean> {
  const secret = env.WORKER_SECRET;
  if (!secret) {
    await zapiszZdarzenie(env, "blad.konfiguracja", { kod: "brak_worker_secret" }, "error");
    return false;
  }

  const timestamp = request.headers.get("X-Worker-Timestamp");
  const signature = request.headers.get("X-Worker-Signature");
  if (!timestamp || !signature) return false;

  // Sprawdź drift czasu — odrzuć requesty starsze niż 5 minut
  const ts = parseInt(timestamp, 10);
  if (isNaN(ts)) return false;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > MAX_TIMESTAMP_DRIFT_S) return false;

  // Oblicz oczekiwany HMAC
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${body}`)
  );
  const expected = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, "0")).join("");

  // Porównanie stałoczasowe
  if (expected.length !== signature.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return mismatch === 0;
}

type Obiekt = Record<string, unknown>;

interface SesjaCheckout {
  id: string;
  /** Chwila utworzenia sesji Stripe (sekundy Unix). */
  created?: number | null;
  payment_status?: string;
  payment_intent?: string | null;
  amount_total?: number | null;
  customer_email?: string | null;
  customer_details?: { email?: string | null } | null;
  metadata?: Record<string, string> | null;
  mode?: string;
  customer?: string | null;
  subscription?: string | null;
  currency?: string | null;
}

function json(o: unknown, status = 200): Response {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
}

function tekst(v: unknown): string | null {
  return typeof v === "string" && v ? v : null;
}

const PREFIKS_W_TOKU = "w_toku:";
// Obsługa zdarzenia trwa sekundy; przejęcie starsze niż ten próg pochodzi z przerwanej
// instancji i wolno je przejąć ponownie, żeby zdarzenie nie przepadło.
const PRZEJECIE_WAZNE_MS = 2 * 60 * 1000;

type Przejecie = "przejete" | "obsluzone" | "w_toku";

/**
 * Atomowe przejęcie zdarzenia Stripe przed wykonaniem skutków. Dwie równoległe dostawy
 * tego samego evt_ nie mogą obu przejść do obsługi; przejęcie po przerwanej obsłudze wygasa.
 */
async function przejmijZdarzenie(env: Env, id: string, typ: string): Promise<Przejecie> {
  const teraz = Date.now();
  const wstawione = await env.DB.prepare(
    "INSERT OR IGNORE INTO stripe_zdarzenia (id, typ, sprawa_id, created_at) VALUES (?, ?, NULL, ?)",
  ).bind(id, PREFIKS_W_TOKU + typ, teraz).run();
  if ((wstawione.meta?.changes ?? 0) > 0) return "przejete";
  const wpis = await env.DB.prepare("SELECT typ, created_at FROM stripe_zdarzenia WHERE id = ?")
    .bind(id).first<{ typ: string; created_at: number }>();
  if (!wpis) return "w_toku";
  if (!wpis.typ.startsWith(PREFIKS_W_TOKU)) return "obsluzone";
  if (teraz - wpis.created_at < PRZEJECIE_WAZNE_MS) return "w_toku";
  const ponowne = await env.DB.prepare(
    "UPDATE stripe_zdarzenia SET created_at = ? WHERE id = ? AND typ = ? AND created_at = ?",
  ).bind(teraz, id, wpis.typ, wpis.created_at).run();
  return (ponowne.meta?.changes ?? 0) > 0 ? "przejete" : "w_toku";
}

async function zwolnijZdarzenie(env: Env, id: string): Promise<void> {
  await env.DB.prepare("DELETE FROM stripe_zdarzenia WHERE id = ? AND typ LIKE 'w_toku:%'").bind(id).run();
}

export async function handleWebhook(request: Request, env: Env, ctx: KontekstWykonania): Promise<Response> {
  const rawBody = await request.text();
  if (!await verifyWorkerSignature(request, rawBody, env)) {
    return new Response("Nieautoryzowany dostęp", { status: 401 });
  }
  return processStripeEvent(rawBody, env, ctx);
}

/**
 * Obsługa zdarzenia Stripe po sprawdzeniu nadawcy — wspólna dla drogi przez witrynę (`POST /webhook`, podpis HMAC
 * witryny) i drogi wprost ze Stripe (`POST /stripe/webhook`, podpis Stripe-Signature, D12). Idempotencja po `evt_`
 * w `stripe_zdarzenia`: to samo zdarzenie doręczone obiema drogami wykonuje skutki raz.
 */
export async function processStripeEvent(rawBody: string, env: Env, ctx: KontekstWykonania): Promise<Response> {
  let zdarzenie: { id?: string; type?: string; data?: { object?: Obiekt } };
  try {
    zdarzenie = JSON.parse(rawBody) as typeof zdarzenie;
  } catch {
    return new Response("Nieprawidłowy JSON", { status: 400 });
  }
  const typ = zdarzenie.type ?? "";
  const obiekt = zdarzenie.data?.object ?? {};

  // Ponowna dostawa tego samego zdarzenia Stripe nie powtarza skutków. Przejęcie jest atomowe,
  // więc także dwie dostawy obsługiwane równolegle wykonują skutki (alerty, przejścia stanu) raz.
  const idZdarzenia = tekst(zdarzenie.id);
  if (idZdarzenia && OBSLUGIWANE.has(typ)) {
    const przejecie = await przejmijZdarzenie(env, idZdarzenia, typ);
    if (przejecie === "obsluzone") {
      // Witryna anuluje subskrypcję po odpowiedzi; ponowiona dostawa musi wskazać ją ponownie.
      const anuluj = typ === "charge.refunded" ? await subskrypcjaDoAnulowania(obiekt, env) : null;
      return json({ ok: true, powtorka: true, ...(anuluj ? { anulujSubskrypcje: anuluj } : {}) });
    }
    // 409: witryna odpowie Stripe błędem i Stripe ponowi dostawę po zakończeniu pierwszej obsługi.
    if (przejecie === "w_toku") return json({ ok: false, powod: "zdarzenie_w_toku" }, 409);
  }

  let wynik: { odpowiedz: Response; sprawaId: string | null };
  try {
    wynik = await obsluzZdarzenie(typ, obiekt, idZdarzenia, env, ctx);
  } catch (err) {
    if (idZdarzenia) await zwolnijZdarzenie(env, idZdarzenia);
    throw err;
  }
  const { odpowiedz, sprawaId } = wynik;
  if (idZdarzenia && OBSLUGIWANE.has(typ)) {
    if (odpowiedz.ok && sprawaId) {
      await env.DB.prepare("UPDATE stripe_zdarzenia SET typ = ?, sprawa_id = ?, created_at = ? WHERE id = ?")
        .bind(typ, sprawaId, Date.now(), idZdarzenia).run();
    } else {
      // Zdarzenie bez rozpoznanej sprawy albo z błędem: ponowiona dostawa ma przejść obsługę od nowa.
      await zwolnijZdarzenie(env, idZdarzenia);
    }
  }
  return odpowiedz;
}

const OBSLUGIWANE = new Set([
  "checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed",
  "checkout.session.expired", "charge.refunded", "charge.dispute.created", "charge.dispute.closed",
  "invoice.paid", "invoice.payment_failed", "customer.subscription.updated", "customer.subscription.deleted",
  "ekancelaria.kwota_niezgodna", "ekancelaria.anulowanie_wstrzymane",
]);

async function obsluzZdarzenie(
  typ: string, obiekt: Obiekt, idZdarzenia: string | null, env: Env, ctx: KontekstWykonania,
): Promise<{ odpowiedz: Response; sprawaId: string | null }> {
  let odpowiedz: Response;
  let sprawaId: string | null = null;
  switch (typ) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const sesja = obiekt as unknown as SesjaCheckout;
      // Zamówienie produktu spoza kreatora (abonament, LexArena, VIP) niesie zamowienieId zamiast caseId.
      return sesja.metadata?.zamowienieId
        ? await obsluzSesjeProduktu(sesja, env, ctx)
        : await obsluzSesje(sesja, env, ctx);
    }
    case "checkout.session.async_payment_failed": {
      const sesja = obiekt as unknown as SesjaCheckout;
      sprawaId = sesja.metadata?.zamowienieId
        ? await platnoscNieudanaProduktu(sesja, env)
        : await platnoscNieudana(sesja, env);
      odpowiedz = json({ ok: true });
      break;
    }
    case "checkout.session.expired": {
      // Porzucona kasa: zamówienie abonamentu zwalnia rezerwację adresu, sprawa z kreatora zostaje bez zmian.
      const sesja = obiekt as unknown as SesjaCheckout & { created?: number };
      sprawaId = sesja.metadata?.zamowienieId
        ? await sesjaProduktuWygasla(sesja, env)
        : tekst(sesja.metadata?.caseId);
      odpowiedz = json({ ok: true });
      break;
    }
    case "charge.refunded": {
      // Analiza VIP ma płatność zapisaną i w sprawie, i w zamówieniu produktu: zwrot rozlicza oba rekordy (PŁ-07).
      const sprawaZwrotu = await obsluzZwrot(obiekt, env);
      const zamowienieZwrotu = !sprawaZwrotu || await sprawaZZamowienia(env, sprawaZwrotu)
        ? await obsluzPlatnoscProduktu(typ, obiekt, env) : null;
      sprawaId = sprawaZwrotu ?? zamowienieZwrotu;
      const anuluj = await subskrypcjaDoAnulowania(obiekt, env);
      odpowiedz = json({ ok: true, ...(anuluj ? { anulujSubskrypcje: anuluj } : {}) });
      break;
    }
    case "charge.dispute.created":
    case "charge.dispute.closed": {
      const sprawaSporu = await obsluzSpor(typ, obiekt, env);
      const zamowienieSporu = !sprawaSporu || await sprawaZZamowienia(env, sprawaSporu)
        ? await obsluzPlatnoscProduktu(typ, obiekt, env) : null;
      sprawaId = sprawaSporu ?? zamowienieSporu;
      odpowiedz = json({ ok: true });
      break;
    }
    case "invoice.paid":
    case "invoice.payment_failed":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      sprawaId = await obsluzZdarzenieAbonamentu(typ, obiekt, env);
      odpowiedz = json({ ok: true });
      break;
    case "ekancelaria.kwota_niezgodna":
      sprawaId = tekst(obiekt.sprawa) ?? tekst(obiekt.caseId);
      await zapiszZdarzenie(env, "platnosc.kwota_niezgodna", { sprawa: sprawaId, zdarzenie: idZdarzenia }, "error");
      await alertOperatora(env, "Kwota płatności niezgodna z cennikiem — analiza nie ruszyła", obiekt);
      odpowiedz = json({ ok: true });
      break;
    case "ekancelaria.anulowanie_wstrzymane": {
      // Witryna nie anulowała subskrypcji po zwrocie bez jednoznacznego powiązania płatności z subskrypcją
      // (PŁ-06). Stan abonamentu w bazie zostaje bez zmian; obsługa sprawdza zwrot w Stripe ręcznie.
      const subskrypcja = tekst(obiekt.subskrypcja);
      const ab = subskrypcja
        ? await env.DB.prepare("SELECT id, status, email FROM abonamenty WHERE stripe_subscription_id = ?")
          .bind(subskrypcja).first<{ id: string; status: string; email: string }>()
        : null;
      sprawaId = ab?.id ?? subskrypcja;
      await zapiszZdarzenie(env, "platnosc.anulowanie_wstrzymane", { sprawa: ab?.id ?? null, kod: ab?.status ?? "brak_abonamentu" }, "warn");
      await alertOperatora(env, "Zwrot bez powiązania z subskrypcją — anulowanie w Stripe wstrzymane", {
        subskrypcja: subskrypcja ?? "", obciazenie: tekst(obiekt.obciazenie) ?? "", zdarzenie: tekst(obiekt.zdarzenie) ?? "",
        abonament: ab?.id ?? "", stan_abonamentu_w_bazie: ab?.status ?? "brak", klient: ab?.email ?? "",
        uwaga: "Subskrypcja w Stripe działa dalej. Jeśli stan w bazie to „zakonczony”, a zwrot nie dotyczył abonamentu, przywróć abonament ręcznie.",
      });
      odpowiedz = json({ ok: true });
      break;
    }
    default:
      return { odpowiedz: json({ ok: true, obsluzone: false }), sprawaId: null };
  }
  return { odpowiedz, sprawaId };
}

/**
 * Płatność niezgodna z cennikiem (SPRZ-6): sprawa dostaje platnosc = 'do_wyjasnienia' (status i analiza bez zmian),
 * a klient jedną wiadomością dowiaduje się, że płatność sprawdzamy ręcznie. Warunek na platnosc robi z tego
 * przejście jednorazowe: kolejna dostawa albo druga sesja nie wysyła drugiej wiadomości.
 */
async function oznaczDoWyjasnienia(env: Env, sesja: SesjaCheckout, caseId: string): Promise<void> {
  try {
    const now = Date.now();
    const zmiana = await env.DB.prepare(
      `UPDATE cases SET platnosc = 'do_wyjasnienia', stripe_session_id = COALESCE(stripe_session_id, ?),
              platnosc_at = ?, updated_at = ?
       WHERE id = ? AND status = 'pending' AND COALESCE(platnosc, '') <> 'do_wyjasnienia'`
    ).bind(sesja.id, now, now, caseId).run();
    if ((zmiana.meta?.changes ?? 0) === 0) return;
    let email = (sesja.customer_details?.email ?? sesja.customer_email ?? "").trim().toLowerCase();
    if (!email) {
      const w = await env.DB.prepare("SELECT email FROM cases WHERE id = ?").bind(caseId).first<{ email: string | null }>();
      email = (w?.email ?? "").trim().toLowerCase();
    }
    if (!email) return;
    const tpl = templatePlatnoscDoWyjasnienia(email, { sprawaId: caseId, kwotaGr: sesja.amount_total ?? null });
    await wyslijPoczte(env, "platnosc-do-wyjasnienia", { to: email, subject: tpl.subject, html: tpl.html });
  } catch (err) {
    await bladDziennika(env, "platnosc_do_wyjasnienia", err, { sprawa: caseId });
  }
}

async function obsluzSesje(
  sesja: SesjaCheckout,
  env: Env,
  ctx: KontekstWykonania,
): Promise<{ odpowiedz: Response; sprawaId: string | null }> {
  const caseId = sesja.metadata?.caseId;
  if (!caseId) return { odpowiedz: new Response("Brak caseId w metadata", { status: 400 }), sprawaId: null };
  const planId = sesja.metadata?.planId;
  // Pakiet z kreatora albo produkt dokupiony po wyniku (rozbudowa analizy, Lex Boost, Lex Boost+).
  if (!planDozwolony(planId) && !produktDokupienia(planId)) {
    return { odpowiedz: new Response("Nieznany pakiet", { status: 400 }), sprawaId: caseId };
  }
  // Produkt dokupiony (rozbudowa, Lex Boost, Lex Boost+) tylko dla sprawy dokupienia: inaczej sprawa z kreatora
  // opłacona jako „lex-boost” (99 zł) dostawała pełną analizę pakietu basic (149 zł).
  // Sprawa dokupienia odwrotnie: opłacona jako pakiet nie może zgubić zakresu dokupienia.
  const zapisana = await env.DB.prepare("SELECT plan, parent_case_id FROM cases WHERE id = ?")
    .bind(caseId).first<{ plan: string | null; parent_case_id: string | null }>();
  if (zapisana && (produktDokupienia(planId) || zapisana.parent_case_id)) {
    if (!zapisana.parent_case_id || zapisana.plan !== planId) {
      await zapiszZdarzenie(env, "platnosc.plan_niezgodny", { sprawa: caseId, plan: planId, kod: zapisana?.plan ?? "brak_sprawy" }, "warn");
      await alertOperatora(env, "Płatność za dokupienie dla sprawy, która nie jest dokupieniem — analiza nie ruszyła (zwrot?)", {
        sprawa: caseId, sesja: sesja.id, plan_platnosci: planId, plan_sprawy: zapisana?.plan ?? "brak sprawy",
        kwota_gr: sesja.amount_total ?? "",
      });
      await oznaczDoWyjasnienia(env, sesja, caseId);
      return { odpowiedz: json({ ok: true, pominiete: true, powod: "plan_niezgodny" }), sprawaId: caseId };
    }
  }
  const dodatki = dozwoloneDodatki(planId, dodatkiZMetadanych(sesja.metadata?.addons));
  const nettoGr = produktDokupienia(planId)
    ? kwotaDokupienia(planId)
    : kwotaZamowienia(planId, dodatki);
  const oczekiwanaKwota = nettoGr === null ? null : bruttoZNetto(nettoGr);
  if (!kwotaOplaconaZgodna(sesja.amount_total, nettoGr, sesja.created)
      || String(sesja.currency ?? "").toLowerCase() !== "pln") {
    await zapiszZdarzenie(env, "platnosc.kwota_niezgodna", {
      sprawa: caseId, sesja: sesja.id, plan: planId,
      kwota_gr: sesja.amount_total ?? null, waluta: sesja.currency ?? null,
      oczekiwano_gr: oczekiwanaKwota, oczekiwana_waluta: "pln",
    }, "error");
    await alertOperatora(env, "Kwota płatności za sprawę niezgodna z cennikiem — analiza nie ruszyła", {
      sprawa: caseId, sesja: sesja.id, plan: planId,
      zaplacono_gr: sesja.amount_total ?? "", waluta_sesji: sesja.currency ?? "",
      oczekiwano_gr: oczekiwanaKwota ?? "", oczekiwana_waluta: "pln",
    });
    await oznaczDoWyjasnienia(env, sesja, caseId);
    return { odpowiedz: json({ ok: true, pominiete: true, powod: "kwota_niezgodna" }), sprawaId: caseId };
  }
  const now = Date.now();

  // Płatność z opóźnionym rozliczeniem: sesja zostaje przypięta do sprawy, analiza
  // rusza dopiero po checkout.session.async_payment_succeeded.
  if (sesja.payment_status !== "paid") {
    // async_payment_failed tej sesji dotarło wcześniej: sprawa nie wraca do stanu oczekiwania (PŁ-03).
    const nieudana = await env.DB.prepare("SELECT 1 AS jest FROM stripe_zdarzenia WHERE id = ?")
      .bind(ZNACZNIK_NIEUDANEJ_SESJI + sesja.id).first();
    if (nieudana) return { odpowiedz: json({ ok: true, pominiete: true, powod: "platnosc_nieudana" }), sprawaId: caseId };
    await env.DB.prepare(
      `UPDATE cases SET stripe_session_id = ?, stripe_payment_intent = ?, platnosc = 'oczekuje',
              platnosc_at = ?, updated_at = ?
       WHERE id = ? AND status = 'pending'
         AND (stripe_session_id IS NULL OR stripe_session_id = '' OR stripe_session_id = ?)`
    ).bind(sesja.id, tekst(sesja.payment_intent), now, now, caseId, sesja.id).run();
    await zapiszZdarzenie(env, "platnosc.oczekuje", { sprawa: caseId, plan: planId, kod: sesja.payment_status ?? null });
    return { odpowiedz: json({ ok: true, oczekuje: true }), sprawaId: caseId };
  }

  // Jedno atomowe przejście pending → paid. Druga dostawa, druga sesja tej samej
  // sprawy i sprawa już opłacona dają changes = 0 i nie uruchamiają analizy.
  const zmiana = await env.DB.prepare(
    `UPDATE cases SET stripe_session_id = ?, stripe_payment_intent = COALESCE(?, stripe_payment_intent),
            plan = ?, addons = ?, status = 'paid', platnosc = 'oplacona', platnosc_at = ?, updated_at = ?
     WHERE id = ? AND status = 'pending'
       AND (stripe_session_id IS NULL OR stripe_session_id = '' OR stripe_session_id = ?)`
  ).bind(sesja.id, tekst(sesja.payment_intent), planId, JSON.stringify(dodatki), now, now, caseId, sesja.id).run();

  if ((zmiana.meta?.changes ?? 0) === 0) {
    const zapisana = await env.DB
      .prepare("SELECT stripe_session_id, status FROM cases WHERE id = ?")
      .bind(caseId)
      .first<{ stripe_session_id: string | null; status: string }>();
    if (zapisana?.stripe_session_id !== sesja.id) {
      // Płatność nadmiarowa trafia do osobnego rejestru: jej zwrot nie może zmienić płatności finansującej (PŁ-09).
      if (zapisana) await zapiszNadmiarowa(env, "sprawa", caseId, sesja);
      await zapiszZdarzenie(env, "platnosc.pominieta", { sprawa: caseId, plan: planId, kod: zapisana?.status ?? "brak_sprawy" }, "warn");
      await alertOperatora(env, "Płatność bez analizy — sprawa nieznana albo już opłacona (zwrot?)", {
        sprawa: caseId,
        sesja: sesja.id,
        payment_intent: sesja.payment_intent ?? "",
        kwota_gr: sesja.amount_total ?? "",
        stan_sprawy: zapisana?.status ?? "brak sprawy",
        sesja_zapisana: zapisana?.stripe_session_id ?? "",
      });
    }
    return { odpowiedz: json({ ok: true, pominiete: true }), sprawaId: caseId };
  }

  await zapiszZdarzenieLejka(env, "case_paid", caseId, {
    plan: planId, kwotaZl: nettoGr !== null ? nettoGr / 100 : null,
  });
  // Anonimowy dzienny licznik zakupów (bez kanału: serwer nie zna źródła wejścia), niezależny od zgody na cookies.
  await zliczLejek(env, { zdarzenie: "zakup", kanal: "-", kampania: "-", krok: String(planId).toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40) || "-" });

  const email = (sesja.customer_email || sesja.customer_details?.email || "").trim().toLowerCase();
  const newsletterOptIn = sesja.metadata?.newsletterOptIn === "true";
  let userId: string | null = null;
  let isNewUser = false;

  if (email) {
    void markRecovered(env, email);
    const nowyId = crypto.randomUUID();
    const wstawiony = await env.DB.prepare(
      `INSERT INTO users (id, email, email_verified_at, terms_accepted_at, newsletter_opt_in_at,
                          paid_cases_count, last_active_at, created_at)
       VALUES (?, ?, NULL, ?, ?, 0, ?, ?)
       ON CONFLICT(email) DO NOTHING`
    ).bind(nowyId, email, now, newsletterOptIn ? now : null, now, now).run();
    isNewUser = (wstawiony.meta?.changes ?? 0) > 0;
    const konto = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first<{ id: string }>();
    userId = konto?.id ?? null;

    if (userId && !isNewUser && newsletterOptIn) {
      await env.DB.prepare(
        `UPDATE users SET newsletter_opt_in_at = COALESCE(newsletter_opt_in_at, ?),
                         newsletter_unsubscribed_at = NULL, last_active_at = ?
         WHERE id = ?`
      ).bind(now, now, userId).run();
    }
    if (userId) {
      // Licznik jest przeliczany z cases (a nie zwiekszany), wiec powtorka, zwrot i sprawy
      // sprzed webhooka nie rozjezdzaja go z lista spraw. Przypiecie sprawy musi byc pierwsze.
      await env.DB.batch([
        env.DB.prepare("UPDATE cases SET user_id = COALESCE(user_id, ?) WHERE id = ?").bind(userId, caseId),
        env.DB.prepare(
          `UPDATE users SET paid_cases_count = ${sqlLicznikOplaconych("users.id")}, last_active_at = ? WHERE id = ?`
        ).bind(now, userId),
      ]);
    }
  }

  await zapiszZdarzenie(env, "platnosc.oplacona", {
    sprawa: caseId, plan: planId, kwota_gr: sesja.amount_total ?? null, dodatki: dodatki.length, nowy_klient: isNewUser,
  });
  ctx.waitUntil(analyzeCase(caseId, env));
  // Konsultacja ekspercka: obok analizy w zakresie Pakietu Sprawy zapis w D1,
  // powiadomienie obsługi i link do umówienia terminu dla klienta.
  if (planId === PAKIET_KONSULTACJI) {
    ctx.waitUntil(przyjmijKonsultacje(env, caseId).catch((e) => bladDziennika(env, "konsultacja", e, { sprawa: caseId })));
  }
  ctx.waitUntil(wyslijPoZakupie(env, {
    caseId, email, userId, isNewUser, newsletterOptIn, planId, dodatki, kwotaGr: sesja.amount_total ?? null, kwotaNettoGr: nettoGr, now,
  }));
  return { odpowiedz: json({ ok: true }), sprawaId: caseId };
}

const MAKS_PROB_POTWIERDZENIA = 5;

/**
 * Potwierdzenie zamówienia (umowa na trwałym nośniku) dla sprawy. Zwraca wynik wysyłki; zapis stanu
 * (potwierdzenie_mail) robi wywołujący. Kwoty podane z webhooka są dokładne, przy ponowieniu z crona
 * liczone z cennika.
 */
async function wyslijPotwierdzenieSprawy(
  env: Env, caseId: string, opcje: { email?: string; planId?: string; dodatki?: string[]; kwotaGr?: number | null; kwotaNettoGr?: number | null } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sprawa = await env.DB
    .prepare("SELECT email, plan, addons, access_token, zgody_at, zgody_wersja FROM cases WHERE id = ?")
    .bind(caseId)
    .first<{ email: string; plan: string | null; addons: string | null; access_token: string | null; zgody_at: number | null; zgody_wersja: string | null }>();
  if (!sprawa) return { ok: false, error: "brak sprawy" };
  const email = opcje.email || sprawa.email;
  const planId = opcje.planId ?? sprawa.plan ?? "";
  let dodatki = opcje.dodatki;
  if (!dodatki) {
    try { dodatki = dozwoloneDodatki(planId, dodatkiZMetadanych(sprawa.addons ?? "")); } catch { dodatki = []; }
  }
  let nettoGr = opcje.kwotaNettoGr;
  if (nettoGr === undefined) nettoGr = produktDokupienia(planId) ? kwotaDokupienia(planId) : kwotaZamowienia(planId, dodatki);
  const kwotaGr = opcje.kwotaGr !== undefined ? opcje.kwotaGr : nettoGr !== null ? bruttoZNetto(nettoGr) : null;
  const linkWyniku = `${FRONTEND}/wynik/${caseId}${sprawa.access_token ? `?token=${encodeURIComponent(sprawa.access_token)}` : ""}`;
  const tpl = templatePotwierdzenieZamowienia(email, {
    sprawaId: caseId,
    plan: nazwaZamowienia(planId, dodatki),
    kwotaGr,
    kwotaNettoGr: nettoGr,
    zgodyAt: sprawa.zgody_at ?? null,
    wersjaDokumentow: sprawa.zgody_wersja ?? null,
    linkWyniku,
  });
  const wynik = await wyslijPoczte(env, "potwierdzenie-zamowienia", { to: email, subject: tpl.subject, html: tpl.html });
  return wynik.ok ? { ok: true } : { ok: false, error: wynik.error };
}

/**
 * Cron: ponawia potwierdzenia zamówień, których wysyłka się nie udała (ustalenie audytu z 19.10.2026: potwierdzenie zamówienia bez ponowienia przy błędzie wysyłki), na wzór ponowPowiadomieniaOWyniku.
 * Zajęcie próby warunkiem na liczniku nie pozwala dwóm przebiegom wysłać tej samej wiadomości.
 */
export async function ponowPotwierdzeniaZamowien(env: Env): Promise<number> {
  const czekajace = await env.DB.prepare(
    `SELECT id, potwierdzenie_mail_proby AS proby FROM cases
     WHERE platnosc = 'oplacona' AND potwierdzenie_mail = 'oczekuje' AND updated_at < ?
     ORDER BY updated_at LIMIT 10`
  ).bind(Date.now() - 5 * 60 * 1000).all<{ id: string; proby: number | null }>();
  let wyslane = 0;
  for (const { id, proby: p } of czekajace.results ?? []) {
    try {
      const proby = Number(p || 0);
      const zajecie = await env.DB.prepare(
        "UPDATE cases SET potwierdzenie_mail_proby = ? WHERE id = ? AND potwierdzenie_mail = 'oczekuje' AND potwierdzenie_mail_proby = ?"
      ).bind(proby + 1, id, proby).run();
      if (!zajecie.meta?.changes) continue;
      const wynik = await wyslijPotwierdzenieSprawy(env, id);
      if (wynik.ok) {
        await env.DB.prepare("UPDATE cases SET potwierdzenie_mail = 'wyslane' WHERE id = ?").bind(id).run();
        wyslane++;
      } else if (proby + 1 >= MAKS_PROB_POTWIERDZENIA) {
        await env.DB.prepare("UPDATE cases SET potwierdzenie_mail = 'nieudane' WHERE id = ?").bind(id).run();
        await alertOperatora(env, "Klient nie dostał potwierdzenia zamówienia", {
          sprawa: id, prob: proby + 1, "ostatni błąd": wynik.error.slice(0, 200),
          "co zrobić": "wyślij klientowi potwierdzenie zamówienia ręcznie (adres w sprawie)",
        });
      }
    } catch (err) {
      await bladDziennika(env, "ponowienie_potwierdzenia", err, { sprawa: id });
    }
  }
  return wyslane;
}

async function wyslijPoZakupie(env: Env, d: {
  caseId: string; email: string; userId: string | null; isNewUser: boolean;
  newsletterOptIn: boolean; planId: string; dodatki: string[]; kwotaGr: number | null; kwotaNettoGr: number | null; now: number;
}): Promise<void> {
  if (!d.email) return;
  try {
    const wynik = await wyslijPotwierdzenieSprawy(env, d.caseId, {
      email: d.email, planId: d.planId, dodatki: d.dodatki, kwotaGr: d.kwotaGr, kwotaNettoGr: d.kwotaNettoGr,
    });
    try {
      // Brak kolumn (migracja jeszcze niewykonana) nie może przerwać reszty wiadomości po zakupie.
      await env.DB.prepare(
        "UPDATE cases SET potwierdzenie_mail = ?, potwierdzenie_mail_proby = potwierdzenie_mail_proby + 1 WHERE id = ?"
      ).bind(wynik.ok ? "wyslane" : "oczekuje", d.caseId).run();
    } catch (err) {
      await bladDziennika(env, "potwierdzenie_zamowienia_stan", err, { sprawa: d.caseId });
    }
  } catch (err) {
    await bladDziennika(env, "potwierdzenie_zamowienia", err, { sprawa: d.caseId });
    try {
      await env.DB.prepare(
        "UPDATE cases SET potwierdzenie_mail = 'oczekuje', potwierdzenie_mail_proby = potwierdzenie_mail_proby + 1 WHERE id = ?"
      ).bind(d.caseId).run();
    } catch { /* brak kolumn przed migracją */ }
  }

  if (d.isNewUser && d.userId) {
    try {
      const { plaintext, hash } = await createMagicToken();
      await env.DB.prepare(
        "INSERT INTO magic_links (token_hash, email, user_id, purpose, metadata, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(
        hash, d.email, d.userId, "signup-verify",
        JSON.stringify({ terms_accepted: true, newsletter_opt_in: d.newsletterOptIn }),
        d.now + SIGNUP_TTL_MS, d.now,
      ).run();
      const verifyUrl = `${ADRES_STREFY_KLIENTA}/potwierdz-email?token=${plaintext}&purpose=signup-verify`;
      const tpl = templateSignupVerify(d.email, verifyUrl);
      await wyslijPoczte(env, "signup-verify", { to: d.email, subject: tpl.subject, html: tpl.html });
    } catch (err) {
      await bladDziennika(env, "mail_rejestracji", err, { sprawa: d.caseId });
    }
  }

  if (d.newsletterOptIn && d.userId) {
    const unsubUrl = `${FRONTEND}/wypisz?u=${d.userId}`;
    const tpl = templateNewsletterWelcome(d.email, unsubUrl);
    try {
      await wyslijPoczte(env, "newsletter-powitanie", {
        to: d.email,
        subject: tpl.subject,
        html: tpl.html,
        headers: { "List-Unsubscribe": `<${unsubUrl}>` },
      });
    } catch (err) {
      await bladDziennika(env, "mail_newslettera", err, { sprawa: d.caseId });
    }
  }
}

async function platnoscNieudana(sesja: SesjaCheckout, env: Env): Promise<string | null> {
  const caseId = sesja.metadata?.caseId ?? null;
  if (!caseId) return null;
  // Nieudana płatność odroczona zwalnia przypięcie sesji: klient może opłacić sprawę nową sesją (PŁ-03).
  // Znacznik sesji blokuje spóźnione completed tej samej sesji.
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE cases SET platnosc = 'nieudana', stripe_session_id = NULL, platnosc_at = ?, updated_at = ?
       WHERE id = ? AND stripe_session_id = ? AND status = 'pending'`
    ).bind(Date.now(), Date.now(), caseId, sesja.id),
    env.DB.prepare("INSERT OR IGNORE INTO stripe_zdarzenia (id, typ, sprawa_id, created_at) VALUES (?, ?, ?, ?)")
      .bind(ZNACZNIK_NIEUDANEJ_SESJI + sesja.id, "znacznik.sesja_nieudana", caseId, Date.now()),
  ]);
  await zapiszZdarzenie(env, "platnosc.nieudana", { sprawa: caseId, plan: sesja.metadata?.planId ?? null }, "warn");
  return caseId;
}

async function sprawaPlatnosci(
  env: Env,
  metadane: unknown,
  paymentIntent: string | null,
): Promise<{ id: string; status: string; email: string; stripe_payment_intent: string | null } | null> {
  type Wiersz = { id: string; status: string; email: string; stripe_payment_intent: string | null };
  const caseId = tekst((metadane as Record<string, unknown> | null)?.caseId);
  if (caseId) {
    const w = await env.DB.prepare("SELECT id, status, email, stripe_payment_intent FROM cases WHERE id = ?")
      .bind(caseId).first<Wiersz>();
    if (w) return w;
  }
  if (paymentIntent) {
    return await env.DB.prepare("SELECT id, status, email, stripe_payment_intent FROM cases WHERE stripe_payment_intent = ?")
      .bind(paymentIntent).first<Wiersz>();
  }
  return null;
}

/** Czy sprawa należy do zamówienia produktu (analiza VIP): wtedy zwrot i spór rozliczają też zamówienie. */
async function sprawaZZamowienia(env: Env, caseId: string): Promise<boolean> {
  return !!(await env.DB.prepare("SELECT 1 AS jest FROM zamowienia_produktow WHERE case_id = ?").bind(caseId).first());
}

/**
 * Zwrot albo spór płatności, która nie finansuje sprawy (druga opłacona sesja, ręczna płatność ze wskazaniem
 * sprawy w metadanych): rozliczenie w rejestrze nadmiarowych, sprawa bez zmian (PŁ-09). Zwraca true, gdy tak było.
 */
async function platnoscObcaSprawie(
  env: Env, sprawa: { id: string; stripe_payment_intent: string | null }, pi: string | null, stan: string, obiekt: Obiekt, typ: string,
): Promise<boolean> {
  if (!pi || !sprawa.stripe_payment_intent || pi === sprawa.stripe_payment_intent) return false;
  await env.DB.prepare("UPDATE platnosci_nadmiarowe SET stan = ?, updated_at = ? WHERE payment_intent = ?")
    .bind(stan, Date.now(), pi).run();
  await zapiszZdarzenie(env, "platnosc.nadmiarowa", { sprawa: sprawa.id, kod: stan }, "warn");
  await alertOperatora(env, `${typ === "charge.refunded" ? "Zwrot" : "Spór"} płatności, która nie finansuje sprawy — płatność sprawy bez zmian`, {
    sprawa: sprawa.id, payment_intent_zdarzenia: pi, payment_intent_sprawy: sprawa.stripe_payment_intent,
    charge: obiekt.id ?? "", kwota_gr: obiekt.amount ?? "", zwrocono_gr: obiekt.amount_refunded ?? "",
  });
  return true;
}

async function obsluzZwrot(charge: Obiekt, env: Env): Promise<string | null> {
  const sprawa = await sprawaPlatnosci(env, charge.metadata, tekst(charge.payment_intent));
  if (!sprawa) return null;
  const kwota = Number(charge.amount ?? 0);
  const zwrocono = Number(charge.amount_refunded ?? 0);
  const pelny = charge.refunded === true || (kwota > 0 && zwrocono >= kwota);
  const now = Date.now();
  if (await platnoscObcaSprawie(env, sprawa, tekst(charge.payment_intent), pelny ? "zwrocona" : "zwrocona_czesciowo", charge, "charge.refunded")) {
    return sprawa.id;
  }
  // Każde zdarzenie zwrotu (także drugi zwrot częściowy z tym samym stanem) daje wpis i alert;
  // powtórną dostawę tego samego zdarzenia zatrzymuje przejęcie w handleWebhook. Stan zwrotu jest
  // monotoniczny: spóźnione zdarzenie częściowego zwrotu nie cofa pełnego (PŁ-08).
  await env.DB.prepare(
    `UPDATE cases SET platnosc = CASE WHEN platnosc = 'zwrocona' THEN 'zwrocona' ELSE ? END, platnosc_at = ?, updated_at = ?,
            status = CASE WHEN ? = 1 AND status IN ('pending', 'paid') THEN 'refunded' ELSE status END
     WHERE id = ?`
  ).bind(pelny ? "zwrocona" : "zwrocona_czesciowo", now, now, pelny ? 1 : 0, sprawa.id).run();
  await zapiszZdarzenie(env, "platnosc.zwrot", {
    sprawa: sprawa.id, kod: pelny ? "pelny" : "czesciowy", kwota_gr: kwota, zwrocono_gr: zwrocono, stan_analizy: sprawa.status,
  }, "warn");
  await env.DB.prepare(
    `UPDATE users SET paid_cases_count = ${sqlLicznikOplaconych("users.id")}
     WHERE id = (SELECT user_id FROM cases WHERE id = ?)`
  ).bind(sprawa.id).run();
  await alertOperatora(env, pelny ? "Zwrot płatności (pełny)" : "Zwrot płatności (częściowy)", {
    sprawa: sprawa.id,
    stan_analizy: sprawa.status,
    charge: charge.id ?? "",
    kwota_gr: kwota,
    zwrocono_gr: zwrocono,
  });
  return sprawa.id;
}

async function obsluzSpor(typ: string, spor: Obiekt, env: Env): Promise<string | null> {
  const sprawa = await sprawaPlatnosci(env, spor.metadata, tekst(spor.payment_intent));
  if (!sprawa) return null;
  const stan = typ === "charge.dispute.created"
    ? "spor"
    : spor.status === "won" ? "spor_wygrany" : spor.status === "lost" ? "spor_przegrany" : "spor";
  const now = Date.now();
  if (await platnoscObcaSprawie(env, sprawa, tekst(spor.payment_intent), stan, spor, typ)) return sprawa.id;
  await env.DB.prepare("UPDATE cases SET platnosc = ?, platnosc_at = ?, updated_at = ? WHERE id = ?")
    .bind(stan, now, now, sprawa.id).run();
  await zapiszZdarzenie(env, "platnosc.spor", { sprawa: sprawa.id, kod: stan, powod: tekst(spor.reason), kwota_gr: Number(spor.amount ?? 0) }, "warn");
  await alertOperatora(env, typ === "charge.dispute.created" ? "Spór płatności (chargeback) otwarty" : "Spór płatności zamknięty", {
    sprawa: sprawa.id,
    spor: spor.id ?? "",
    status_sporu: spor.status ?? "",
    powod: spor.reason ?? "",
    kwota_gr: spor.amount ?? "",
    termin_odpowiedzi: (spor.evidence_details as Obiekt | undefined)?.due_by ?? "",
  });
  return sprawa.id;
}
