---
name: ekancelaria-audyt-seo-agent1-techniczny-20260910
description: >-
  Agent 1 audytu SEO e-kancelaria.app — audyt techniczny: crawlowalność, indeksowalność,
  robots.txt, mapy witryny, canonicale, meta robots, statusy HTTP, duplikacje URL, renderowanie
  JavaScript, Mobile First Index, Core Web Vitals (szacunek), semantyka HTML, Schema.org,
  HTTPS/SSL, nagłówki bezpieczeństwa, konfiguracja serwera.
date: 10.09.2026
status: raport audytowy — wyłącznie odczyt, żadnych zmian na produkcji ani w źródłach
---

# Audyt techniczny SEO — e-kancelaria.app (10.09.2026)

## 1. Zakres

Crawlowalność i indeksowalność, `robots.txt`, `sitemap.xml` (lastmod, segmentacja, deklaracje),
canonicale, meta robots, statusy HTTP 3xx/4xx/5xx (w tym huby tematów i adresy spoza mapy),
duplikacje URL (ukośnik, parametry, `?_rsc=`, wielkość liter), struktura URL, renderowanie JS
(SSR/RSC, `force-dynamic`), Mobile First Index, Core Web Vitals i szybkość, semantyka HTML,
dane strukturalne Schema.org, HTTPS i certyfikat, nagłówki bezpieczeństwa, zachowanie serwera
(`limit_req`, cache).

## 2. Metoda

| Źródło | Użycie |
|---|---|
| `surowe/pelny-crawl/strony.json` (243 adresy mapy) | statusy, canonical, robots, JSON-LD, bajty, skrypty, linki wchodzące — przeliczone skryptem |
| `surowe/crawl/html/*.html`, `crawl/nagl/*.txt` (86 adresów, UA Googlebot smartphone) | analiza HTML: JSON-LD (parsowanie), ładunek RSC, preloady, nagłówki, semantyka |
| `surowe/googlebot-zweryfikowany.log` (287 żądań, 02–10.09.2026, IP 66.249.x zweryfikowane) | rozkład dzienny, UA, statusy, `?_rsc=`, 404 |
| Źródła `budowa/e-kancelaria/src/**`, `next.config.ts`, `node_modules/next/dist/docs` | przyczyny w kodzie (ścieżka:linia) |
| `/etc/nginx/sites-available/e-kancelaria`, `conf.d/e-kancelaria-wspolne.conf` | limity, cache, przekierowania |
| Wydanie `serwis/current/.next/static` | rzeczywiste rozmiary JS/CSS/fontów (surowe i gzip, poziom 6) |
| Pomiary na żywo 10.09.2026 (ok. 30 żądań, odstęp ≥ 1,2 s) | warianty URL, 404, nagłówki, kompresja, obraz tła, TTFB, parytet mobile/desktop |
| `openssl s_client` | certyfikat, łańcuch, protokoły |
| `konfiguracja-dok/*` | wykluczenie rekomendacji już wdrożonych |

## 3. Ograniczenia

1. **PageSpeed Insights niedostępne:** API zwróciło `429 RESOURCE_EXHAUSTED` („Quota exceeded … Queries per day”)
   przy wywołaniu z serwera i przez WebFetch. **Brak pomiaru laboratoryjnego Lighthouse i danych terenowych CrUX.**
   Ocena CWV w T-08 to **szacunek z kodu i rozmiarów zasobów**, nie pomiar. Metoda pozyskania: klucz API PSI
   (Google Cloud, bezpłatny) albo CrUX API; raport „Podstawowe wskaźniki internetowe” w GSC (zrzut Operatora);
   docelowo RUM (`useReportWebVitals` — dziś w źródłach brak jakiegokolwiek raportowania web-vitals).
2. **Dzienniki nginx:** bieżące pliki (`access.log`, `.1`–`.7.gz`) mają prawa `www-data:adm 640` i są nieczytelne
   dla tej sesji; czytelny jest tylko `access.log.8.gz` (01–03.09). Dane o Googlebocie pochodzą z wyciągu
   w pakiecie (`googlebot-zweryfikowany.log`, 02–10.09).
3. **Search Console** — tylko zrzuty z pakietu (stan 04.09). Brak raportów „Statystyki indeksowania”,
   „Ulepszenia/Dane strukturalne”, „Linki”. Nie podaję pozycji, wolumenów ani metryk autorytetu.
4. Walidacji Rich Results Test/Schema Markup Validator nie uruchamiano (narzędzia przeglądarkowe);
   JSON-LD sprawdzono parsowaniem i wobec dokumentacji schema.org/Google.

## 4. Stan zgodny z dobrą praktyką (potwierdzony pomiarem — bez działań)

| Obszar | Pomiar |
|---|---|
| Statusy mapy | 243/243 → 200, `index, follow`, canonical = adres własny, 1×H1, 0 duplikatów title/description |
| Przekierowania | `http→https` 301, `www→apex` 301 z HSTS, ukośnik końcowy 308 (1 skok), `/sitemap.xml` → 301 `/sitemap-index.xml` |
| 404 | nieistniejące adresy, artykuły, miasta, jednostki → prawdziwe 404 (nie soft 404) |
| Parametry | `?utm_source=x` → 200 z canonical na czysty adres |
| `?_rsc=` | reguła `Disallow: /*?_rsc=` (wdrożona 04.09) **działa**: Googlebot 40 żądań `?_rsc=` 03.09, **0 od 04.09 do 10.09** |
| `?dpl=` | 410 (nginx) — Googlebot dostaje 410, zgodnie z założeniem |
| SSR | pełna treść `<main>` w HTML serwera na wszystkich typach stron (słowa w `<main>` z HTML surowego, bez JS) |
| Mobile First | `viewport width=device-width, initial-scale=1`, `lang="pl"`; HTML `/rozwod/katowice` dla UA smartfona i desktopu identyczny: 151 030 B, 1128 słów w `<main>`, 11 nagłówków h1–h3 |
| Kompresja/cache zasobów | gzip na HTML; `/_next/static/*` → `max-age=31536000, immutable` + `X-Robots-Tag: noindex`; tła WebP przez negocjację `Accept` (111 kB zamiast 271 kB) |
| Serwer | TTFB dla Googlebota: mediana 4 ms, p95 22 ms; brak 429 i 5xx dla Googlebota 02–10.09 |
| TLS | TLS 1.2 i 1.3, TLS 1.1 odrzucany; certyfikat ECDSA Let's Encrypt (YE2), SAN `e-kancelaria.app`, `www.e-kancelaria.app`, ważny do **26.10.2026** (46 dni), `certbot.timer` aktywny (następne uruchomienie 10.09 20:35 UTC); weryfikacja łańcucha `0 (ok)` |
| Nagłówki | HSTS `max-age=63072000; includeSubDomains; preload` (także na przekierowaniach), CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP; `Server: nginx` bez wersji |

## 5. Ustalenia

Skala: **krytyczna** — blokuje indeksację/grozi utratą stron; **wysoka** — istotnie ogranicza indeksację lub
ranking; **średnia** — osłabia sygnały/efektywność; **niska** — higiena, ryzyko przyszłe.

### Tabela zbiorcza

| ID | Problem | Krytyczność |
|---|---|---|
| T-01 | Strefa `/przepisy`: 73 adresy nigdy nie pobrane przez Googlebota — niski popyt, głęboka i słaba architektura linków | wysoka |
| T-02 | Awaria lub timeout mostu LEX zamienia artykuł z mapy w twarde 404 (`force-dynamic` + `notFound()`) | wysoka |
| T-03 | Huby tematów `/rozwod`, `/spadki`, … → 404; brak rodzica dla 105 stron usług | wysoka |
| T-04 | `lastmod` stały (2026-09-04) dla 239/243 adresów i całego indeksu map | średnia |
| T-05 | Globalny `LegalService` (+`Organization`, `WebSite`) wstrzykiwany na 243/243 strony, bez adresu i powiązań `@id` | średnia |
| T-06 | `Legislation`: niepełny i semantycznie błędny (`legislationDate` = data wejścia w życie); brak `BreadcrumbList` w strefie przepisów | średnia |
| T-07 | Odsyłacze sitewide do adresów niedostępnych do indeksu (`/przepisy/szukaj` zablokowany w robots, `/zaloguj`, `/mapa-strony` noindex); `/mapa-strony` nie wspiera odkrywania | średnia |
| T-08 | Core Web Vitals (szacunek): 212–371 kB gzip JS, 6 preloadowanych fontów (172 kB), render-blocking CSS, ładunek RSC 25–37% HTML, tło LCP podstron bez preloadu | średnia |
| T-09 | Canonical strony głównej dziedziczony z `layout.tsx` (404 i 36 tras bez własnego canonical); podwójny `meta robots` na 404 | niska |
| T-10 | Wielkość liter: `/przepisy/…/ART-118` → 200 (duplikat, canonical ratuje); niespójna obsługa w segmentach | niska |
| T-11 | Rozjazd wersji wydań: Googlebot dostał 404 na chunk JS starego wydania (05.09) | niska |
| T-12 | `/instytucje/jednostka/*` — `index, follow` poza mapą, przestrzeń adresów sterowana z API | niska |
| T-13 | Limit `limit_req` 5 r/s na `/przepisy` — dziś bez wpływu na Googlebota; brak wyjątku i monitoringu 429 dla robota | niska |
| T-14 | Semantyka HTML: brak `<header>`/`<article>`, przeskok h1→h3 na stronach artykułów | niska |
| T-15 | Meta: 31 tytułów > 60 znaków, 2 opisy > 160 znaków, brak `og:image` na `/zgloszenie` i `/instytucje` (regres wobec 03.09) | niska |
| T-16 | `robots.txt`: podwójna deklaracja map (indeks + 5 segmentów); nagłówek `X-Powered-By: Next.js` | niska |
| T-17 | Brak ETag/304 na stronach dynamicznych i brak RUM web-vitals | niska |

---

### T-01. Strefa `/przepisy` nie jest pobierana przez Googlebota — krytyczność: wysoka

- **Dowód:** GSC 04.09: „Wykryta – obecnie niezindeksowana” = 75, w tym 73 = cały segment 4 mapy.
  `googlebot-zweryfikowany.log` 02–10.09: w strefie wyłącznie hub `/przepisy` (3× 200 + 4× `?_rsc=` 03.09);
  **0 pobrań** stron kodeksów i 66 artykułów. `analiza-struktury.txt`: segment 4 głębokość `{1: 1, 2: 27, 3: 45}`;
  45/73 adresów ma 1 link wchodzący. Treść `<main>` artykułu 68–286 słów (mediana ≈ 120), `<main>` =
  2 211 B z 84 910 B HTML (`_przepisy_kodeks-cywilny_art-123.html`). Popyt ogółem ≈ 36 żądań/dobę, z czego
  109/287 to `/_next/*`, 53/287 `robots.txt`.
- **Przyczyna:** Google ocenia z góry wartość adresów (wzorzec URL + sygnały linków + jakość domeny) i przy
  młodej domenie, niskim popycie oraz stronach o treści powszechnie dostępnej (ISAP/Lex) odkłada pobranie.
  Strona główna i nawigacja linkują tylko `/przepisy` i zablokowany `/przepisy/szukaj`; artykuły nie są
  linkowane z porad ani ze stron usług, które tematycznie się z nimi pokrywają.
- **Wpływ SEO:** 30% adresów mapy (73/243) poza indeksem; mapa z dużym udziałem niepobieranych adresów
  obniża zaufanie do niej jako źródła priorytetów.
- **Rozwiązanie:**
  1. Linkowanie kontekstowe z treści już zaindeksowanych: `src/app/[topic]/[miasto]/page.tsx` i
     `src/app/porady/*/page.tsx` → 2–4 właściwe artykuły (np. rozwód → art. 56–58 KRO; nakaz zapłaty →
     art. 505¹–505³⁹ KPC; spadki → art. 922, 1012 KC). Dane: mapa temat→artykuły w `src/data/przepisy.ts`.
  2. Strony kodeksów (`src/app/przepisy/[akt]/page.tsx`) — pełna lista artykułów z listy jawnej; artykuł →
     „sąsiednie artykuły” i „powiązane porady” (dziś tylko okruszki i CTA `/zgloszenie`).
  3. Wzbogacenie treści artykułów (omówienie, powiązane orzeczenia z bazy, FAQ) — decyzja redakcyjna
     (zakres agenta treści). Do czasu wzbogacenia rozważyć zawężenie segmentu 4 do adresów z unikalną
     wartością, zamiast utrzymywać w mapie 66 stron „wykrytych” bez szans.
  4. Kontrola: `grep -c ' /przepisy/kodeks' googlebot-zweryfikowany.log` w cyklu dobowym (obserwator indeksacji).

### T-02. Chwilowa niedostępność mostu LEX → twarde 404 na adresie z mapy — krytyczność: wysoka

- **Dowód:**
  - `src/app/przepisy/[akt]/[artykul]/page.tsx:16` — `export const dynamic = "force-dynamic";`
  - `src/lib/przepisy.ts:15-30` — `wolaj()` zwraca `null` przy `!res.ok`, wyjątku i przekroczeniu
    `AbortSignal.timeout(9000)` (`LIMIT_SZYBKI_MS`, linia 10).
  - `page.tsx` (funkcja `StronaArtykulu`): `if (!art || !art.znaleziono) notFound();` — brak rozróżnienia
    „artykuł nie istnieje” od „most nie odpowiedział”.
  - `node_modules/next/dist/docs/01-app/02-guides/caching-without-cache-components.md`: `force-dynamic`
    ustawia każde `fetch()` na `{ cache: 'no-store', next: { revalidate: 0 } }` — więc `next: { revalidate: 86400 }`
    w `lib/przepisy.ts:22` **nie działa**; każde żądanie (także Googlebota) woła most → bazę na danaco-data.
  - Brak `x-nextjs-cache` w nagłówkach artykułu (pomiar 10.09), podczas gdy strony usług mają `HIT`.
  - `konfiguracja-dok/20260904-pamiec-danaco-data.txt`: 14 zabić OOM na danaco-data w dwie doby.
- **Przyczyna:** renderowanie w pełni dynamiczne, zależne od zdalnej bazy, z mapowaniem każdej awarii na 404.
- **Wpływ SEO:** gdy Googlebot trafi artykuł w oknie awarii, otrzyma 404 dla adresu z mapy — sygnał usunięcia,
  a przy stronach dopiero pierwszy raz pobieranych (T-01) — utrata jedynej okazji. 404 z mapy trafia też do
  raportu „Nie znaleziono (404)” w GSC. Czas odpowiedzi rośnie do 9 s przy przeciążonym moście.
- **Rozwiązanie (plik `src/app/przepisy/[akt]/[artykul]/page.tsx`):**
  1. Zastąpić `force-dynamic` przez ISR: `export const revalidate = 86400;` + `generateStaticParams()` z
     `AKTY_PRZEPISOW` (66 artykułów) i `dynamicParams = true` dla artykułów spoza listy (noindex). Przy
     nieudanej rewalidacji Next serwuje ostatnią dobrą wersję.
  2. Rozróżnić wyniki: `art === null` (awaria) → `throw new Error("most LEX niedostępny")` (odpowiedź 5xx —
     Google traktuje jako przejściową i ponawia), `art.znaleziono === false` → `notFound()`. Analogicznie
     w `src/lib/przepisy.ts` zwracać typ rozróżniający awarię od braku.
  3. Opcjonalnie w nginx (`location /przepisy`): `proxy_cache` z `proxy_cache_use_stale error timeout http_500 http_502 http_503`
     jako druga linia obrony.
  4. Kontrola: zatrzymanie `ekancelaria-most-przepisy.service` na instancji próbnej (port 4001) → artykuł z
     listy musi zwracać 200 (ISR) albo 5xx, nigdy 404.

### T-03. Huby tematów zwracają 404 — krytyczność: wysoka

- **Dowód:** `surowe/linki-spoza-mapy-status.txt`: `/rozwod 404`, `/spadki 404`; pomiar 10.09: `/rozwod` → 404,
  81 563 B strony błędu. Drzewo tras: istnieje wyłącznie `src/app/[topic]/[miasto]/page.tsx`, brak
  `src/app/[topic]/page.tsx`. Segment 3 mapy: 105 adresów `/{temat}/{miasto}`. `BreadcrumbList` na
  `/rozwod/katowice`: Start → `/miasta/katowice` → `/rozwod/katowice` — hierarchia danych strukturalnych
  (miasto→temat) jest odwrotna do hierarchii URL (temat→miasto). Propozycja z `00-SPIS.md` (04.09) —
  **niewdrożona, pomiar potwierdza, że problem trwa**.
- **Przyczyna:** brak pliku trasy przy istniejących danych 7 tematów i 15 miast (`src/data/topics.ts`, `src/data/cities.ts`).
- **Wpływ SEO:** brak stron docelowych dla fraz ogólnopolskich („rozwód online”, „pozew o alimenty”), rozproszenie
  sygnałów linków na 15 stron miejskich zamiast koncentracji; użytkownik i robot skracający URL dostają 404;
  niespójna hierarchia utrudnia Google zrozumienie struktury serwisu.
- **Rozwiązanie:** dodać `src/app/[topic]/page.tsx` (`generateStaticParams` z `topics`, `dynamicParams = false`,
  własne `alternates.canonical`, H1 tematu, treść ogólnopolska + lista 15 miast), dodać 7 adresów do segmentu 3
  w `src/app/sitemap.ts`, zmienić okruszki (widoczne i `BreadcrumbList`) na Start → Temat → Temat w mieście,
  linkować huby z nawigacji/stopki i ze stron `/porady`. Jeśli hub ma nie powstać — `redirect` 301 z `/{temat}`
  na najbliższy odpowiednik (np. `/uslugi#rozwod`) zamiast 404.

### T-04. `lastmod` bez wartości informacyjnej — krytyczność: średnia

- **Dowód:** `crawl/mapa-{0..4}.xml`: 239/243 `<lastmod>2026-09-04T00:00:00.000Z</lastmod>`; wyjątki — 4 strony
  `/precedensy/*` z datą orzeczenia. `sitemap-index.xml`: wszystkie 5 segmentów ta sama data. Źródło:
  `src/data/data-stanu.ts` (`DATA_STANU = "2026-09-04…"`, „Podnosić przy wydaniu”), `src/app/sitemap.ts:52`
  (`const now = DATA_STANU`) i `src/app/sitemap-index.xml/route.ts:31`. `Article.dateModified` na 105 stronach
  usług też = DATA_STANU (`/rozwod/katowice`).
- **Przyczyna:** poprawka F10 (02.09) usunęła czas żądania, ale zastąpiła go jedną stałą ustawianą ręcznie.
- **Wpływ SEO:** Google stosuje `lastmod` tylko, gdy jest „konsekwentnie i weryfikowalnie dokładny”; jednakowa data
  na wszystkich adresach jest ignorowana, a przy podniesieniu stałej wszystkie 243 adresy jednocześnie deklarują
  zmianę — co podważa wiarygodność mapy. Dla strefy przepisów (T-01) traci się naturalny sygnał „zmiana stanu prawnego”.
- **Rozwiązanie:** data zmiany per adres: pole `zmieniono` w rekordach `src/data/{cities,topics,porady}.ts`
  (albo data ostatniego commitu pliku danych/strony generowana w czasie budowy do JSON), dla artykułów —
  data metryki stanu prawnego z bazy LEX. `lastmod` segmentu w indeksie = maksimum z jego adresów.
  `changefreq`/`priority` Google pomija — można usunąć.

### T-05. Globalny `LegalService` i duplikacja encji na każdej stronie — krytyczność: średnia

- **Dowód:** `strony.json`: `LegalService` na 243/243 stronach, `Organization` i `WebSite` (z `SearchAction`) również
  na 243/243. Źródło: `src/app/layout.tsx:88-160` (definicje), `:166-177` (wstrzyknięcie w `<head>` layoutu).
  Treść: `{"@type":"LegalService","name":"e-kancelaria.app", … "priceRange":"149–1000 PLN","areaServed":{"@type":"Country","name":"PL"},"openingHours":"Mo-Su 00:00-24:00"}`
  — bez `address`, `image`, `@id`; `provider` to druga, anonimowa `Organization` zamiast odwołania do
  `Organization` z `@id`. Na stronach usług dodatkowo 2× `Service` (jeden z `offers`, drugi z
  `openingHoursSpecification`) i `Article` — łącznie 7 bloków JSON-LD (4 859 B) na `/rozwod/katowice`.
- **Przyczyna:** schemat marki umieszczony w layoucie głównym.
- **Wpływ SEO:** `LegalService` jest podtypem `LocalBusiness`; wytyczne Google dla LocalBusiness zakładają fizyczną
  lokalizację — encja bez adresu nie kwalifikuje się do wyników lokalnych, a powtarzana na stronach artykułów
  ustaw i porad rozmywa główny byt strony (`Legislation`, `Article`). Dwa bloki `Service` na jednej stronie
  i niepowiązane `provider` utrudniają konsolidację grafu encji. Ryzyko działań ręcznych — niskie; zysk z
  uporządkowania — lepsze rozpoznanie organizacji (Knowledge Graph) i czytelniejszy główny byt strony.
- **Rozwiązanie (`src/app/layout.tsx`):** usunąć `legalServiceSchema` z layoutu; `Organization` (z `@id`
  `https://e-kancelaria.app/#organization`) i `WebSite` (z `@id` `/#website`) zostawić na stronie głównej
  (ew. `Organization` sitewide, ale jako jedno źródło z `@id`); na pozostałych stronach `publisher`/`provider`
  = `{"@id":"https://e-kancelaria.app/#organization"}`. Na stronach usług scalić dwa `Service` w jeden.
  `SearchAction` usunąć, jeśli `/przepisy/szukaj` wymaga konta i jest zablokowany (T-07) — Google nie
  wyświetla już pola wyszukiwania w wynikach, a akcja wskazuje zasób zablokowany.

### T-06. `Legislation` niepełny; brak okruszków w strefie przepisów — krytyczność: średnia

- **Dowód:** `_przepisy_kodeks-cywilny_art-123.html`: `{"@type":"Legislation","legislationIdentifier":"Kodeks cywilny art. 123","name":"Przerwanie biegu przedawnienia","legislationJurisdiction":"PL","legislationDate":"1965-01-01","isPartOf":{"@type":"Legislation","name":"Kodeks cywilny","legislationIdentifier":"KC"}}`.
  Źródło `page.tsx` (`ldjson`): `legislationDate: metryka.wejscie_w_zycie`. `strony.json`: `Legislation` na 66/73
  (hub i 6 stron kodeksów bez typu strony); `BreadcrumbList` w segmencie 4: **0/73**, choć okruszki są widoczne.
- **Przyczyna:** minimalny szablon ld+json; `legislationDate` w schema.org to data przyjęcia/podpisania aktu
  (dla KC: 23.04.1964), a nie data wejścia w życie (01.01.1965).
- **Wpływ SEO:** Google nie ma wyniku rozszerzonego dla `Legislation` — wpływ na wygląd w SERP zerowy; błędna
  data to jednak nieprawdziwa informacja w danych strukturalnych serwisu YMYL. Brak `BreadcrumbList` = brak
  ścieżki okruszków w wyniku i słabszy sygnał hierarchii dla 73 stron.
- **Rozwiązanie:** w `src/app/przepisy/[akt]/[artykul]/page.tsx`: `legislationDate` = data uchwalenia z metryki;
  stan prawny jako `legislationDateVersion`; dodać `legislationType` („Kodeks”), `legislationLegalForce`
  (`https://schema.org/InForce`), `url`, `isPartOf` z `url` strony kodeksu, `legislationPassedBy` (Sejm RP).
  Dodać `BreadcrumbList` (Start → Przepisy → Kodeks → Art.) na hubie, stronach kodeksów i artykułach
  (`breadcrumbSchema` już istnieje w `src/lib`/`[topic]/[miasto]/page.tsx:193`). Na stronach kodeksów dodać
  `Legislation` aktu.

### T-07. Odsyłacze sitewide do adresów niedostępnych do indeksu; `/mapa-strony` nie pomaga — krytyczność: średnia

- **Dowód:** `analiza-struktury.txt` „LINKI SPOZA MAPY”: `/przepisy/szukaj` 242, `/zaloguj` 242, `/mapa-strony` 242
  strony. `robots.txt`: `Disallow: /przepisy/szukaj`, a strona ma `noindex, follow` (pomiar 10.09) — robot nie
  zobaczy `noindex` przez blokadę. `/zaloguj` → `noindex, follow`, Googlebot pobrał go 2× 10.09 (+4× `?_rsc=` 03.09).
  `/mapa-strony` → `<meta name="robots" content="noindex">` (`src/app/sitemap.ts` komentarz „sama lista odsyłaczy”).
- **Przyczyna:** elementy nawigacji aplikacyjnej w globalnym `Navbar`/`Footer` bez rozróżnienia robot/użytkownik.
- **Wpływ SEO:** przy popycie ≈ 36 żądań/dobę każde pobranie strony niedostępnej do indeksu to realnie utracona
  próba; zablokowany adres z 242 linkami może trafić do „Zindeksowana, mimo blokady w robots.txt”. HTML-owa mapa
  strony — naturalne źródło odkrycia dla 73 adresów przepisów (T-01) — jest wyłączona z indeksu.
- **Rozwiązanie:** w `src/components/layout/Navbar.tsx`/`Footer.tsx` zamienić odsyłacz `/przepisy/szukaj`
  na `/przepisy` (wyszukiwarka dostępna z huba) albo oznaczyć `rel="nofollow"`; `/zaloguj` jako przycisk
  otwierający modal/`rel="nofollow"`. `/mapa-strony` przełączyć na `index, follow` (lub pozostawić `noindex, follow`,
  ale jawnie) i uzupełnić o pełną listę hubów tematów, kodeksów i artykułów.

### T-08. Core Web Vitals i szybkość — szacunek (brak pomiaru PSI/CrUX) — krytyczność: średnia

- **Dowód (pomiar zasobów wydania `2026-09-07-p9-wejscia-prezentacja`):**

  | Strona | HTML (surowy / gzip) | ładunek RSC w HTML | JS (pliki / surowy / gzip) | CSS (4 pliki) surowy / gzip | fonty preload |
  |---|---|---|---|---|---|
  | `/` | 355 kB / 43 kB | 114 kB (32%) | 14 / 1 223 kB / 371 kB | 244 kB / 34 kB | 6 × woff2 = 172 kB |
  | `/rozwod/katowice` | 152 kB / 26 kB | 57 kB (37%) | 10 / 698 kB / 212 kB | 244 kB / 34 kB | 6 × woff2 = 172 kB |
  | `/przepisy/kodeks-cywilny/art-123` | 85 kB / 15 kB | 21 kB (25%) | 10 / 698 kB / 212 kB | 244 kB / 34 kB | brak preloadu fontów w nagłówku `Link`, ale te same 3 rodziny w CSS |

  Dodatkowo: preload `gtag/js?id=AW-18428421445` na każdej stronie; `src/app/layout.tsx:21-41` — trzy rodziny
  (`Plus_Jakarta_Sans`, `Cormorant_Garamond` 4 wagi, `JetBrains_Mono`) z `latin-ext`, wszystkie domyślnie
  preloadowane; `ChatWidget`, `LaunchBanner`, `CookieConsent` ładowane po hydratacji (`layout.tsx:15-18`).
  Tło podstron: `src/components/layout/SubpageHero.tsx:45` — `backgroundImage: url('/subpage-bg.jpg')` w stylu
  inline, bez preloadu (preload tylko w `HeroSection.tsx:22` i `jak-to-dziala/page.tsx:714`); WebP 111 kB.
  TTFB 15–50 ms (serwer nie jest wąskim gardłem). `prace-20260903.md:124` odnotowuje 101 KiB nieużywanego JS
  i opóźnienie renderu LCP (hydratacja hero) — pozycja nadal otwarta.
- **Szacunek (uzasadnienie, nie pomiar):**
  - **LCP (mobile, 4G wolne):** na stronie głównej element LCP to tło hero (preload `fetchPriority=high`) albo H1;
    na podstronach tło `SubpageHero` odkrywane dopiero po pobraniu i sparsowaniu CSS (≈ 34 kB gzip, 4 pliki
    blokujące) → prawdopodobne opóźnienie LCP o czas pobrania CSS + 111 kB obrazu. Oczekiwany przedział LCP
    podstron na profilu Lighthouse mobile: 2,5–4 s (strefa „wymaga poprawy”) — do potwierdzenia pomiarem.
  - **CLS:** `display: swap` przy 3 rodzinach (w tym ozdobnej Cormorant w nagłówkach) → zamiana kroju po
    załadowaniu może przesuwać układ; `next/font` generuje fallback z `size-adjust`, co ogranicza ryzyko.
    Szacunek: niski do umiarkowanego.
  - **INP/TBT:** 212–371 kB gzip JS (≈ 0,7–1,2 MB po rozpakowaniu) do sparsowania i hydratacji na średnim
    telefonie, plus tag Google Ads — główne ryzyko wskaźnika interakcji.
- **Wpływ SEO:** CWV to sygnał rankingowy o umiarkowanej wadze (rozstrzygający przy zbliżonej trafności);
  duży JS wydłuża też renderowanie w WRS. Waga HTML 150 kB (mediana) jest akceptowalna po kompresji (26 kB).
- **Rozwiązanie:**
  1. Uzyskać pomiar (Ograniczenie 1) i ustalić wartości bazowe przed zmianami.
  2. `layout.tsx`: `JetBrains_Mono({ …, preload: false })` (używany tylko do numerów), Cormorant — ograniczyć
     wagi do faktycznie używanych (np. 600) lub `preload: false`; celem 1–2 preloadowane pliki fontów.
  3. `SubpageHero.tsx`: przejść na `next/image` z `priority`/`fetchPriority="high"` i `sizes="100vw"` albo dodać
     `<link rel="preload" as="image">` dla `/subpage-bg.jpg` na stronach, gdzie hero jest nad zgięciem.
  4. Tag Google Ads: ładować po zgodzie/po `load` (strategia `lazyOnload`) zamiast preloadu na każdej stronie.
  5. Redukcja JS: analiza `@next/bundle-analyzer`, klientowe komponenty nawigacji/karuzel → serwerowe,
     `dynamic()` dla sekcji poniżej zgięcia strony głównej.
  6. RUM: `useReportWebVitals` → GA4/PostHog (T-17).

### T-09. Canonical strony głównej dziedziczony z layoutu; podwójny `meta robots` na 404 — krytyczność: niska

- **Dowód:** `src/app/layout.tsx:63-64` — `alternates: { canonical: "https://e-kancelaria.app" }` w metadanych
  layoutu głównego. Pomiar 10.09: `/rozwod`, `/nie-istnieje-xyz`, `/przepisy/kodeks-cywilny/art-99999`,
  `/instytucje/jednostka/999999` → 404 z `<link rel="canonical" href="https://e-kancelaria.app"/>` oraz dwoma
  tagami `<meta name="robots" content="noindex"/>` i `…"noindex, follow"`. 36 plików `page.tsx` bez własnego
  `canonical` w stronie/layoucie (m.in. `regulamin`, `kontakt`, `polityka-prywatnosci`, `zagadnienia`, `slownik`,
  `szukaj`, `orzeczenia/[id]`) — adresy z mapy mają poprawny canonical (243/243 w `strony.json`), więc dziś
  dotyczy to tras spoza mapy.
- **Przyczyna:** dziedziczenie metadanych w App Router — trasa bez własnego `alternates` przejmuje canonical korzenia;
  `not-found.tsx:10` dodaje `robots`, a Next dokłada własne `noindex` dla 404.
- **Wpływ SEO:** 404 z canonical na stronę główną jest sprzeczny (Google go zignoruje, ale to szum); realne ryzyko
  przyszłe — nowa strona bez `alternates` wskaże stronę główną jako kanoniczną i wypadnie z indeksu
  („Duplikat, Google wybrał inną stronę kanoniczną”).
- **Rozwiązanie:** usunąć `alternates.canonical` z `layout.tsx` (zostawić `metadataBase`), a canonical ustawiać
  w każdej stronie (np. `alternates: { canonical: "./" }` względem `metadataBase`); w `not-found.tsx` pozostawić
  jedno `robots`. Test w `vitest`: każda trasa z mapy ma canonical = własny URL.

### T-10. Wielkość liter i warianty adresu — krytyczność: niska

- **Dowód (10.09):** `/przepisy/kodeks-cywilny/ART-118` → **200** (84 760 B) z canonical na `…/art-118`;
  `/ROZWOD/katowice`, `/Rozwod/Katowice` → 404; `/rozwod/katowice/` → 308 → bez ukośnika; `?_rsc=abc` → 200
  pełny HTML z canonical (blokowany w robots — działa, zob. §4).
- **Przyczyna:** `jednostkaZSegmentu()` (`src/data/przepisy.ts`) normalizuje wielkość liter segmentu artykułu.
- **Wpływ SEO:** nieskończona liczba wariantów `art-`/`ART-`/`Art-` zwracających 200; canonical poprawnie
  konsoliduje, więc wpływ marginalny.
- **Rozwiązanie:** w `page.tsx` artykułu: jeśli `artykul !== segmentJednostki(n)` → `permanentRedirect()` na
  postać kanoniczną (301/308) zamiast 200.

### T-11. Rozjazd wersji wydań — 404 na chunk JS starego wydania — krytyczność: niska

- **Dowód:** `googlebot-zweryfikowany.log`: `GET /_next/static/chunks/2wpk5mx6tsqp0.js` → 404, 05.09 00:04 i 15:35.
  Wydania są podmieniane w całości (`serwis/current` → nowe `releases/*`), stare `.next/static` znika.
- **Przyczyna:** WRS Google korzysta z własnej pamięci podręcznej HTML/zasobów; HTML sprzed wdrożenia odwołuje
  się do chunków, których już nie ma.
- **Wpływ SEO:** nieudane renderowanie JS części strony w WRS (dla SSR treść pozostaje w HTML, więc ryzyko
  ograniczone do elementów klienckich); w GSC „Nie udało się wczytać zasobów strony”.
- **Rozwiązanie:** w procedurze wdrożenia kopiować `.next/static` poprzedniego wydania do nowego (pliki mają
  unikalne nazwy, brak konfliktów) i utrzymywać je ≥ 7 dni; albo w nginx `location /_next/static/` z
  `try_files` przez katalogi `current` i `prev`.

### T-12. `/instytucje/jednostka/*` indeksowalne, ale poza mapą — krytyczność: niska

- **Dowód:** `linki-spoza-mapy.json`: 29 adresów `/instytucje/jednostka/{id}` linkowanych 1× (z `/instytucje`);
  pomiar `/instytucje/jednostka/2482` → 200, `index, follow`, canonical własny, 23,5 kB gzip;
  `src/app/instytucje/jednostka/[id]/page.tsx:10` `revalidate = 3600`, identyfikatory z API instytucji
  (danaco-data) — przestrzeń adresów nieznana z tej sesji; nieistniejący id → 404 (poprawnie).
- **Wpływ SEO:** strony „półoficjalne” — indeksowalne, lecz niezgłoszone; niespójny sygnał co do ich wartości.
- **Rozwiązanie:** decyzja: (a) treść wartościowa → dodać segment mapy z jawną listą; (b) katalog pomocniczy →
  `robots: { index: false, follow: true }`. Nie zostawiać stanu pośredniego.

### T-13. `limit_req` na `/przepisy` a Googlebot — krytyczność: niska

- **Dowód:** `conf.d/e-kancelaria-wspolne.conf`: `limit_req_zone $binary_remote_addr zone=ekancelaria_lex:10m rate=5r/s;`
  vhost `location /przepisy { limit_req zone=ekancelaria_lex burst=30 nodelay; }` (wariant A propozycji
  `20260904-limit-przepisy.txt` — wdrożony). `access.log.8.gz` (01–03.09): 60 × 429 na `/przepisy`, wszystkie
  z `2001:41d0:701:1100::728b` 02.09 (sieć OVH — prawdopodobnie własne sondy). Googlebot zweryfikowany 02–10.09:
  **0 × 429**. Limit dotyczy wyłącznie HTML strefy (zasoby `/_next/static/` idą innym blokiem).
- **Wpływ SEO:** dziś żaden (≈ 36 żądań robota/dobę, rozłożone na wiele IP 66.249.x). Ryzyko przyszłe: przy
  wzroście popytu po udanym linkowaniu (T-01) robot może chwilowo przekroczyć 5 r/s z jednego IP; 429 Google
  interpretuje jak przeciążenie i obniża tempo pobierania całej domeny.
- **Rozwiązanie:** zachować limit; dodać do obserwatora indeksacji alarm „429 dla zweryfikowanego Googlebota > 0”;
  przy wystąpieniu — `geo`/`map` zwalniające zakresy IP Googlebota (lista `googlebot.json`) z tej strefy.
  Po przejściu artykułów na ISR (T-02) koszt żądania spada i limit można podnieść.

### T-14. Semantyka HTML — krytyczność: niska

- **Dowód:** HTML (liczniki tagów): `/`, `/rozwod/katowice`, artykuł — `<header>` 0, `<article>` 0, `<nav>` 3–5;
  artykuł: h1 = 1, **h2 = 0, h3 = 5** (przeskok poziomu); `/` h1 1, h2 11, h3 32. `obrazy_bez_alt` = 0 na 243.
- **Wpływ SEO:** niewielki — Google nie wymaga semantyki HTML5, ale poprawna hierarchia nagłówków i `<article>`
  ułatwiają wyodrębnienie głównej treści (także dla funkcji AI i czytników).
- **Rozwiązanie:** `Navbar.tsx` opakować w `<header>`; treść artykułu/porady w `<article>`; na stronie artykułu
  sekcje jako `h2` (dziś `h3`).

### T-15. Tytuły, opisy, `og:image` — krytyczność: niska

- **Dowód:** `strony.json`: 31 tytułów > 60 znaków (maks. `/instytucje` 73, `/nakaz-zaplaty/czestochowa` 65),
  2 opisy > 160 znaków (maks. 232), `og_image` pusty na `/zgloszenie` i `/instytucje` —
  `audyt-witryny-20260903.md` §4 raportował „strony bez `og:image`: 0” (regres).
- **Wpływ SEO:** obcinanie tytułów w SERP (≈ 580 px); brak obrazu przy udostępnieniach.
- **Rozwiązanie:** `generateMetadata` w `src/app/[topic]/[miasto]/page.tsx` — skrócić wzorzec (np. usunąć
  dopisek marki przy długich nazwach, jak w artykułach przepisów); `openGraph.images` w metadanych
  `src/app/zgloszenie` i `src/app/instytucje/page.tsx`.

### T-16. `robots.txt` i nagłówki — higiena — krytyczność: niska

- **Dowód:** `public/robots.txt` — `Sitemap:` indeksu **oraz** 5 segmentów (te same adresy zgłoszone dwukrotnie);
  plik statyczny (brak `src/app/robots.ts`). Nagłówek `x-powered-by: Next.js` na wszystkich stronach.
  CSP z `'unsafe-inline'` w `script-src` (wymóg Next bez nonce). `robots.txt` pobierany 1–10×/dobę mimo
  `max-age=86400` (to normalne zachowanie wielu instancji robota; udział 18% wynika z niskiego popytu, nie z błędu).
- **Rozwiązanie:** zostawić wyłącznie `Sitemap: https://e-kancelaria.app/sitemap-index.xml`; `poweredByHeader: false`
  w `next.config.ts`; CSP z nonce — poza zakresem SEO.

### T-17. Brak warunkowych odpowiedzi i RUM — krytyczność: niska

- **Dowód:** artykuły przepisów bez `ETag` i bez `x-nextjs-cache` (dynamiczne) — Googlebot nie może dostać 304;
  304 wystąpiło tylko 2× (`/zgloszenie`). `grep -r "useReportWebVitals|web-vitals|onLCP|onINP" src` → brak wyników.
- **Rozwiązanie:** ISR z T-02 przywraca ETag i 304 dla 66 artykułów; dodać raportowanie web-vitals
  (`src/app/web-vitals.tsx` z `useReportWebVitals`) do istniejącej analityki, aby mieć dane terenowe niezależnie od PSI.

## 6. Rekomendacje — kolejność wykonania

| Kolejność | Działanie | Ustalenia | Plik/konfiguracja | Kontrola po wdrożeniu |
|---|---|---|---|---|
| 1 | ISR zamiast `force-dynamic` dla artykułów, rozróżnienie awaria/brak | T-02, T-17 | `src/app/przepisy/[akt]/[artykul]/page.tsx`, `src/lib/przepisy.ts` | most zatrzymany na instancji próbnej → 200/5xx, nigdy 404; `x-nextjs-cache` obecny |
| 2 | Huby tematów + okruszki temat→miasto + mapa | T-03 | `src/app/[topic]/page.tsx` (nowy), `src/app/sitemap.ts` | `/rozwod` → 200, canonical własny; 7 nowych adresów w segmencie 3 |
| 3 | Linkowanie kontekstowe do artykułów przepisów, indeksowalna mapa HTML | T-01, T-07 | `[topic]/[miasto]/page.tsx`, `porady/*`, `przepisy/[akt]/page.tsx`, `mapa-strony`, `Navbar`/`Footer` | liczba linków wchodzących segmentu 4 (`strony.json`) ≥ 3; pobrania `/przepisy/kodeks-*` w logu Googlebota |
| 4 | `lastmod` per adres | T-04 | `src/data/*`, `src/app/sitemap.ts`, `sitemap-index.xml/route.ts` | różne daty w `mapa-*.xml` |
| 5 | Porządek Schema.org (`@id`, bez globalnego `LegalService`, `Legislation`, `BreadcrumbList`) | T-05, T-06 | `src/app/layout.tsx`, strony przepisów i usług | Rich Results Test / Schema Validator na 5 typach stron |
| 6 | Pomiar CWV, potem fonty/hero/Ads/JS | T-08, T-17 | `layout.tsx`, `SubpageHero.tsx`, `TagGoogle` | PSI mobile przed/po; raport CWV w GSC |
| 7 | Higiena: canonical korzenia, wielkość liter, statyczne zasoby poprzedniego wydania, robots/nagłówki, meta | T-09–T-16 | `layout.tsx`, `not-found.tsx`, procedura wdrożenia, `public/robots.txt`, `next.config.ts` | pomiary z §2 powtórzone |

**Czego nie robić** (zgodnie z `PRZEKAZANIE-SESJI.md` §6.4 i pomiarem): nie blokować `/_next/` w robots.txt;
nie zdejmować reguły `?_rsc=` (działa — 0 żądań od 04.09); nie zamawiać weryfikacji w GSC przed pojawieniem
się pobrań stron przepisów w logu Googlebota.

---

Danaco Core CRS v1.0.0 / © Danaco Holding Group
