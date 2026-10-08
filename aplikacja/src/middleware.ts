import { NextRequest, NextResponse } from "next/server";

/**
 * Prosty in-memory rate limiter dla API routes.
 * W produkcji rozważ Redis/Upstash — ten wystarczy na single-instance Vercel.
 */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minuta
const RATE_LIMITS: Record<string, number> = {
  "/api/stripe/checkout": 10,  // 10 req/min
  "/api/stripe/produkt": 10,
  "/api/stripe/rezygnacja": 5,
  "/api/lexarena/raport": 20,
  "/api/konto/zapisz-lex": 20,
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

const ALLOWED_ORIGINS = [
  "https://e-kancelaria.app",
  "https://www.e-kancelaria.app",
];

// W dev pozwalamy na localhost
if (process.env.NODE_ENV === "development") {
  ALLOWED_ORIGINS.push("http://localhost:3000");
}

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // CSRF — weryfikacja Origin dla mutujących requestów (POST, PUT, DELETE, PATCH)
  // Wyjątek: /api/stripe/webhook — Stripe nie wysyła Origin, weryfikacja jest po podpisie HMAC
  if (
    path.startsWith("/api/") &&
    !path.startsWith("/api/stripe/webhook") &&
    ["POST", "PUT", "DELETE", "PATCH"].includes(request.method)
  ) {
    const origin = request.headers.get("origin");
    if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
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
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
