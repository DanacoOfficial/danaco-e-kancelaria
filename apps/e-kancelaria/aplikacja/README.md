<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# e-kancelaria.app

Platforma analizy prawnej online: analiza spraw i generowanie pism procesowych. Aktualny cennik jest na stronie `/cennik`.

**Production:** https://e-kancelaria.app
**Operator:** Danaco Holding Group
**Stack:** Next.js 16 (App Router, Turbopack) · React · TypeScript · Tailwind · Cloudflare Worker · D1 · R2 · Vectorize · Stripe · Resend

---

## Struktura projektu

```
e-kancelaria/
├── src/
│   ├── app/              # Next.js App Router — strony, API, layouty
│   │   ├── [topic]/      # Dynamiczne strony topic × miasto (SEO)
│   │   ├── api/          # API routes (kontakt, waitlist, stripe, analyze…)
│   │   ├── panel/        # Interfejs konta: analizy i zamówienia, pliki, zlecenie analizy, baza LEX, plan i kredyty
│   │   ├── porady/       # Poradniki prawne
│   │   ├── precedensy/   # Biblioteka Precedensów (hub + [slug])
│   │   ├── miasta/       # Huby miast
│   │   ├── lexarena/     # LexArena — Symulator rozprawy
│   │   ├── pro-bono/     # Pro Bono Layer 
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
│   ├── middleware.ts     # www → non-www + nagłówki odpowiedzi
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
| `npm test` | Vitest (testy jednostkowe) |
| `npm run kontrola:tokeny` | Kontrola tokenów kolorów i typografii |
| `npm run kontrola:dostepnosc` | Kontrola dostępności (pola, przyciski, obrazy) |
| `python scripts/gen_legal_content.py` | Regeneracja `src/data/legal/content.ts` z markdown |

---

## Architektura

To jest jedna z części monorepo `danaco-e-kancelaria`:

| Katalog | Zawartość |
|---|---|
| `apps/e-kancelaria/aplikacja` | ta witryna (Next.js 16, App Router) |
| `apps/e-kancelaria/worker` | Cloudflare Worker: D1, R2, Vectorize, płatności, konta |
| `apps/e-kancelaria/statyczne` | zasoby serwowane przez Caddy |
| `services/e-kancelaria/*` | usługi Pythona: proxy, generator PDF, engine analiz, LexArena |
| `deploy/<program>` | przepisy wydań (`release.conf`, `steps/build`, `activate`, `check`) |
| `tools/e-kancelaria` | monitoring, retencja, skrypty SEO i Search Console |

**Witryna** (ten katalog):
- Strony renderowane po stronie serwera i trasy API (runtime node).
- Formularze B2B, mediów i LexArena → `/api/kontakt-*`, `/api/lexarena-waitlist`.
- Checkout Stripe przez `/api/stripe/checkout` (stan sprawy i rabaty sprawdza Worker).
- Stan i wynik analizy: witryna pyta Worker (`GET /cases/:id` z tokenem dostępu).

**Worker** (`apps/e-kancelaria/worker`):
- D1: użytkownicy, sprawy, płatności, produkty.
- R2: pliki spraw.
- Vectorize: wyszukiwanie semantyczne w bazie prawa.
- Resend: wiadomości transakcyjne.
- Cron: ponawianie powiadomień, retencja, aktualizacje bazy.

**Wydania:** `danaco-managed-deploy` według `deploy/` (opis w `deploy/README.md`, procedura w `docs/PROCEDURA-WDROZENIA.md`).
Te same kontrole co w wydaniu biegną w CI (`.github/workflows/kontrole.yml`).

---

## Kluczowe strony

### Produkcyjne
- `/` — Landing
- `/zgloszenie` — Wizard zgłoszenia sprawy
- `/cennik` — pakiety i ceny
- `/panel` — Konto użytkownika (magic-link auth)
- `/porady/*` — poradniki prawne (Article + FAQ schema)
- `/precedensy` + `/precedensy/[slug]` — Biblioteka Precedensów
- `/miasta/[slug]` + `/[topic]/[city]` — SEO matrix lokalny
- `/legal-atlas` — Publiczny dashboard ryzyk prawnych
- `/dla-firm`, `/dla-kancelarii`, `/dla-mediow` — B2B + media
- `/mapa-strony` — Pełna mapa strony

### Zapowiedzi
- `/lexarena` — symulator rozprawy
- `/pro-bono` — Pro Bono Layer
- `/wkrotce` — plan rozwoju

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
