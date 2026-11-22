// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { handleCreateCase, handleGetCase, handleUploadFile, handleZapiszDanePisma } from "./routes/cases";
import { handleTrack, handleLicznik } from "./routes/track";
import { handleWebhook, ponowPotwierdzeniaZamowien } from "./routes/webhook";
import { handleStripeWebhook } from "./routes/stripe-webhook";
import { analyzeCase, przyjmijWynikCli, ponowPowiadomieniaONiepowodzeniu, ponowPowiadomieniaOWyniku } from "./routes/analyze";
import { trybEngine, zapiszPorownanie, nieudaneBiegiCli, stanZleceniaWProxy } from "./lib/engine-cli";
import { handleIngest } from "./routes/ingest";
import { runScheduledUpdate } from "./routes/cron-update";
import { handleRequestLink, handleVerify, handleVerifyPost, handleLogout, handleStanSesji } from "./routes/auth";
import { handleMe, handleUserCases, handleUnsubscribeNewsletter, handlePublicUnsubscribe,
  handleProfilZapis, handleNewsletter, handleEksport, handleUsunKonto } from "./routes/users";
import { handleZmienEmail } from "./routes/auth";
import { sekretZgodny } from "./lib/auth";
import { DOZWOLONE_POCHODZENIA } from "./lib/pochodzenie";
import { handleStatystyki, handleWeryfikacjaSprawyDoKasy } from "./routes/internal";
import { handleDziennik } from "./routes/dziennik";
import { zapiszZdarzenie, blad as bladDziennika, wzorzecSciezki, usunStareZdarzenia } from "./lib/dziennik";
import { uruchomRetencje, trybZegara, zapiszBiegRetencji, type TrybRetencji } from "./lib/retencja";
import { alertOperatora } from "./lib/alert-operatora";
import { handleOmowienieLex, handleCzat } from "./routes/lex-omowienie";
import { handleSprawy, handlePonow } from "./routes/sprawy";
import { handleAbandonmentRegister, handleAbandonmentWypisz, runAbandonmentFollowup } from "./routes/abandonment";
import { handlePlikWewnetrzny } from "./lib/pliki";
import { handleOfertaDokupienia, handleDokupienie, handleStanKonsultacji, handleTerminKonsultacji,
  handleWykazKonsultacji, handleDecyzjaKonsultacji, przypomnijKonsultacje, odtworzKonsultacje } from "./routes/zamowienia";
import { handleOfertaProduktow, handleZamowProdukt, handleStanZamowienia, handleDaneSesjiPlatnosci,
  handleWykazProduktow, handleObslugaProduktu, przypomnijObsluge, usunWygasleSesjeLexArena,
  wznowRealizacjeProduktow } from "./routes/produkty";
import { handleStanAbonamentu, handleNowaAnaliza, handleListaAnaliz, handleWynikAnalizy, handleLimityApi,
  handleNowyKlucz, handleUniewaznijKlucz, handleSubskrypcjaStripe, handleRezygnacja } from "./routes/abonamenty";
import { obsluzKonto } from "./routes/konto";
import { handleDostepLexArena, handleNowaSesja, handleStanSesjiLexArena, handleTura, handleRaport,
  handleListaOczekujacych, handlePotwierdzenieListy, handleRaportDlaWitryny } from "./routes/lexarena";
import { CRON_RETENCJI, CRON_TYGODNIOWY, rateBuckets } from "./lib/harmonogram";

export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  VECTORIZE: VectorizeIndex;
  AI: Ai;                      // Cloudflare Workers AI (tylko do embeddingów bge-m3)
  FRONTEND_URL: string;
  WORKER_SECRET: string;
  STRIPE_WEBHOOK_SECRET_WORKER?: string; // sekret endpointu Stripe → Worker (D12): wrangler secret put STRIPE_WEBHOOK_SECRET_WORKER
  ENGINE_TRYB?: string;    // wylaczony | cien | pierwszy | wylacznie
  ENGINE_URL?: string;     // adres proxy, np. https://e-kancelaria.app
  PLIKI_WYMAGAJA_TOKENU?: string; // "1" = wgranie pliku wymaga tokenu dostepu sprawy
  ENGINE_SECRET?: string;  // sekret proxy — wylacznie przez wrangler secret put       // shared secret: Next.js → Worker (wrangler secret put WORKER_SECRET)
  ANTHROPIC_API_KEY: string;   // Claude API key (wrangler secret put ANTHROPIC_API_KEY)
  TAVILY_API_KEY?: string;     // Opcjonalne — live web search dla premium pakietów
  RESEND_API_KEY: string;      // Resend — wysyłka magic linków i newslettera
  JWT_SECRET: string;          // HS256 secret do session JWT (32+ bajtów hex)
  OPERATOR_EMAIL?: string;     // adres alertów o nieudanych analizach (jak w monitoringu)
  ALERT_EMAIL?: string;        // adres powiadomień obsługi o zwrotach i sporach (domyślnie support@)
  RETENCJA_TRYB?: string;      // "proba" = zegar dobowy tylko liczy, co usunąłby; inna wartość = usuwa
}

// Zlecenie, ktore proxy trzyma dluzej niz limit proxy z zapasem (PROXY_LIMIT_CZASU = 2 h),
// uchodzi za zawieszone mimo potwierdzenia, zeby sprawa nie wisiala bez konca.
const PROG_UFNOSCI_PROXY_S = 3 * 60 * 60;

const ALLOWED_ORIGINS = DOZWOLONE_POCHODZENIA;

// Limit zadan na adres: licznik w pamieci instancji (rateBuckets) i trwaly w D1 dla tras kosztownych.
// Klucz to wzorzec trasy, nie pelna sciezka (03.09.2026: /analyze/<sprawa> omijalo limit).
const RATE_WINDOW_MS = 60_000;
const RATE_LIMITS: Record<string, number> = {
  // Odpytywanie wyniku co 4–10 s przez do 35 min: osobny koszyk, bez licznika trwałego.
  "GET /cases/": 60,
  // Strona zamówienia odpytuje stan co 3 s przez 5 min (20/min): bez osobnego koszyka trafiała
  // w limit zamówień (10/min, licznik trwały) i po pół minuty pokazywała błąd.
  "GET /produkty/zamowienie/": 60,
  "/cases": 10,
  "/files": 20,
  "/analyze/": 5,
  "/webhook": 50,
  "/stripe/webhook": 300,
  "/auth/request-link": 5,
  "/track": 120,
  "/licznik": 120,
  "/users/me/profil": 20,
  "/users/me/eksport": 5,
  "/users/me/usun": 3,
  "/internal/lex-omowienie": 30,
  "/internal/czat": 30,
  "/internal/sprawy": 60,
  "/internal/dziennik": 60,
  "/internal/ponow": 10,
  "/internal/plik/": 120,
  "/users/me/zmien-email": 5,
  "/dokupienie": 10,
  "/konsultacje/": 20,
  "/internal/konsultacje": 60,
  // Produkty spoza kreatora (abonamenty, LexArena, VIP) i dostęp w ramach abonamentu.
  "/produkty/zamow": 10,
  "/oferta/": 60,
  "/abonament/analiza": 10,
  "/v1/analizy": 10,
  "/abonament/klucz": 10,
  "/abonament/rezygnacja": 5,
  "/abonament": 30,
  "/lexarena/sesje": 20,
  "/internal/produkty": 60,
  "/internal/abonament": 30,
  "/internal/lexarena": 60,
  // Konto klienta: zapis do przestrzeni (pliki, notatki, kopie do sprawy) i odczyty panelu.
  "/konto/pliki": 30,
  "/konto/notatki": 30,
  "/konto/eksport-danych": 3,
  "/konto": 60,
  "/internal/lex-ai": 60,
  // Odczyty stanu i wyników odpytywane w pętli: osobny koszyk, bez licznika trwałego.
  "GET /abonament": 60,
  // Trasy, ktore do 07.10.2026 dzielily jeden koszyk "domyslna" (30/min na adres):
  // odpytywanie jednej nie moglo zablokowac pozostalych, ale tez nie mialy wlasnych limitow.
  "/wynik-cli/": 60,
  "/abandonment/": 10,
  "/newsletter/": 10,
  "/auth/stan": 60,
  "/auth/verify": 20,
  "/auth/logout": 20,
  "/ingest": 5,
  "/health": 60,
  "/users/me": 60,   // po trasach /users/me/..., ktore maja wlasne limity wyzej
};

// Trasy, ktorych naduzycie kosztuje pieniadze albo reputacje nadawcy poczty.
// Tylko one placa za licznik trwaly.
const TRASY_KOSZTOWNE = ["/analyze/", "/cases", "/files", "/auth/request-link", "/dokupienie", "/konsultacje/",
  "/produkty/zamow", "/abonament/analiza", "/v1/analizy", "/abonament/klucz", "/lexarena/sesje", "/abandonment/",
  "/konto/pliki", "/konto/notatki", "/konto/eksport-danych"];

function wzorzecTrasy(path: string, metoda = "POST"): string {
  if (metoda === "GET" && path.startsWith("/cases/")) return "GET /cases/";
  if (metoda === "GET" && path.startsWith("/produkty/zamowienie/")) return "GET /produkty/zamowienie/";
  // Odczyty konta (stan, wykaz, pobranie) nie płacą za licznik trwały tras zapisu.
  if (metoda === "GET" && path.startsWith("/konto")) return "/konto";
  if (metoda === "GET" && (path.startsWith("/v1/") || path.startsWith("/abonament") || path.startsWith("/lexarena/"))) return "GET /abonament";
  return Object.keys(RATE_LIMITS).find((p) => path.startsWith(p)) ?? "domyslna";
}

function limitTrasy(wzorzec: string): number {
  return RATE_LIMITS[wzorzec] ?? 30;
}

// Wpisy po uplywie okna nie sluza niczemu; bez sprzatania mapa rosla z kazdym nowym adresem.
const MAKS_WPISOW_PAMIECI = 500;

function checkRateLimit(ip: string, path: string, metoda: string): boolean {
  const wzorzec = wzorzecTrasy(path, metoda);
  const limit = limitTrasy(wzorzec);
  const key = `${ip}:${wzorzec}`;
  const now = Date.now();
  if (rateBuckets.size > MAKS_WPISOW_PAMIECI) {
    for (const [k, v] of rateBuckets) if (v.resetAt < now) rateBuckets.delete(k);
  }
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > limit;
}

/**
 * Licznik trwaly w D1. Okno jest przypiete do pelnej minuty, wiec klucz sam
 * wygasa i nie trzeba osobnego sprzatania poza cotygodniowym czyszczeniem.
 * Blad bazy nie moze zablokowac klienta — przy niepowodzeniu przepuszczamy.
 */
async function limitTrwaly(env: Env, ip: string, path: string, metoda: string): Promise<boolean> {
  const wzorzec = wzorzecTrasy(path, metoda);
  if (!TRASY_KOSZTOWNE.includes(wzorzec)) return false;
  const limit = limitTrasy(wzorzec);
  const okno = Math.floor(Date.now() / RATE_WINDOW_MS);
  const klucz = `${ip}|${wzorzec}|${okno}`;
  try {
    await env.DB.prepare(
      `INSERT INTO limity_zadan (klucz, liczba, okno) VALUES (?, 1, ?)
       ON CONFLICT(klucz) DO UPDATE SET liczba = liczba + 1`,
    ).bind(klucz, okno).run();
    const w = await env.DB
      .prepare("SELECT liczba FROM limity_zadan WHERE klucz = ?")
      .bind(klucz)
      .first<{ liczba: number }>();
    return (w?.liczba ?? 0) > limit;
  } catch {
    return false;
  }
}

function getClientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    // Każda metoda tras musi tu być, inaczej preflight blokuje żądanie.
    "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Worker-Secret",
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

const obsluga = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const origin = request.headers.get("Origin");
    const cors = getCorsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // Zmiana stanu z przeglądarki tylko z dozwolonego pochodzenia albo z formularza Workera (odmowa CORS nie cofa zapisu).
    const zSerweraWitryny = await sekretZgodny(request, env.WORKER_SECRET);
    if (!["GET", "HEAD"].includes(request.method) && !zSerweraWitryny) {
      const witryna = request.headers.get("Sec-Fetch-Site");
      const obcePochodzenie = origin !== null && origin !== url.origin && !ALLOWED_ORIGINS.includes(origin);
      if (obcePochodzenie || (origin === null && (witryna === "cross-site" || witryna === "same-site"))) {
        return new Response(JSON.stringify({ error: "Niedozwolone pochodzenie żądania", kod: "zle_pochodzenie" }), {
          status: 403, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
    }

    // ─── ROBOTS / SITEMAP ────────────────────────────────────────────
    // UWAGA, wbrew pierwszemu odruchowi: NIE blokujemy tu crawlowania.
    //
    // Wcześniejsza wersja miała "Disallow: /" i to właśnie ono trzymało
    // https://api.e-kancelaria.app/ w raporcie „zeskanowana, ale jeszcze nie
    // zindeksowana". Zakaz w robots.txt nie usuwa adresu z indeksu — on tylko
    // zabrania go POBRAĆ, więc Googlebot nigdy nie widzi nagłówka
    // X-Robots-Tag: noindex, który każe adres wyrzucić. Żeby Google porzucił
    // adres, musi mieć prawo go pobrać i zobaczyć noindex.
    //
    // Dlatego: crawlowanie dozwolone, a wykluczenie z indeksu realizuje
    // nagłówek noindex zwracany przy każdej odpowiedzi tej subdomeny.
    if (path === "/robots.txt" && (request.method === "GET" || request.method === "HEAD")) {
      const body = [
        "# api.e-kancelaria.app — subdomena backendowa.",
        "# Wszystkie endpointy zwracają JSON dla SPA, nigdy treści dla ludzi.",
        "# Wykluczenie z wyników realizuje nagłówek X-Robots-Tag: noindex,",
        "# a nie zakaz pobierania — inaczej robot nie zobaczyłby tego nagłówka.",
        "# Strona produktu: https://e-kancelaria.app",
        "",
        "User-agent: *",
        "Allow: /",
        "",
      ].join("\n");
      return new Response(body, {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
    // Niektóre crawlery próbują też /sitemap.xml — odpowiadamy pustą listą
    if (path === "/sitemap.xml" && (request.method === "GET" || request.method === "HEAD")) {
      const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n';
      return new Response(body, {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    // Rate limiting — warstwa w pamieci, potem trwala dla tras kosztownych
    // Serwer witryny (z sekretem) podaje adres odwiedzającego: limit per osoba, nie per serwer.
    const zSerwera = zSerweraWitryny;
    const clientIp = (zSerwera && request.headers.get("X-Klient-IP")) || getClientIp(request);
    if (checkRateLimit(clientIp, path, request.method) || await limitTrwaly(env, clientIp, path, request.method)) {
      return new Response(JSON.stringify({ error: "Zbyt wiele zapytań. Spróbuj za chwilę." }), {
        status: 429,
        headers: { ...cors, "Content-Type": "application/json", "Retry-After": "60" },
      });
    }

    let response: Response;
    // Konto klienta: plan, przestrzeń, zamówienia; zużycie zapytań wyszukiwarki AI (serwer witryny).
    const odpowiedzKonta = path.startsWith("/konto/") || path.startsWith("/internal/lex-ai/")
      ? await obsluzKonto(path, request.method, request, env)
      : null;

    // POST /cases — utwórz sprawę przed płatnością
    if (odpowiedzKonta) {
      response = odpowiedzKonta;
    }
    else if (path === "/track" && request.method === "POST") {
      response = await handleTrack(request, env);
    }
    else if (path === "/licznik" && request.method === "POST") {
      response = await handleLicznik(request, env);
    }
    else if (path === "/cases" && request.method === "POST") {
      response = await handleCreateCase(request, env);
    }
    // POST /cases/:id/dane-pisma — klient uzupełnia dane stron do komparycji pisma (token sprawy albo sesja)
    else if (path.startsWith("/cases/") && path.endsWith("/dane-pisma") && request.method === "POST") {
      response = await handleZapiszDanePisma(path.slice("/cases/".length, -"/dane-pisma".length), request, env);
    }
    // GET /cases/:id — pobierz status/wynik sprawy (polling ze strony wynik)
    else if (path.startsWith("/cases/") && request.method === "GET") {
      const id = path.slice("/cases/".length);
      response = await handleGetCase(id, env, request);
    }
    // POST /files — upload pliku do R2
    else if (path === "/files" && request.method === "POST") {
      response = await handleUploadFile(request, env);
    }
    // POST /webhook — Stripe event przekazany z Next.js
    else if (path === "/webhook" && request.method === "POST") {
      response = await handleWebhook(request, env, ctx);
    }
    else if (path === "/stripe/webhook" && request.method === "POST") {
      response = await handleStripeWebhook(request, env, ctx);
    }
    // POST /analyze/:caseId — ręczny trigger (wymaga WORKER_SECRET)
    else if (path.startsWith("/analyze/") && request.method === "POST") {
      if (!zSerwera) {
        response = new Response(JSON.stringify({ error: "Nieautoryzowany" }), {
          status: 401, headers: { "Content-Type": "application/json" },
        });
      } else {
        const caseId = path.slice("/analyze/".length);
        ctx.waitUntil(analyzeCase(caseId, env));
        response = new Response(JSON.stringify({ status: "analyzing" }), {
          headers: { "Content-Type": "application/json" },
        });
      }
    }
    // POST /wynik-cli/:caseId — wynik odeslany przez proxy po pracy engine CLI
    else if (path.startsWith("/wynik-cli/") && request.method === "POST") {
      if (!zSerwera) {
        response = new Response(JSON.stringify({ error: "Nieautoryzowany" }), {
          status: 401, headers: { "Content-Type": "application/json" },
        });
      } else {
        response = await przyjmijWynikCli(path.slice("/wynik-cli/".length), request, env, ctx);
      }
    }
    // POST /ingest — seed bazy prawnej (ustawy) — wymaga WORKER_SECRET
    else if (path === "/ingest" && (request.method === "POST" || request.method === "GET")) {
      response = await handleIngest(request, env);
    }
    // ─── AUTH ROUTES ──────────────────────────────────────
    else if (path === "/auth/request-link" && request.method === "POST") {
      response = await handleRequestLink(request, env);
    }
    else if (path === "/auth/verify" && request.method === "GET") {
      response = await handleVerify(request, env);
    }
    else if (path === "/auth/verify" && request.method === "POST") {
      response = await handleVerifyPost(request, env);
    }
    else if (path === "/auth/logout" && request.method === "POST") {
      response = await handleLogout(request, env);
    }
    // ─── USER ROUTES (wymagają JWT) ──────────────────────
    else if (path === "/auth/stan" && request.method === "GET") {
      response = await handleStanSesji(request, env);
    }
    else if (path === "/users/me" && request.method === "GET") {
      response = await handleMe(request, env);
    }
    else if (path === "/users/me/cases" && request.method === "GET") {
      response = await handleUserCases(request, env);
    }
    else if (path === "/users/me/unsubscribe-newsletter" && request.method === "POST") {
      response = await handleUnsubscribeNewsletter(request, env);
    }
    else if (path === "/users/me/profil" && request.method === "PATCH") {
      response = await handleProfilZapis(request, env);
    }
    else if (path === "/users/me/zmien-email" && request.method === "POST") {
      response = await handleZmienEmail(request, env);
    }
    else if (path === "/users/me/newsletter" && request.method === "POST") {
      response = await handleNewsletter(request, env);
    }
    else if (path === "/users/me/eksport" && request.method === "GET") {
      response = await handleEksport(request, env);
    }
    else if (path === "/users/me/usun" && request.method === "POST") {
      response = await handleUsunKonto(request, env);
    }
    // POST /newsletter/unsubscribe — publiczny z linku w mailu
    else if (path === "/newsletter/unsubscribe" && request.method === "POST") {
      response = await handlePublicUnsubscribe(request, env);
    }
    // GET /internal/sprawy — wykaz spraw z filtrowaniem, dla administracji
    else if (path === "/internal/sprawy" && request.method === "GET") {
      response = await handleSprawy(request, env);
    }
    // GET /internal/plik/<klucz> — dokument klienta dla proxy engine (X-Worker-Secret)
    else if (path.startsWith("/internal/plik/") && request.method === "GET") {
      response = await handlePlikWewnetrzny(request, path.slice("/internal/plik/".length), env);
    }
    // POST /internal/ponow — ponowne uruchomienie analizy
    else if (path === "/internal/ponow" && request.method === "POST") {
      response = await handlePonow(request, env, ctx);
    }
    // POST /internal/czat — rozmowa z asystentem platformy, model Haiku
    else if (path === "/internal/czat" && request.method === "POST") {
      response = await handleCzat(request, env);
    }
    // POST /internal/lex-omowienie — omowienie trafien (Sonnet)
    else if (path === "/internal/lex-omowienie" && request.method === "POST") {
      response = await handleOmowienieLex(request, env);
    }
    else if (path === "/internal/statystyki" && request.method === "GET") {
      response = await handleStatystyki(request, env);
    }
    // POST /internal/checkout/verify-case — sprawdzenie tokenu i emaila sprawy przed kasą.
    else if (path === "/internal/checkout/verify-case" && request.method === "POST") {
      response = await handleWeryfikacjaSprawyDoKasy(request, env);
    }
    else if (path === "/internal/dziennik" && request.method === "GET") {
      response = await handleDziennik(request, env);
    }
    // Retencja danych: GET = próba (co zostałoby usunięte), POST ?tryb=wykonaj = usunięcie
    else if (path === "/internal/retencja" && (request.method === "GET" || request.method === "POST")) {
      if (!(await sekretZgodny(request, env.WORKER_SECRET))) {
        response = new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
      } else {
        const tryb: TrybRetencji = request.method === "POST" && url.searchParams.get("tryb") === "wykonaj" ? "wykonaj" : "proba";
        response = new Response(JSON.stringify(await uruchomRetencje(env, { tryb })), { status: 200, headers: { "Content-Type": "application/json" } });
      }
    }
    // Rozbudowa analizy i dodatek dokupiony z linku w mailu z wynikiem
    else if (path.startsWith("/dokupienie/") && request.method === "GET") {
      response = await handleOfertaDokupienia(path.slice("/dokupienie/".length), request, env);
    }
    else if (path === "/dokupienie" && request.method === "POST") {
      response = await handleDokupienie(request, env);
    }
    // Konsultacja ekspercka: stan i umówienie terminu (klient), wykaz i decyzje (operator)
    else if (path.startsWith("/konsultacje/") && path.endsWith("/termin") && request.method === "POST") {
      response = await handleTerminKonsultacji(path.slice("/konsultacje/".length, -"/termin".length), request, env);
    }
    else if (path.startsWith("/konsultacje/") && request.method === "GET") {
      response = await handleStanKonsultacji(path.slice("/konsultacje/".length), request, env);
    }
    else if (path === "/internal/konsultacje" && request.method === "GET") {
      response = await handleWykazKonsultacji(request, env);
    }
    else if (path.startsWith("/internal/konsultacje/") && request.method === "POST") {
      response = await handleDecyzjaKonsultacji(path.slice("/internal/konsultacje/".length), request, env);
    }
    // Produkty spoza kreatora: oferta, zamówienie, stan; wykaz i obsługa dla operatora
    else if (path === "/oferta/produkty" && request.method === "GET") {
      response = await handleOfertaProduktow(env);
    }
    else if (path === "/produkty/zamow" && request.method === "POST") {
      response = await handleZamowProdukt(request, env);
    }
    else if (path.startsWith("/produkty/zamowienie/") && request.method === "GET") {
      response = await handleStanZamowienia(path.slice("/produkty/zamowienie/".length), request, env);
    }
    else if (path.startsWith("/internal/produkty/zamowienie/") && request.method === "GET") {
      response = await handleDaneSesjiPlatnosci(path.slice("/internal/produkty/zamowienie/".length), request, env);
    }
    else if (path === "/internal/produkty" && request.method === "GET") {
      response = await handleWykazProduktow(request, env);
    }
    else if (path.startsWith("/internal/produkty/") && path.endsWith("/obsluga") && request.method === "POST") {
      response = await handleObslugaProduktu(path.slice("/internal/produkty/".length, -"/obsluga".length), request, env);
    }
    // Abonament: stan, analizy w ramach limitu (sesja albo klucz API), klucze, rezygnacja
    else if (path === "/abonament" && request.method === "GET") {
      response = await handleStanAbonamentu(request, env);
    }
    else if ((path === "/abonament/analiza" || path === "/v1/analizy") && request.method === "POST") {
      response = await handleNowaAnaliza(request, env, ctx);
    }
    else if ((path === "/abonament/analizy" || path === "/v1/analizy") && request.method === "GET") {
      response = await handleListaAnaliz(request, env);
    }
    else if ((path.startsWith("/abonament/analizy/") || path.startsWith("/v1/analizy/")) && request.method === "GET") {
      response = await handleWynikAnalizy(path.slice(path.lastIndexOf("/") + 1), request, env);
    }
    else if (path === "/v1/limity" && request.method === "GET") {
      response = await handleLimityApi(request, env);
    }
    else if (path === "/abonament/klucz" && request.method === "POST") {
      response = await handleNowyKlucz(request, env);
    }
    else if (path === "/abonament/klucz/uniewaznij" && request.method === "POST") {
      response = await handleUniewaznijKlucz(request, env);
    }
    else if (path === "/abonament/rezygnacja" && request.method === "POST") {
      response = await handleRezygnacja(request, env);
    }
    else if (path === "/internal/abonament/stripe" && request.method === "GET") {
      response = await handleSubskrypcjaStripe(request, env);
    }
    // LexArena: dostęp po zakupie, sesje symulacji, raport; lista oczekujących i dane PDF dla witryny
    else if (path.startsWith("/lexarena/dostep/") && request.method === "GET") {
      response = await handleDostepLexArena(path.slice("/lexarena/dostep/".length), request, env);
    }
    else if (path === "/lexarena/sesje" && request.method === "POST") {
      response = await handleNowaSesja(request, env);
    }
    else if (path.startsWith("/lexarena/sesje/") && path.endsWith("/tura") && request.method === "POST") {
      response = await handleTura(path.slice("/lexarena/sesje/".length, -"/tura".length), request, env);
    }
    else if (path.startsWith("/lexarena/sesje/") && path.endsWith("/raport") && request.method === "POST") {
      response = await handleRaport(path.slice("/lexarena/sesje/".length, -"/raport".length), request, env);
    }
    else if (path.startsWith("/lexarena/sesje/") && request.method === "GET") {
      response = await handleStanSesjiLexArena(path.slice("/lexarena/sesje/".length), request, env);
    }
    else if (path === "/lexarena/lista/potwierdz" && request.method === "POST") {
      response = await handlePotwierdzenieListy(request, env);
    }
    else if (path === "/internal/lexarena/lista" && request.method === "POST") {
      response = await handleListaOczekujacych(request, env);
    }
    else if (path.startsWith("/internal/lexarena/raport/") && request.method === "GET") {
      response = await handleRaportDlaWitryny(path.slice("/internal/lexarena/raport/".length), request, env);
    }
    // POST /abandonment/register — niedokończone zgłoszenia, follow-up po 24h
    else if (path === "/abandonment/register" && request.method === "POST") {
      response = await handleAbandonmentRegister(request, env);
    }
    else if (path === "/abandonment/wypisz" && (request.method === "GET" || request.method === "POST")) {
      response = await handleAbandonmentWypisz(request, env);
    }
    // GET/HEAD / — root healthcheck (zapobiega 404 w GSC; X-Robots-Tag i tak ucina indeksację)
    else if (path === "/" && (request.method === "GET" || request.method === "HEAD")) {
      response = new Response(
        JSON.stringify({
          ok: true,
          service: "lexai-worker",
          info: "Backend API. Strona produktu: https://e-kancelaria.app",
          ts: Date.now(),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    // GET /health — odczyt z bazy podstawowej (replika D1 była wolniejsza w pomiarze z 09.10.2026)
    else if (path === "/health") {
      let dbOk = false;
      try {
        await env.DB.prepare("SELECT 1").first();
        dbOk = true;
      } catch { /* db unreachable */ }
      const healthy = dbOk;
      response = new Response(
        JSON.stringify({ status: healthy ? "ok" : "degraded", service: "LexAI Worker", db: dbOk, ts: Date.now() }),
        { status: healthy ? 200 : 503, headers: { "Content-Type": "application/json" } }
      );
    }
    else {
      response = new Response(JSON.stringify({ error: "Nie znaleziono" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Przepisz odpowiedź z CORS headers
    const headers = new Headers(response.headers);
    Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
    // CSP zamknięta dla JSON; strony HTML Workera potrzebują stylu w atrybucie i formularza do Workera.
    const html = (headers.get("Content-Type") || "").startsWith("text/html");
    headers.set("Content-Security-Policy", html
      ? "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
      : "default-src 'none'; frame-ancestors 'none'");
    // Dane konta i spraw bez pamięci podręcznej; trasy składowane ustawiają Cache-Control same.
    if (!headers.has("Cache-Control")) headers.set("Cache-Control", "private, no-store");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Frame-Options", "DENY");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(response.body, { status: response.status, headers });
  },

  // Zegary (lib/harmonogram.ts): co 15 min monitor i przypomnienia, dobowy retencja, tygodniowy baza RAG i sprzatanie.
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    // Retencja danych (RODO): zegar dobowy 02:30 UTC, osobno od monitor i aktualizacji bazy prawa.
    if (controller.cron === CRON_RETENCJI) {
      try {
        const raport = await uruchomRetencje(env, { tryb: trybZegara(env) });
        console.log("Retencja:", JSON.stringify(raport));
        await zapiszBiegRetencji(env, raport);
      } catch (err) {
        console.error("Retencja failed:", err);
        await bladDziennika(env, "cron_retencja", err, { kod: "dzienny_bieg" });
        await alertOperatora(env, "Retencja danych: dzienny bieg nie powiódł się", {
          blad: err instanceof Error ? err.message : String(err),
        });
      }
      return;
    }

    // Monitor spraw w 'analyzing': prog 35 min musi przekraczac limit engine CLI (1800 s) z oddzwonieniem.
    if (controller.cron !== CRON_TYGODNIOWY) {
      try { await przypomnijKonsultacje(env); } catch (err) { await bladDziennika(env, "cron_konsultacje", err); }
      try { await przypomnijObsluge(env); } catch (err) { await bladDziennika(env, "cron_obsluga_zamowien", err); }
      // Sprawa opłacona, której analiza nie ruszyła (przerwany waitUntil po webhooku).
      const nieruszone = await env.DB.prepare(
        "SELECT id FROM cases WHERE status = 'paid' AND updated_at < ? LIMIT 5"
      ).bind(Date.now() - 15 * 60 * 1000).all();
      for (const wiersz of (nieruszone.results ?? []) as Array<{ id: string }>) {
        await zapiszZdarzenie(env, "zlecenie.ponowione", { sprawa: wiersz.id, kod: "monitor_oplacona" }, "warn");
        ctx.waitUntil(analyzeCase(wiersz.id, env));
      }

      const zawieszone = await env.DB.prepare(
        "SELECT id FROM cases WHERE status = 'analyzing' AND updated_at < ? ORDER BY updated_at LIMIT 5"
      ).bind(Date.now() - 35 * 60 * 1000).all();
      for (const wiersz of (zawieszone.results ?? []) as Array<{ id: string }>) {
        // Zlecenie, ktore proxy jeszcze trzyma (kolejka engine albo bieg), nie jest nieudanym
        // biegiem. Potwierdzenie przesuwa updated_at, wiec prog 35 minut liczy sie od ostatniej
        // wiadomosci o trwaniu, a sprawy z konca listy nie glodza.
        const stan = await stanZleceniaWProxy(wiersz.id, env);
        if (stan?.w_toku && (stan.od_s ?? 0) <= PROG_UFNOSCI_PROXY_S) {
          console.log(`Monitor: sprawa ${wiersz.id} trwa w proxy od ${stan.od_s ?? "?"} s — czekam na oddzwonienie`);
          await env.DB.prepare(
            "UPDATE cases SET updated_at = ? WHERE id = ? AND status = 'analyzing'"
          ).bind(Date.now(), wiersz.id).run();
          continue;
        }
        if (trybEngine(env) === "wylacznie") {
          // Bez API: brak oddzwonienia liczy sie jako nieudany bieg; do trzech
          // biegow ponawiamy engine, potem sprawa konczy sie bledem.
          try { await zapiszPorownanie(wiersz.id, { ok: false, kod: "brak_oddzwonienia" }, env); } catch { /* diagnostyka */ }
          const ponowic = await nieudaneBiegiCli(wiersz.id, env) < 3;
          await zapiszZdarzenie(env, ponowic ? "zlecenie.ponowione" : "wynik.niepowodzenie_monitor",
            { sprawa: wiersz.id, kod: "monitor_analyzing" }, ponowic ? "warn" : "error");
          ctx.waitUntil(analyzeCase(wiersz.id, env, !ponowic));
          continue;
        }
        await zapiszZdarzenie(env, "zlecenie.ponowione", { sprawa: wiersz.id, kod: "monitor_analyzing_api" }, "warn");
        ctx.waitUntil(analyzeCase(wiersz.id, env, true));
      }

      // Wiadomość do klienta o nieudanej analizie, której wysyłka się nie udała albo została przerwana.
      try { await ponowPowiadomieniaONiepowodzeniu(env); } catch (err) { await bladDziennika(env, "cron_powiadomienia_niepowodzenia", err); }
      // Wiadomość „wynik gotowy”, której wysyłka się nie udała (API-06).
      try { await ponowPowiadomieniaOWyniku(env); } catch (err) { await bladDziennika(env, "cron_powiadomienia_wyniku", err); }
      // Potwierdzenie zamówienia, którego wysyłka się nie udała (ustalenie audytu z 19.10.2026: potwierdzenie zamówienia bez ponowienia przy błędzie wysyłki).
      try { await ponowPotwierdzeniaZamowien(env); } catch (err) { await bladDziennika(env, "cron_potwierdzenia_zamowien", err); }
      // Opłacona konsultacja bez rekordu albo bez wysłanych powiadomień (API-05).
      try { await odtworzKonsultacje(env); } catch (err) { await bladDziennika(env, "cron_konsultacje_odtworzenie", err); }
      // Opłacone zamówienie produktu bez dokończonej realizacji (PŁ-02).
      try { await wznowRealizacjeProduktow(env, ctx); } catch (err) { await bladDziennika(env, "cron_realizacja_produktow", err); }

      // Liczniki zadan sprzed dwoch godzin nie sluza juz niczemu — okno trwa minute.
      // Czyszczone przy kazdym przebiegu, bo jeden klient moze zalozyc ich tysiace w tydzien.
      try {
        const progOkna = Math.floor(Date.now() / 60_000) - 120;
        const usuniete = await env.DB.prepare(
          "DELETE FROM limity_zadan WHERE okno < ?"
        ).bind(progOkna).run();
        console.log("Czyszczenie limitow: usunieto", usuniete.meta?.changes ?? 0);
      } catch (err) {
        await bladDziennika(env, "cron_limity_zadan", err);
      }

      // Przypomnienia o porzuconym zgłoszeniu: raz na dobę, pierwszy przebieg po 09:00 UTC.
      const czas = new Date(controller.scheduledTime);
      if (czas.getUTCHours() === 9 && czas.getUTCMinutes() < 15) {
        try {
          const recovery = await runAbandonmentFollowup(env);
          await zapiszZdarzenie(env, "cron.porzucone_przypomnienia", { kod: "ok", ...recovery });
        } catch (err) {
          await bladDziennika(env, "cron_porzucone", err);
        }
      }
      return;
    }

    const result = await runScheduledUpdate(env);
    await zapiszZdarzenie(env, "cron.aktualizacja_prawa", { kod: result.ok ? "ok" : "blad" }, result.ok ? "info" : "error");

    // Retencja magic_links (RODO): odsylacze zawieraja adres e-mail. Usuwamy te
    // starsze niz 30 dni — po tym czasie sa juz nieaktualne (TTL najdluzej 24 h).
    try {
      const prog = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const usuniete = await env.DB.prepare(
        "DELETE FROM magic_links WHERE created_at < ?"
      ).bind(prog).run();
      await zapiszZdarzenie(env, "cron.retencja", { kod: "magic_links", usuniete: usuniete.meta?.changes ?? 0 });
    } catch (err) {
      await bladDziennika(env, "cron_retencja", err, { kod: "magic_links" });
    }

    // Dziennik poczty zawiera adresy — po 90 dniach nie sluzy juz diagnostyce.
    try {
      const prog = Date.now() - 90 * 24 * 60 * 60 * 1000;
      const usuniete = await env.DB.prepare(
        "DELETE FROM poczta_dziennik WHERE created_at < ?"
      ).bind(prog).run();
      await zapiszZdarzenie(env, "cron.retencja", { kod: "poczta_dziennik", usuniete: usuniete.meta?.changes ?? 0 });
    } catch (err) {
      await bladDziennika(env, "cron_retencja", err, { kod: "poczta_dziennik" });
    }

    // Dziennik zdarzeń: info 30 dni, ostrzeżenia i błędy 180 dni.
    try {
      const usuniete = await usunStareZdarzenia(env);
      await zapiszZdarzenie(env, "cron.retencja", { kod: "dziennik_zdarzen", usuniete: usuniete.info + usuniete.bledy });
    } catch (err) {
      await bladDziennika(env, "cron_retencja", err, { kod: "dziennik_zdarzen" });
    }

    // Transkrypty i raporty LexArena: usuniecie po wygasnieciu dostepu pakietu (FAQ strony).
    try {
      await zapiszZdarzenie(env, "cron.retencja", { kod: "lexarena", usuniete: await usunWygasleSesjeLexArena(env) });
    } catch (err) {
      await bladDziennika(env, "cron_retencja", err, { kod: "lexarena" });
    }
  },
};

// Opakowanie: wyjątek poza obsługą trasy i odpowiedź 5xx trafiają do dziennika zdarzeń; wyjątek daje JSON z CORS.
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const metoda = request.method;
    const sciezka = wzorzecSciezki(new URL(request.url).pathname);
    try {
      const odpowiedz = await obsluga.fetch(request, env, ctx);
      if (odpowiedz.status >= 500) {
        ctx.waitUntil(zapiszZdarzenie(env, "blad.http", { kod: String(odpowiedz.status), sciezka, metoda }, "error"));
      }
      return odpowiedz;
    } catch (przyczyna) {
      ctx.waitUntil(bladDziennika(env, "wyjatek", przyczyna, { sciezka, metoda }));
      return new Response(JSON.stringify({ error: "Błąd serwera" }), {
        status: 500,
        headers: { ...getCorsHeaders(request.headers.get("Origin")), "Content-Type": "application/json" },
      });
    }
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    try {
      await obsluga.scheduled(controller, env, ctx);
    } catch (przyczyna) {
      await bladDziennika(env, "cron", przyczyna, { cron: controller.cron });
      throw przyczyna;
    }
  },
};
