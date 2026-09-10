# Pakiet danych audytu SEO e-kancelaria.app — 10.09.2026

Wspólna baza faktów dla agentów Etapu 1. Wszystkie liczby zmierzone 10.09.2026 na produkcji
(host danaco-web), chyba że zaznaczono inaczej.

## Pliki surowe (`dokumentacja/audyt-seo-20260910/surowe/`)

| Plik | Zawartość |
|---|---|
| `pelny-crawl/strony.json`, `strony.tsv` | 243 adresy z 5 segmentów mapy: status, czas, bajty, title, description, canonical, robots, H1, H2, słowa w `<main>`, typy JSON-LD, linki wewnętrzne, liczba linków wchodzących (ogółem / z treści `<main>`) |
| `pelny-crawl/analiza-struktury.txt` | głębokość kliknięć, duplikaty, długości, podobieństwo |
| `pelny-crawl/linki-spoza-mapy.json` | adresy linkowane wewnętrznie, których nie ma w mapie |
| `crawl/html/*.html`, `crawl/nagl/*.txt`, `crawl/podsumowanie.tsv` | pełny HTML i nagłówki 86 adresów z listy GSC (UA Googlebot smartphone) |
| `crawl/robots.txt`, `crawl/sitemap-index.xml`, `crawl/mapa-{0..4}.xml` | pliki robotów i map |
| `googlebot-zweryfikowany.log`, `googlebot-zweryfikowany-podsumowanie.txt` | żądania Googlebota z IP 66.249.x (03–10.09.2026; starsze dzienniki zrotowane) |
| `konfiguracja-dok/*` | wcześniejsze audyty i przekazania: `PRZEKAZANIE-SESJI.md` (historia GSC, 9 spornych stron), `audyt-witryny-20260903.md`, `kontrola-20260904.md`, `PROWADZENIE-ekancelaria.md`, `stan-wykonania-20260902.md`, propozycje z 04.09 (`00-SPIS.md`, `20260904-*.txt`), `twierdzenia-prawne-tresci-miejskich-20260904.md` |

Źródła aplikacji (Next.js 16, App Router, standalone): `/srv/danaco/e-kancelaria/budowa/e-kancelaria/`
(`src/app/**`, `src/data/**` — m.in. `przepisy.ts`, `cities`, `topics`, `porady`, `sitemap.ts`,
`next.config.ts`, `src/middleware.ts`). Uwaga: AGENTS.md — ta wersja Next.js ma zmiany łamiące,
dokumentacja w `node_modules/next/dist/docs/`. Vhost nginx: `/etc/nginx/sites-available/e-kancelaria`.

## Dane z Google Search Console (zrzuty Operatora, stan 04.09.2026)

- **„Strona wykryta – obecnie niezindeksowana”: 75 adresów.** Wykres: 4 (12.06) → 2 (13.06–03.07)
  → brak danych → **75 od 29.08.2026**. Kolumna „Ostatnie zindeksowanie”: „Nie dotyczy” dla wszystkich
  (Google nigdy ich nie pobrał). Weryfikacja poprawki: start 30.05.2026, „zakończona bez błędów”
  05.09.2026. Skład: 73 adresy strefy `/przepisy` (hub + 6 kodeksów + 66 artykułów = cały segment
  mapy 4) oraz `/dla-mediow` i `/miasta/gdansk`.
- **„Strona zeskanowana, ale jeszcze nie zindeksowana”: 7 adresów** (wcześniej 8, spadek ok. 20.08):
  `/rozwod/katowice` (ost. skan 5.07), `/prawo-pracy/warszawa` (1.07), `/porady/alimenty-jak-uzyskac`
  (28.06), `/porady/rozwod-krok-po-kroku` (27.06), `/spadki/poznan` (26.06), `/windykacja/gdynia` (12.06),
  `/rozwod/wroclaw` (12.05). Weryfikacja rozpoczęta 07.09.2026.
- Historia (PRZEKAZANIE-SESJI.md): 28.08.2026 — 156 zindeksowanych, 32 niezindeksowane; w tym 16
  zasobów `?dpl=` po Vercelu (dziś 410), 4 warianty protokołu/www, 2 formularze noindex, korzeń `api.`.
- Brak dostępu API do GSC z serwera — tylko zrzuty ekranu.

## Kluczowe pomiary

- Wszystkie 243 adresy mapy → 200, `index, follow`, canonical = adres własny, 1×H1, brak
  duplikatów title/description. Strefa przepisów weszła do źródeł 02.09.2026 (commit `b3c76ab`),
  w mapie od tamtej pory (segment 4, 73 adresy).
- **Popyt na indeksowanie znikomy:** zweryfikowany Googlebot — 287 żądań w 8 dni (≈36/dobę),
  z czego 109 na `/_next/*`, 53 na `robots.txt` (18%), 9 na `sitemap-index.xml`. Strefa `/przepisy`:
  wyłącznie hub `/przepisy` (4 razy); **żadna strona kodeksu ani artykułu nie została pobrana**.
  Z 7 stron „zeskanowanych” pobrana tylko `/rozwod/katowice` (1×); `/dla-mediow`, `/miasta/gdansk` po 1×.
  Czas odpowiedzi dla Googlebota: mediana 4 ms, p95 22 ms, brak 429 i 5xx.
- **Architektura strefy przepisów:** 45 z 73 adresów ma dokładnie 1 link wchodzący (z huba kodeksu);
  45 artykułów leży na głębokości 3 kliknięć od strony głównej; strona główna i nawigacja linkują tylko
  `/przepisy` i `/przepisy/szukaj` (ta ostatnia zablokowana w robots.txt i wymaga konta).
  Artykuł nie linkuje do innych artykułów, porad ani usług (tylko okruszki i CTA `/zgloszenie`).
- **Treść stron artykułów:** 68–286 słów w `<main>` (mediana ≈120), z czego ok. 50 to szablon
  (okruszki, CTA, zastrzeżenie); przy ~84 kB HTML i 17 skryptach. Tekst przepisu = treść dostępna
  identycznie w ISAP/Lex/LexLege/Arslege i setkach serwisów. Brak komentarza, orzecznictwa, FAQ,
  powiązanych porad. Title np. „Art. 118 Kodeksu cywilnego | e-kancelaria.app”, description szablonowe.
  JSON-LD `Legislation` + globalne `LegalService/Organization/WebSite`. `dynamic = force-dynamic`.
- **Mapa witryny:** każdy `<lastmod>` = 2026-09-04 (stała `DATA_STANU`) we wszystkich 243 adresach —
  sygnał bez wartości dla Google. `robots.txt` deklaruje indeks map i dodatkowo 5 segmentów.
  `/sitemap.xml` → 301 do `/sitemap-index.xml`.
- **Segment 3 (usługi miasto×temat): 105 stron** o szablonowej budowie, 874–1268 słów, 7 tematów ×
  15 miast; **huby tematów `/rozwod`, `/spadki`, `/windykacja`, `/prawo-pracy`, … zwracają 404**
  (brak `src/app/[topic]/page.tsx`), a strony miejskie nie mają rodzica w hierarchii URL.
- 20 tytułów stron usług >60 znaków (do 65; `/instytucje` 73). `og:image` brak na `/zgloszenie`, `/instytucje`.
- Linkowane wewnętrznie, ale poza mapą: `/zagadnienia`, `/linie`, `/komentarze`, `/klauzule`,
  `/repozytorium/*`, `/instytucje/jednostka/*` (sprawdzić status i robots).
- Wydajność serwera: TTFB 15–50 ms; HTML mediana 149 kB, 17–20 skryptów na stronę.
- Nagłówki: HSTS preload, CSP, X-Frame-Options, HTML `Cache-Control: max-age=0, must-revalidate`,
  `http→https` 301, `www→bez www` 301, ukośnik końcowy → 308, nieistniejący artykuł → 404.
- Treści handlowe: wcześniej zdjęte liczby bez pokrycia („5000+ spraw”, „4.9★”); nadal otwarta sprawa
  5 opinii „klientów” z inicjałami (`src/data/social-proof.ts`) bez żadnej realnej płatności —
  ryzyko E-E-A-T/YMYL i prawne. Autor treści YMYL: „Zespół e-kancelaria.app” (bez osoby z uprawnieniami).
- Domena `.app` młoda; serwis wcześniej na Vercelu (adresy `?dpl=`), od 29.07.2026 na własnym serwerze.
- **Uzupełnienie z 10.09 (po starcie agentów specjalistycznych):**
  - `src/app/layout.tsx:66` ustawia globalnie `alternates.canonical = https://e-kancelaria.app`.
    Każda strona bez własnego canonical dziedziczy canonical strony głównej — dotyczy m.in. stron 404
    (`/rozwod` → 404 z canonical na stronę główną) i `/zagadnienia` (noindex). Strony z mapy mają własny.
  - Strona 404 (`/rozwod`, `/spadki`) wysyła **dwa** znaczniki `meta robots` (`noindex` i `noindex, follow`).
  - `/instytucje/jednostka/<id>` — `index, follow`, własny canonical, **poza mapą**, przestrzeń adresów
    otwarta po identyfikatorze z bazy (linkowane 28 z `/instytucje`); treść: dane teleadresowe sądów.
  - `/zagadnienia`, `/linie`, `/komentarze`, `/klauzule`, `/repozytorium/*` → 200 `noindex, nofollow`,
    a linkowane z nawigacji/stopki; `/przepisy/szukaj` → `noindex, follow` i Disallow w robots.txt.
  - Rozjazd dat 29.08 vs 02.09: strefa `/przepisy` jest w każdym wydaniu od `2026-09-04-*`
    (`/srv/_e-kancelaria-stare-20260907/releases`), nie ma jej w `live`/`prev` z 29.07; commit źródłowy
    `b3c76ab` z 02.09.2026 16:10 UTC. Wydania z 02–03.09 nie zachowały się.
  - **Ruch z wyszukiwarek (dzienniki nginx 02–10.09, bez botów):** 82 wejścia na strony HTML
    z refererem Google/Bing/DuckDuckGo, **57 unikalnych adresów IP w 9 dni** (≈6/dobę); strony docelowe:
    `/` (22), `/porady/wezwanie-do-zaplaty-parking-market` (11), pojedyncze strony usług i prawne.
    Żadne wejście organiczne na `/przepisy/*`. Google Ads: 379 unikalnych kliknięć `gclid`, z czego
    322 w dniu 04.09 i 62 w 05.09, potem 0–3 dziennie; 96% ląduje na `/`. Pliki:
    `surowe/ruch-organiczny-podsumowanie.txt`, `surowe/ruch-ads-podsumowanie.txt`, `surowe/ruch-organiczny.log`.
  - Referer spam w dziennikach (np. `onokabeh.com`, `videobetgame.com`, `raidengame.com`) — bez wpływu na
    ranking, zaśmieca statystyki.
  - Certyfikat Let's Encrypt ważny do 26.10.2026, `certbot.timer` aktywny.
  - PageSpeed Insights API bez klucza: dzienny limit wyczerpany (429) — dane terenowe CrUX niedostępne
    tą drogą. Pomiar laboratoryjny Lighthouse 12 (mobile, lokalny Chromium) dla `/`,
    `/przepisy/kodeks-cywilny/art-118`, `/rozwod/katowice`: `surowe/lighthouse/podsumowanie.txt`
    (pomiar z serwera danaco-web, więc sieć jest optymistyczna względem użytkownika w Polsce).
    Strona główna (mobile, lab): Performance 0,85, SEO 1,0, Accessibility 0,93, Best Practices 0,93;
    FCP 1,5 s, **LCP 4,2 s** (element LCP: tło sekcji hero `main > section.relative > div.absolute`),
    TBT 120 ms, CLS 0, TTI 6,0 s, waga 961 KiB, nieużywany JS ≈172 KiB, DOM 1 886 elementów;
    błędy: `color-contrast` (69 elementów), `target-size`, błędy w konsoli (`errors-in-console`, `inspector-issues`).
    `/przepisy/kodeks-cywilny/art-118`: Performance 0,90, LCP 3,2 s, TBT 210 ms, waga 827 KiB, nieużywany JS ≈190 KiB.
    `/rozwod/katowice`: Performance 0,92, LCP 3,0 s (element LCP: H1), TBT 170 ms, waga 836 KiB, nieużywany JS ≈191 KiB.
    Największy nieużywany skrypt: `gtag/js?id=AW-18428421445` (164 kB, 42% nieużyte).
  - **CSP blokuje pomiar Google Ads:** przeglądarka odrzuca żądanie tagu do
    `https://pagead2.googlesyndication.com/ccm/collect?…tid=AW-18428421445&en=page_view` — domeny nie ma
    w `connect-src` (`next.config.ts:85`; są `googleadservices.com`, `googleads.g.doubleclick.net`, `google.com`).
  - Potwierdzone w źródłach: katalog `src/app/[topic]/` zawiera wyłącznie `[miasto]/` — brak `page.tsx`
    huba tematu, stąd 404 na `/rozwod`, `/spadki` itd. Tematy (`src/data/topics.ts`, 7): `rozwod`,
    `nakaz-zaplaty`, `alimenty`, `windykacja`, `prawo-pracy`, `spadki`, `pisma-procesowe`; miasta
    (`src/data/cities.ts`): 15 → 105 stron segmentu 3.
    Skutek: część zdarzeń tagu konwersji Ads nie dociera (wpływ na optymalizację kampanii, nie na SEO).
- **Uzgodnienie dla QA (wiążące przy rozbieżnościach):** agenci 1 i 4 pracowali bez uprawnień do
  dzienników nginx i przy wyczerpanym limicie PSI, dlatego piszą o braku Lighthouse i refererów.
  Pomiary te istnieją i mają pierwszeństwo przed szacunkami: Lighthouse lab (LCP 4,2 / 3,2 / 3,0 s,
  CLS 0, TBT 120–210 ms — wyżej) zastępuje szacunek CWV z T-08; odsyłacze z pełnych dzienników
  02–10.09 (`surowe/ruch-organiczny-podsumowanie.txt`) pokazują wyłącznie wyszukiwarki, `ads.google.com`
  i spam — **ani jednej wizyty z linku na zewnętrznej stronie merytorycznej**, co potwierdza wniosek
  agenta 4 o profilu „0–kilka domen”. Domena zarejestrowana 10.04.2026 (RDAP, raport agenta 4).
- Brak danych o profilu linków (brak Ahrefs/Majestic/GSC Links w pakiecie) — analiza off-page
  wymaga pozyskania danych z publicznych źródeł albo eksportu „Linki” z GSC przez Operatora.
