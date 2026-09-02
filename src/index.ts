import { handleCreateCase, handleGetCase, handleUploadFile } from "./routes/cases";
import { handleWebhook } from "./routes/webhook";
import { analyzeCase, przyjmijWynikCli } from "./routes/analyze";
import { handleIngest } from "./routes/ingest";
import { runScheduledUpdate } from "./routes/cron-update";
import { handleRequestLink, handleVerify, handleLogout } from "./routes/auth";
import { handleMe, handleLoyalty, handleUserCases, handleUnsubscribeNewsletter, handlePublicUnsubscribe } from "./routes/users";
import { handleLoyaltyDiscount } from "./routes/internal";
import { handleAbandonmentRegister, runAbandonmentFollowup } from "./routes/abandonment";

export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  VECTORIZE: VectorizeIndex;
  AI: Ai;                      // Cloudflare Workers AI (tylko do embeddingów bge-m3)
  ctx: ExecutionContext;
  FRONTEND_URL: string;
  WORKER_SECRET: string;
  SILNIK_TRYB?: string;    // wylaczony | cien | pierwszy
  SILNIK_URL?: string;     // adres mostu, np. https://e-kancelaria.app
  SILNIK_SEKRET?: string;  // sekret mostu — wylacznie przez wrangler secret put       // shared secret: Next.js → Worker (wrangler secret put WORKER_SECRET)
  ANTHROPIC_API_KEY: string;   // Claude API key (wrangler secret put ANTHROPIC_API_KEY)
  TAVILY_API_KEY?: string;     // Opcjonalne — live web search dla premium pakietów
  RESEND_API_KEY: string;      // Resend — wysyłka magic linków i newslettera
  JWT_SECRET: string;          // HS256 secret do session JWT (32+ bajtów hex)
}

const ALLOWED_ORIGINS = [
  "https://e-kancelaria.app",
  "https://www.e-kancelaria.app",
];

/**
 * Prosty rate limiter per IP — in-memory (resetuje się przy redeploy).
 * Dla trwałego rozwiązania użyj Cloudflare Rate Limiting Rules w dashboardzie.
 */
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMITS: Record<string, number> = {
  "/cases": 10,
  "/files": 20,
  "/analyze/": 5,
  "/webhook": 50,
  "/auth/request-link": 5,
};

function checkRateLimit(ip: string, path: string): boolean {
  const limit = Object.entries(RATE_LIMITS).find(([p]) => path.startsWith(p))?.[1] ?? 30;
  const key = `${ip}:${path}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > limit;
}

function getClientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Worker-Secret",
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
    // API subdomain nigdy nie powinna być indeksowana — to backend, nie content
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    env.ctx = ctx;

    const origin = request.headers.get("Origin");
    const cors = getCorsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // ─── ROBOTS / SITEMAP — oszczędzaj crawl budget Google'a ──────────
    // GSC pokazuje 40 requestów Googlebot/mc do api subdomain. To backend,
    // nie content — Google nigdy tu nic nie zaindeksuje. Lepiej powiedzieć
    // crawlerom wprost: nie wchodź. Zwracamy zwykły 200 + tekst, żeby
    // crawler dostał właściwą odpowiedź i nie próbował ponownie.
    if (path === "/robots.txt" && (request.method === "GET" || request.method === "HEAD")) {
      const body = [
        "# api.e-kancelaria.app — subdomena backendowa.",
        "# Wszystkie endpointy zwracają JSON dla SPA, nigdy contentu.",
        "# Strona produktu: https://e-kancelaria.app",
        "",
        "User-agent: *",
        "Disallow: /",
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

    // Rate limiting
    const clientIp = getClientIp(request);
    if (checkRateLimit(clientIp, path)) {
      return new Response(JSON.stringify({ error: "Zbyt wiele zapytań. Spróbuj za chwilę." }), {
        status: 429,
        headers: { ...cors, "Content-Type": "application/json", "Retry-After": "60" },
      });
    }

    let response: Response;

    // POST /cases — utwórz sprawę przed płatnością
    if (path === "/cases" && request.method === "POST") {
      response = await handleCreateCase(request, env);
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
      response = await handleWebhook(request, env);
    }
    // POST /analyze/:caseId — ręczny trigger (wymaga WORKER_SECRET)
    else if (path.startsWith("/analyze/") && request.method === "POST") {
      const secret = env.WORKER_SECRET;
      const provided = request.headers.get("X-Worker-Secret");
      if (!secret || !provided || provided !== secret) {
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
    // POST /wynik-cli/:caseId — wynik odeslany przez most po pracy silnika CLI
    else if (path.startsWith("/wynik-cli/") && request.method === "POST") {
      const secret = env.WORKER_SECRET;
      const provided = request.headers.get("X-Worker-Secret");
      if (!secret || !provided || provided !== secret) {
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
    else if (path === "/auth/logout" && request.method === "POST") {
      response = await handleLogout(request, env);
    }
    // ─── USER ROUTES (wymagają JWT) ──────────────────────
    else if (path === "/users/me" && request.method === "GET") {
      response = await handleMe(request, env);
    }
    else if (path === "/users/me/loyalty" && request.method === "GET") {
      response = await handleLoyalty(request, env);
    }
    else if (path === "/users/me/cases" && request.method === "GET") {
      response = await handleUserCases(request, env);
    }
    else if (path === "/users/me/unsubscribe-newsletter" && request.method === "POST") {
      response = await handleUnsubscribeNewsletter(request, env);
    }
    // POST /newsletter/unsubscribe — publiczny z linku w mailu
    else if (path === "/newsletter/unsubscribe" && request.method === "POST") {
      response = await handlePublicUnsubscribe(request, env);
    }
    // POST /internal/loyalty-discount — wymaga X-Worker-Secret
    else if (path === "/internal/loyalty-discount" && request.method === "POST") {
      response = await handleLoyaltyDiscount(request, env);
    }
    // POST /abandonment/register — niedokończone zgłoszenia, follow-up po 24h
    else if (path === "/abandonment/register" && request.method === "POST") {
      response = await handleAbandonmentRegister(request, env);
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
    // GET /health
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
      response = new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Przepisz odpowiedź z CORS headers
    const headers = new Headers(response.headers);
    Object.entries(cors).forEach(([k, v]) => headers.set(k, v));

    return new Response(response.body, { status: response.status, headers });
  },

  /**
   * Cron trigger — cotygodniowy update bazy prawnej (ustawy + orzecznictwo).
   * Configured in wrangler.toml:
   *   [triggers]
   *   crons = ["0 3 * * 1"]  # Każdy poniedziałek 03:00 UTC
   */
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    env.ctx = ctx;

    // Straznik: sprawy, ktore utknely w 'analyzing' — oddzwonienie nie doszlo.
    // Po 20 minutach sprawa idzie sciezka API, zeby klient nie zostal bez wyniku.
    if (controller.cron !== "0 3 * * 1") {
      const zawieszone = await env.DB.prepare(
        "SELECT id FROM cases WHERE status = 'analyzing' AND updated_at < ? LIMIT 5"
      ).bind(Date.now() - 20 * 60 * 1000).all();
      for (const wiersz of (zawieszone.results ?? []) as Array<{ id: string }>) {
        console.log(`Straznik: sprawa ${wiersz.id} wisi w analyzing — uruchamiam sciezke API`);
        ctx.waitUntil(analyzeCase(wiersz.id, env, true));
      }
      return;
    }

    const result = await runScheduledUpdate(env);
    console.log("Scheduled update:", JSON.stringify(result));

    // Abandonment recovery follow-up — odpalane przy tym samym cron triggerze
    // (raz w tygodniu). Worker nie ma osobnych daily cronów na Free planie,
    // więc piggybackujemy. ~200 recordów per uruchomienie wystarcza dla MVP.
    try {
      const recovery = await runAbandonmentFollowup(env);
      console.log("Abandonment follow-up:", JSON.stringify(recovery));
    } catch (err) {
      console.error("Abandonment follow-up failed:", err);
    }

    // Retencja magic_links (RODO): odsylacze zawieraja adres e-mail. Usuwamy te
    // starsze niz 30 dni — po tym czasie sa juz nieaktualne (TTL najdluzej 24 h).
    try {
      const prog = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const usuniete = await env.DB.prepare(
        "DELETE FROM magic_links WHERE created_at < ?"
      ).bind(prog).run();
      console.log("Retencja magic_links: usunieto", usuniete.meta?.changes ?? 0);
    } catch (err) {
      console.error("Retencja magic_links failed:", err);
    }
  },
};
