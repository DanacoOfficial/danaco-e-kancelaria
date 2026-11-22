// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { NextRequest, NextResponse } from "next/server";
import { decyzjaHosta, HOST_STREFY_KLIENTA, pochodzenieWitryny } from "@/lib/strefa-klienta";

// Limit zapytań /api w pamięci procesu (jedna instancja witryny).
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minuta
const RATE_LIMITS: Record<string, number> = {
  "/api/stripe/checkout": 10,  // 10 req/min
  "/api/stripe/produkt": 10,
  "/api/stripe/rezygnacja": 5,
  "/api/lexarena/raport": 20,
  "/api/konto/zapisz-lex": 20,
  "/api/przepisy/linia": 60, // wyszukiwanie: linia i powołania do 12 orzeczeń
  "/api/stripe/webhook": 50,   // 50 req/min (Stripe retries)
};
const DEFAULT_RATE_LIMIT = 30; // 30 req/min dla pozostałych /api/*

// Czyszczenie wygasłych wpisów co 5 minut
let lastCleanup = Date.now();
function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < 300_000) return;
  lastCleanup = now;
  for (const [key, val] of rateLimitMap) {
    if (val.resetAt < now) rateLimitMap.delete(key);
  }
}

// X-Real-IP ustawia Caddy z {client_ip} (za Cloudflare z CF-Connecting-IP od zaufanego proxy).
// Pierwszy element X-Forwarded-For podaje sam klient, więc służy tylko jako ostatni zapas (BEZ-12).
function getClientIp(request: NextRequest): string {
  const rzeczywisty = request.headers.get("x-real-ip")?.trim();
  if (rzeczywisty) return rzeczywisty;
  const czlony = (request.headers.get("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean);
  return czlony.length ? czlony[czlony.length - 1] : "unknown";
}

function isRateLimited(ip: string, path: string): { limited: boolean; remaining: number; resetAt: number } {
  cleanup();

  const limit = RATE_LIMITS[path] ?? DEFAULT_RATE_LIMIT;
  const key = `${ip}:${path}`;
  const now = Date.now();

  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { limited: false, remaining: limit - 1, resetAt: now + RATE_LIMIT_WINDOW_MS };
  }

  entry.count++;
  if (entry.count > limit) {
    return { limited: true, remaining: 0, resetAt: entry.resetAt };
  }

  return { limited: false, remaining: limit - entry.count, resetAt: entry.resetAt };
}

const NOINDEX = "noindex, nofollow, noarchive";

function naglowkiStrefy(odpowiedz: NextResponse, strefa: boolean): NextResponse {
  if (strefa) odpowiedz.headers.set("X-Robots-Tag", NOINDEX);
  return odpowiedz;
}

/** login.*: robots.txt bez Sitemap; ścieżka ze złym kodowaniem procentowym (np. /porady/%FF): 404 zamiast 500. */
export const ROBOTS_STREFY = "User-agent: *\nDisallow: /\n";

export function zleKodowanie(sciezka: string): boolean {
  try {
    decodeURIComponent(sciezka);
    return false;
  } catch {
    return true;
  }
}

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const host = request.headers.get("host");
  const strefa = (host ?? "").toLowerCase().replace(/:\d+$/, "") === HOST_STREFY_KLIENTA;

  if (zleKodowanie(path)) {
    return naglowkiStrefy(new NextResponse("Nie znaleziono strony.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } }), strefa);
  }
  if (strefa && path === "/robots.txt") {
    return new NextResponse(ROBOTS_STREFY, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  }

  const decyzja = decyzjaHosta(host, path, request.nextUrl.search, !!request.cookies.get("ek_session")?.value);
  if (decyzja.typ === "przekieruj") {
    // Pobranie RSC (prefetch i nawigacja klienta; Next zdejmuje nagłówek RSC przed middleware, więc rozpoznaje je
    // Sec-Fetch) nie idzie za przekierowaniem na drugi host: CSP connect-src blokowało je w konsoli każdej strony
    // panelu. Odpowiedź bez RSC każe routerowi przejść zwykłą nawigacją.
    const pobranieSkryptu = request.headers.get("sec-fetch-dest") === "empty" && request.headers.get("sec-fetch-mode") !== "navigate";
    if (pobranieSkryptu && new URL(decyzja.adres).host !== host) {
      return naglowkiStrefy(new NextResponse(null, { status: 204 }), strefa);
    }
    return naglowkiStrefy(NextResponse.redirect(decyzja.adres, decyzja.status), strefa);
  }

  // CSRF — weryfikacja Origin dla mutujących requestów (POST, PUT, DELETE, PATCH)
  // Wyjątek: /api/stripe/webhook — Stripe nie wysyła Origin, weryfikacja jest po podpisie HMAC
  if (
    path.startsWith("/api/") &&
    !path.startsWith("/api/stripe/webhook") &&
    ["POST", "PUT", "DELETE", "PATCH"].includes(request.method)
  ) {
    if (!pochodzenieWitryny(request.headers.get("origin"))) {
      return NextResponse.json(
        { error: "Niedozwolone żądanie" },
        { status: 403 }
      );
    }
  }

  // Rate limiting tylko dla API routes
  if (path.startsWith("/api/")) {
    const ip = getClientIp(request);
    const { limited, remaining, resetAt } = isRateLimited(ip, path);

    if (limited) {
      return NextResponse.json(
        { error: "Zbyt wiele zapytań. Spróbuj za chwilę." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil((resetAt - Date.now()) / 1000)),
            "X-RateLimit-Limit": String(RATE_LIMITS[path] ?? DEFAULT_RATE_LIMIT),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    const response = NextResponse.next();
    response.headers.set("X-RateLimit-Remaining", String(remaining));
    return naglowkiStrefy(response, strefa);
  }

  return naglowkiStrefy(NextResponse.next(), strefa);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
