# e-kancelaria.app

Platforma analizy prawnej online — silnik Danaco Core LexAI. Analiza spraw i generowanie pism procesowych w 15 minut. Od 99 zł.

**Production:** https://e-kancelaria.app
**Operator:** Danaco Holding Group
**Stack:** Next.js 16 (App Router, Turbopack) · React · TypeScript · Tailwind · Cloudflare Worker · D1 · R2 · Vectorize · Stripe · Resend · Vercel

---

## Struktura projektu

```
e-kancelaria/
├── src/
│   ├── app/              # Next.js App Router — strony, API, layouty
│   │   ├── [topic]/      # Dynamiczne strony topic × miasto (SEO)
│   │   ├── api/          # API routes (kontakt, waitlist, stripe, analyze…)
│   │   ├── panel/        # Interfejs konta: analizy i zamówienia, pliki, zlecenie analizy, baza LEX, plan i kredyty
│   │   ├── porady/       # 14 poradników prawnych
│   │   ├── precedensy/   # Biblioteka Precedensów (hub + [slug])
│   │   ├── miasta/       # Huby miast
│   │   ├── lexarena/     # LexArena — Symulator Rozprawy AI (coming soon Q3 2026)
│   │   ├── pro-bono/     # Pro Bono Layer (coming soon Q2 2026)
│   │   ├── dla-firm/     # B2B — firmy i działy prawne
│   │   ├── dla-kancelarii/
│   │   ├── dla-mediow/   # Strefa prasowa
│   │   └── …             # Legal Atlas, cennik, o-nas, promocje, wkrotce, itp.
│   ├── components/
│   │   ├── case/         # Result page cards (strength, deadlines, checklist)
│   │   ├── konto/        # Interfejs konta klienta: plan, przestrzeń, kredyty AI, zapis treści LEX
│   │   ├── city/         # Karta sądu lokalnego, nawigacja miast
│   │   ├── form/         # Wizard kontaktowy + formularze B2B / media / waitlist
│   │   ├── icons/        # Custom SVG (Paragraph §, Stamp, Justice, Gavel, Scroll)
│   │   ├── landing/      # Sekcje homepage (Hero, Pricing, FAQ, Security, …)
│   │   ├── layout/       # Navbar, Footer, LegalHubModal, SubpageHero
│   │   ├── result/       # Komponenty ekranu wyniku analizy
│   │   └── ui/           # ChatWidget, CookieConsent, LaunchBanner, Error, CTA
│   ├── context/          # React context providers
│   ├── data/             # Static data: cities, topics, plans, FAQ, precedensy, legal
│   │   └── legal/        # Panele prawne (md → content.ts przez scripts/gen_legal_content.py)
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utilities: pricing, schema.org, seo helpers
│   ├── middleware.ts     # www → non-www + security headers
│   ├── types/
│   └── utils/
├── public/               # Statyki (hero-bg.jpg, subpage-bg.jpg, robots.txt)
├── scripts/
│   └── gen_legal_content.py   # Generator content.ts z src/data/legal/md/*.md
├── .env.example          # Template zmiennych środowiskowych
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## Uruchomienie lokalne

```bash
npm install
npm run dev
# otwórz http://localhost:3000
```

Zmienne środowiskowe — skopiuj `.env.example` jako `.env.local` i uzupełnij:

```bash
# Stripe (klucze testowe na dev)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Worker backend (Cloudflare)
WORKER_SECRET=<shared-secret>
WORKER_URL=https://api.e-kancelaria.app
NEXT_PUBLIC_WORKER_URL=https://api.e-kancelaria.app

# Resend — formularze /dla-mediow i /lexarena
RESEND_API_KEY=re_...
MEDIA_INBOX=support@e-kancelaria.app
LEXARENA_INBOX=support@e-kancelaria.app

# Analytics
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_GSC_VERIFICATION=<token>
NEXT_PUBLIC_CF_ANALYTICS_TOKEN=<optional>
```

## Skrypty

| Komenda | Działanie |
|---|---|
| `npm run dev` | Dev server z Turbopackiem (port 3000) |
| `npm run build` | Production build |
| `npm run start` | Production server lokalnie |
| `npm run lint` | ESLint |
| `npm test` | Vitest (unit tests — pricing, schema) |
| `python scripts/gen_legal_content.py` | Regeneracja `src/data/legal/content.ts` z markdown |

---

## Architektura

**Frontend** (ten katalog) — Next.js 16 App Router na Vercel:
- Server-rendered pages + API routes (node runtime)
- Formularze → Resend przez `/api/kontakt-*` i `/api/lexarena-waitlist`
- Checkout Stripe przez `/api/stripe/checkout` (proxuje do Worker dla loyalty discount)
- Polling wyniku analizy przez `/api/result/[id]`

**Backend** — Cloudflare Worker `lexai-worker` (`../lexai-worker/`):
- D1: schema users / cases / magic_links
- R2: storage plików sprawy
- Vectorize: embeddings bge-m3 (do wyszukiwania semantycznego w bazie ustaw)
- Claude Sonnet/Opus API: silnik analizy (Danaco Core LexAI)
- Resend: emaile transakcyjne (magic links, loyalty, welcome)
- Cron: cotygodniowy update bazy orzecznictwa

**Host:**
- Vercel project: `danaco-core/e-kancelaria`
- Deploy przez CLI: `vercel --prod`
- Alias produkcyjny: `e-kancelaria.app`, `www.e-kancelaria.app` → 301 → non-www

---

## Kluczowe strony

### Produkcyjne
- `/` — Landing
- `/zgloszenie` — Wizard zgłoszenia sprawy
- `/cennik` — 6 pakietów (Demo 0 zł → Pakiet Sprawy 449 zł + Konsultacja 1000 zł)
- `/panel` — Konto użytkownika (magic-link auth)
- `/porady/*` — 14 poradników prawnych (Article + FAQ schema)
- `/precedensy` + `/precedensy/[slug]` — Biblioteka Precedensów
- `/miasta/[slug]` + `/[topic]/[city]` — SEO matrix lokalny
- `/legal-atlas` — Publiczny dashboard ryzyk prawnych
- `/dla-firm`, `/dla-kancelarii`, `/dla-mediow` — B2B + media
- `/promocje` — Program lojalnościowy 1-for-5-for-10
- `/mapa-strony` — Pełna mapa strony

### Coming soon
- `/lexarena` — Symulator Rozprawy AI (Q3 2026, beta Q2)
- `/pro-bono` — Pro Bono Layer (Q2 2026)
- `/wkrotce` — Roadmap

---

## Konwencje

- **Cudzysłowy w stringach JS**: użyj polskich `„…"` TYLKO gdy oba znaki są Unicode (U+201E / U+201D). Nie mieszaj ASCII `"` z `„` — parser JS zinterpretuje ASCII jako koniec stringu.
- **Brand tokens**: `design-tokens/` (poziom wyżej) → `src/app/globals.css`. Używaj `var(--color-*)`, `var(--radius-*)`, `var(--shadow-*)`.
- **Hero**: wyrównany do lewej, `max-w-3xl` lub `max-w-4xl`. Nie używać `text-center` na wrapperze hero.
- **SEO**: każda strona produkcyjna ma metadata (title, description, canonical, OG, Twitter) + odpowiednie JSON-LD (Article, FAQPage, LegalService, BreadcrumbList).
- **Komponenty**: client-side oznaczone `"use client"` tylko gdy niezbędne. Preferuj server components.

---

## Licencja

Własnościowa — Danaco Holding Group. Kod źródłowy nie jest publicznie dostępny.
Kontakt: support@e-kancelaria.app
