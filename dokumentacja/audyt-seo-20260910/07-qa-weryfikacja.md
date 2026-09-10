---
name: ekancelaria-audyt-seo-qa-weryfikacja-20260910
description: >-
  Weryfikacja QA raportów pięciu agentów audytu SEO e-kancelaria.app (02–06): kontrola dowodów
  w danych surowych i kodzie, sprzeczności i korekty, zgodność z wytycznymi Google, scalona
  lista problemów P1–P4 bez powtórzeń, luki w analizie.
date: 10.09.2026
status: raport audytowy — wyłącznie odczyt; żadnych zmian na produkcji ani w źródłach
---

# Weryfikacja QA audytu SEO e-kancelaria.app (10.09.2026)

## 1. Werdykt

Diagnoza główna agentów jest **poprawna i spójna**. Blokady technicznej nie ma. Indeksację ogranicza
niski popyt Google na pobieranie (≈ 4,5 strony HTML na dobę). Za nim stoją treść bez wartości dodanej
(strefa `/przepisy`), szablonowość 105 stron miasto×temat, słabe spięcie linkami, brak sygnałów
zaufania YMYL i brak linków zewnętrznych.

Wyrywkowa kontrola 22 twierdzeń (§ 3) potwierdziła 16 z nich, 3 obaliła, a w 3 skorygowała
liczby (zaniżone lub zawyżone). Najważniejsze korekty:

1. **Googlebot nie odpytywał hubów `/rozwod`, `/spadki`, `/nakaz-zaplaty`.** O-07, K-04 i QW-1
   podają „3×, 4×, 3× → 404”. W rzeczywistości `googlebot-zweryfikowany-podsumowanie.txt` liczy
   **pierwszy segment ścieżki**, czyli pobrania `/rozwod/katowice`, `/spadki/lublin` itd. Dziennik ma
   **0 żądań huba** i łącznie 3 odpowiedzi 404 (1× chunk JS, 2× `/logo.png`).
2. **Blok „Przepisy w tej sprawie” linkuje do artykułów, nie do kodeksów** (G-07 twierdzi odwrotnie).
   Dowód: `src/app/[topic]/[miasto]/page.tsx:441-442` (`href=/przepisy/${p.akt}/art-${p.numer}`);
   21 artykułów ma po 16 linków wchodzących.
3. **CWV:** pomiar Lighthouse (pakiet 01) obala hipotezę T-08, że elementem LCP podstron jest tło
   `SubpageHero`. Na `/rozwod/katowice` elementem LCP jest H1, a na art. 118 blok tekstu. Faza
   „Load Delay” wynosi 0 ms, a **„Render Delay” 2,4–2,6 s**, więc preload tła nic nie da.
4. **Ruch organiczny jest zawyżony:** 18 z 82 „wejść z wyszukiwarek” pochodzi od skanera
   `190.102.106.158` (09.09, `/.git/HEAD`, `nonexistent-*.php`, podrobiony referer DuckDuckGo/Bing).
   Realnie jest ≈ 62 wejść od 55–56 adresów IP w 9 dni. Udział strony głównej wynosi 18/62 ≈ 29%,
   a poradnika o parkingu 11/62 ≈ 18%.
5. **„HowTo zdjęte — potwierdzone” (Agent 3, § 4) jest nieprawdą:** `HowTo` nadal jest w
   `src/app/porady/sprawa-spadkowa-polsko-niemiecka-2026/page.tsx:123`.
6. **Tytuły > 60 znaków: 31, nie 20.** Pakiet i Agent 3 powtórzyli listę z `analiza-struktury.txt`,
   która pomija 6 artykułów KPA i 3 KRO. Poprawną liczbę 31 podaje T-15 (przeliczenie `strony.json`).

Priorytety agentów zostały ujednolicone. Objawy (K-01, L-01, G-05) nie są osobnymi zadaniami. Ryzyka
bez zmierzonego incydentu (T-02, L-05) mają P2, a nie „krytyczną”.

## 2. Metoda weryfikacji

| Źródło | Użycie |
|---|---|
| Raporty `02`–`06` (w całości), pakiet `01` | inwentarz 78 ustaleń (T-01…T-17, G-01…G-17, O-01…O-19, L-01…L-13, K-01…K-12) |
| `surowe/googlebot-zweryfikowany.log` | ponowne zliczenie pobrań HTML, hubów, `sitemap/4.xml`, 404 |
| `surowe/pelny-crawl/strony.json` | przeliczenie tytułów, słów w `<main>`, linków wchodzących (skrypt Python) |
| `surowe/ruch-organiczny.log` | podział wejść z wyszukiwarek według IP i ścieżek |
| `surowe/lighthouse/*.json` | element LCP i fazy LCP (TTFB / Load Delay / Load Time / Render Delay) |
| `surowe/crawl/html/*art-480*`, `*art-491*` | treść stron uchylonych przepisów |
| Źródła `budowa/e-kancelaria` (commit `b1c4369`) | ścieżka:linia dla twierdzeń o kodzie |
| `node_modules/next/dist/docs/01-app/02-guides/caching-without-cache-components.md` | semantyka `force-dynamic` |
| 3 żądania do `api.e-kancelaria.app` (UA `e-kancelaria-audyt-qa/1.0`, odstęp 1,2 s) | stan indeksowalności subdomeny API (luka z historii GSC) |

Do `e-kancelaria.app` nie wysłano żadnego żądania; wszystkie dane witryny pochodzą z pakietu.

## 3. Weryfikacja kluczowych twierdzeń

| # | Twierdzenie (agent) | Kontrola | Wynik |
|---|---|---|---|
| 1 | `force-dynamic` + `notFound()` przy każdej awarii mostu (T-02) | `page.tsx:16` `dynamic = "force-dynamic"`; `:59` `if (!art \|\| !art.znaleziono) notFound()`; `lib/przepisy.ts:15-30` `wolaj()` zwraca `null` przy `!res.ok`, wyjątku i timeoucie 9 s; dok. Next: `force-dynamic` ≡ `fetch` `no-store`/`revalidate: 0` | **potwierdzone** (ryzyko, nie incydent — Googlebot nie pobrał żadnego artykułu, więc 404 z tej przyczyny nie wystąpiło w dzienniku) |
| 2 | 0 pobrań kodeksów i artykułów; hub `/przepisy` 3× + 4× `?_rsc=` (T-01, G-01) | grep dziennika | **potwierdzone** |
| 3 | `sitemap/4.xml` pobrana pierwszy raz 03.09 11:40:05 UTC, potem 04.09 i 06.09 (G-02) | grep dziennika | **potwierdzone** |
| 4 | `/dla-mediow` i `/miasta/gdansk` pobrane 07.09 06:01 i 06:25 (G-08) | grep dziennika | **potwierdzone** |
| 5 | Z 7 stron „zeskanowanych” pobrana tylko `/rozwod/katowice` (G-04) | dziennik, sekcja LISTA7 | **potwierdzone** |
| 6 | 36 pobrań HTML, 22 unikalne (G-05) | przeliczenie: 36 pobrań, **23** unikalne | potwierdzone (drobna różnica) |
| 7 | Brak `src/app/[topic]/page.tsx` (T-03) | `ls src/app/[topic]/` → tylko `[miasto]` | **potwierdzone** |
| 8 | Googlebot pytał o `/rozwod` 3×, `/spadki` 4×, `/nakaz-zaplaty` 3× i dostał 404 (O-07, K-04, QW-1) | `grep -cE '"GET /(rozwod\|spadki\|…)[ ?]'` → **0**; liczby z podsumowania to prefiksy (`/spadki/lublin` 2×, `/spadki/gdansk`, `/spadki/szczecin` …) | **obalone** |
| 9 | Blok „Przepisy w tej sprawie” linkuje do kodeksów (G-07) | `[topic]/[miasto]/page.tsx:441-442` → artykuły; `strony.json`: 21 artykułów z IN = 16 | **obalone** |
| 10 | `DATA_STANU` = lastmod 239/243 (T-04, G-06) | `data-stanu.ts:11`, `sitemap.ts:53` `const now = DATA_STANU` | **potwierdzone** |
| 11 | Canonical korzenia w layoucie (T-09) | `layout.tsx:63-64` (pakiet podaje `:66`) | potwierdzone (linia skorygowana) |
| 12 | Art. 480 i 491 KPC „Uchylony” na liście indeksu; art. 480 linkowany 15× jako „sprzeciw od nakazu zapłaty” (O-02) | `przepisy.ts:28`; `przepisy-tematu.ts:32`; HTML: „Art. 480 Uchylony (uchylony)”, JSON-LD `name: "Uchylony"`; `strony.json` art-480 IN = 16 | **potwierdzone** |
| 13 | 5 opinii z 5 gwiazdkami (O-10, L-08) | `social-proof.ts:3-33` | **potwierdzone** |
| 14 | Legal Atlas: „realistic placeholder” oferowany jako „gotowe do cytowania” (L-05) | `legal-atlas.ts:5`; `dla-mediow/page.tsx:78`, `:114`, `:348` | **potwierdzone** |
| 15 | Pro bono „ruszy w II kwartale 2026”, „Pierwszy model 1-for-1” (L-07) | `pro-bono/page.tsx:139`, `:478`, `:112` | **potwierdzone** |
| 16 | Poradniki nie linkują do `/przepisy` (K-06) | `grep -rl '/przepisy' src/app/porady/` → 0 plików | **potwierdzone** |
| 17 | „Ostatnia aktualizacja” = `new Date()` (O-12) | `[topic]/[miasto]/page.tsx:229`; `:215` `datePublished` stałe; `:216` `dateModified: DATA_STANU` | **potwierdzone** |
| 18 | `LegalService` w layoucie, `Organization` bez `sameAs` (T-05, L-04) | `layout.tsx:88-90`, `:168`; brak `sameAs` | **potwierdzone** |
| 19 | 31 tytułów > 60 znaków (T-15) vs 20 (pakiet, O-13) | `strony.json`: **31** (w tym 6 KPA 64–66, 3 KRO 61, `/instytucje` 73) | T-15 **poprawne**; pakiet/O-13 **zaniżone** |
| 20 | Mediana słów w `<main>` artykułu ≈ 120 (pakiet, O-01) / 128 (G-10) / zakres 68–477 (K §4.3) | 66 artykułów: min 68, **mediana 128**, maks 1429 (art. 115 KK); cały segment 4: mediana 123 | G-10 poprawne; zakres K błędny |
| 21 | Szacunek CWV: LCP podstron opóźnia tło bez preloadu (T-08) | Lighthouse: LCP `/rozwod/katowice` = `h1`, art. 118 = `div.rounded-2xl`; Load Delay 0 ms, Render Delay 2 402 / 2 552 ms; strona główna: tło z preloadem, Render Delay 2 732 ms | **obalone** (mechanizm), wartości zastąpione pomiarem |
| 22 | 82 wejścia z wyszukiwarek, 57 IP (pakiet, K-01, K-08) | 18 wpisów od `190.102.106.158` (skaner, 09.09); bez niego 64 wpisy / 56 IP, w tym 2 śmieciowe (`/_rNd9xZ7kL3`, `/sitemap.xml`) | **zawyżone** o ≈ 25% |

Dodatkowo sprawdzono lukę z historii GSC („korzeń subdomeny `api.` niezindeksowany”,
`PRZEKAZANIE-SESJI.md:48,209`): `https://api.e-kancelaria.app/` → 200 `application/json`,
`X-Robots-Tag: noindex, nofollow, noarchive`, a robots.txt nie blokuje pobierania. **Stan poprawny,
bez działań.**

## 4. Sprzeczności, błędy logiczne i korekty

| # | Dotyczy | Sprzeczność / błąd | Rozstrzygnięcie QA |
|---|---|---|---|
| S-1 | L-02 | przyjmuje „75 od 29.08” jako fakt | G-02 wykazuje, że to niemożliwe (strefa od 02.09 16:02 UTC, mapa pobrana 03.09). Obowiązuje wersja G-02: strefa czeka w kolejce **od 7 dni**, a nie 13 |
| S-2 | O-07, K-04, QW-1 | „Googlebot 10× dostał 404 na hubach” | obalone (§ 3 #8). Brak hubów nadal jest problemem (P-07), ale bez tego dowodu. Hub nie jest adresem „zarezerwowanym przez Googlebota” (K § 8.1) |
| S-3 | G-07 | blok usług linkuje do kodeksów | obalone (§ 3 #9). Problem polega na tym, że 45 artykułów ma 1 link, a poradniki i artykuły nie linkują w poprzek |
| S-4 | pakiet 01, O-13, O § 4 | 20 tytułów > 60; „0 tytułów > 66” | 31 tytułów > 60; `/instytucje` ma 73, KPA 64–66 |
| S-5 | pakiet 01, O-01, G-10, K § 4.3 | mediana 120 / 128 / zakres 68–477 | mediana 128 (66 artykułów), zakres 68–1429 |
| S-6 | G-04 vs O-06 | „podobieństwo 74%” wobec „Jaccard 0,45–0,50 / 53–58% wspólnych shingli” | to różne miary. Metoda 74% w `PROWADZENIE-ekancelaria.md:162` jest nieopisana, a O-06 opisuje metodę i ją odtwarza. Wiążące: O-06 |
| S-7 | T-08, G-11 | szacunek CWV; „brak danych CWV” | pomiar lab istnieje (pakiet 01, wiążące): LCP 4,2 / 3,2 / 3,0 s, CLS 0, TBT 120–210 ms. Wąskim gardłem jest Render Delay, a nie pobieranie obrazu. Pole terenowe (CrUX) nadal nieznane |
| S-8 | L-10, L § 3 | „refererów nie odczytano” | pakiet 01 ma zestawienie odsyłaczy (wiążące). Wniosek „0 wizyt z linków merytorycznych” wzmacnia L-01. Dane trzeba jednak **oczyścić ze skanerów** (§ 3 #22) |
| S-9 | K-01, K-08, K § 7 | 27% ruchu na `/`, 13% na parking, ≈ 270 wejść/mies. | po odsianiu skanera: ≈ 29% / ≈ 18%, ekstrapolacja ≈ 205 wejść/mies. [S]. Wniosek jakościowy bez zmian |
| S-10 | O § 4 | „HowTo zdjęte — potwierdzone” | `HowTo` jest w `porady/sprawa-spadkowa-polsko-niemiecka-2026/page.tsx:123`. Wyniki HowTo Google wycofał (2023), więc szkody nie ma, ale do usunięcia (P-15) |
| S-11 | G § 1.4 vs O-06 vs K-03 | „nie robić masowego `noindex` miasto×temat” wobec „`noindex` stron poniżej progu” wobec „`noindex`/scalenie po 90 dniach” | stanowiska są zgodne co do zasady: **żadnego masowego `noindex` teraz**. Najpierw przebudowa szablonu, potem bramka jakości dla każdej strony osobno (próg O-06) i bramka danych (brak wyświetleń po 90 dniach, K-03). Scalenie przez 301 do huba albo strony miasta, `noindex` tylko tam, gdzie strona ma zostać dla użytkownika |
| S-12 | T-07 | `rel="nofollow"` na linkach wewnętrznych do `/przepisy/szukaj` i `/zaloguj` | nofollow wewnętrzny nie steruje przepływem wagi. Zalecenie: zmienić cel (link do `/przepisy`), a `/zaloguj` zostawić (2 pobrania/8 dni to koszt pomijalny; `noindex` wystarcza) |
| S-13 | T-01 | „mapa z dużym udziałem niepobieranych adresów obniża zaufanie do mapy” | nieudokumentowane przez Google (udokumentowana jest tylko wiarygodność `lastmod`). Traktować jako hipotezę. Argument za zawężeniem segmentu 4 to jakość treści (P-01), nie „zaufanie do mapy” |
| S-14 | L § 8.1 mies. 5 | widżet „z linkiem atrybucyjnym (markowym)” | wytyczne Google o spamie wymieniają linki w widżetach rozprowadzanych na wielu witrynach jako schemat linków. Link w widżecie tylko `rel="nofollow"` (lub bez linku), a naturalne linki mają pochodzić z treści |
| S-15 | K-07, K § 9 fala 5, M-1 | ≈ 30 nowych szprych w 3 mies., 40–60 w roku | przy platformie AI i YMYL grozi to oceną jako *scaled content abuse*. Tempo trzeba uzależnić od recenzji prawnika i od indeksacji poprzedniej fali (P-18). Liczby to górny limit, nie cel |
| S-16 | O-06, O § 12–13 | progi „≥ 60% treści własnej”, „Jaccard ≤ 0,25”, „700–1500 słów”, „≥ 600 słów” | to wewnętrzne heurystyki kontroli wydania, nie normy Google (liczba słów nie jest czynnikiem rankingu). Zostają jako bramka QA, bez obietnicy indeksacji |
| S-17 | O-01 vs G-10, G-09 vs T-03/O-07/K-04, L-01, K-01, L-05 | rozbieżne krytyczności | ujednolicone w § 6 według jednej skali. Objawy (K-01 zerowa widoczność, L-01 brak linków, G-05 popyt) scalono z przyczynami |
| S-18 | T-02 | „krytyczność wysoka” przy braku zmierzonego incydentu | P2: mechanizm potwierdzony w kodzie, a szkoda pojawi się dopiero wtedy, gdy artykuły zaczną być pobierane (po P-08) — trzeba to naprawić wcześniej |
| S-19 | O-10 | kwalifikacja prawna „art. 7 UPNPR” | kwalifikacja nieprzesądzona; zapis „do potwierdzenia przez prawnika” zostaje. Działanie SEO (usunięcie) nie zależy od kwalifikacji |
| S-20 | G-05 | „pełny przegląd ≥ 54 dni” | szacunek liniowy (243/4,5) bez ponownych odwiedzin i bez wzrostu popytu. Traktować jako rząd wielkości |

## 5. Zgodność rekomendacji z wytycznymi Google

| Rekomendacja agentów | Ocena QA |
|---|---|
| Usunąć `changefreq`/`priority`, `lastmod` z realnej zmiany dla każdego adresu (T-04, G-06) | zgodne: Google ignoruje `changefreq`/`priority` i używa `lastmod` tylko wtedy, gdy jest konsekwentnie dokładny |
| Nie używać Indexing API, nie pingować map, nie podbijać `lastmod` (G § 1.4) | zgodne: Indexing API tylko dla `JobPosting`/`BroadcastEvent`, a punkt ping map wyłączono w 2023 r. |
| „Poproś o zindeksowanie” tylko pojedynczo po realnej zmianie (G-04, K-11) | zgodne |
| Nie blokować `/_next/` (T, G) | zgodne: zasoby są potrzebne do renderowania |
| `FAQPage` bez oczekiwania wyników rozszerzonych (O-14, K § 9) | zgodne: od 08.2023 FAQ w wynikach tylko dla autorytatywnych serwisów rządowych i medycznych. FAQ zostaje jako treść dla użytkownika |
| Brak HowTo (O § 4) | zgodne z kierunkiem, ale wdrożenie niepełne (S-10) |
| Usunąć `SearchAction` (T-05) | zgodne: pole wyszukiwania w linkach do podstron wycofano (11.2024) |
| `LegalService` tylko z realną lokalizacją; GBP tylko przy obsłudze pod adresem (T-05, L-04, K-03) | zgodne z wytycznymi GBP i danych `LocalBusiness` |
| `legislationDate` = data uchwalenia, `legislationLegalForce` (T-06) | zgodne ze schema.org. Google nie ma wyniku rozszerzonego dla `Legislation`, więc zysk dotyczy poprawności encji, a nie wyglądu w SERP |
| Linki sponsorowane `rel="sponsored"`, bez kupowania i wymiany linków, bez sieci siostrzanych ze stopkowymi linkami (L-13, L § 8.3) | zgodne |
| Widżet z linkiem markowym (L § 8.1) | **korekta** (S-14) |
| Wewnętrzny `nofollow` (T-07) | **korekta** (S-12) |
| Masowa produkcja szprych (K-07, fala 5) | **ograniczenie** (S-15): *scaled content abuse*, *site reputation* i YMYL wymagają recenzji prawnika i unikalnej wartości (pismo, kalkulator, orzecznictwo z bazy) |
| Strony miasto×temat jako szablon „dane miasta” (stan) | ryzyko *doorway pages* / *scaled content* — P-06. Rekomendacje O-06 i K-03 (treść lokalna albo scalenie) są zgodne z wytycznymi |
| Kalkulatory, raporty danych, digital PR (L-09, L § 9) | zgodne: zasoby „zasługujące na link”. Warunek wstępny: rzetelność danych (L-05) |
| Informacja o udziale AI i recenzent (O § 11) | zgodne z wytycznymi Google o treściach tworzonych z pomocą AI (liczy się jakość i przejrzystość „kto / jak / dlaczego”) |

## 6. Scalona lista problemów

**Skala priorytetu:**

- **P1 — krytyczny:** blokuje indeksację dużej części witryny albo tworzy ryzyko jakości lub zaufania
  całej domeny YMYL (także prawne), albo ma twardy termin.
- **P2 — wysoki:** istotnie ogranicza indeksację lub ranking albo blokuje dalsze prace.
- **P3 — średni:** osłabia sygnały i efektywność.
- **P4 — niski:** higiena i ryzyko przyszłe.

### 6.1. Tabela zbiorcza

| ID | Problem | Priorytet | Źródła (ID agentów) |
|---|---|---|---|
| P-01 | Strefa `/przepisy`: 66 artykułów to goły tekst ustawy; 73 adresy (30% mapy) wykryte, niepobrane | **P1** | O-01, G-10, K-05, G-01, T-01 (treść), O-17 (przepisy), O-19 |
| P-02 | Błędy merytoryczne w strefie przepisów: uchylone art. 480/491 KPC w indeksie i linkowane 15× jako „sprzeciw”; art. 18³ᵃ KP jako „183a”; spłaszczone indeksy; literówka; data aktu | **P1** | O-02, O-04, T-06 (data) |
| P-03 | Poradnik alimentacyjny podaje próg 1665 zł jako obowiązujący (do 30.09 jest 1209 zł) | **P1** | O-11, K-11 |
| P-04 | Fikcyjne opinie „klientów” z 5 gwiazdkami na stronie głównej | **P1** | O-10, L-08, K-10, G-04 (część) |
| P-05 | E-E-A-T: brak autora lub recenzenta z uprawnieniami; deklaracje bez pokrycia („zespół prawników”, „Cytujemy źródła — zawsze”) | **P1** | O-09, L-08, K-10, K-02 |
| P-06 | 105 stron miasto×temat to szablon (53–58% treści wspólnej dla 15 stron tematu); 5 z 7 „zeskanowanych — niezindeksowanych” | **P1** | O-06, G-04, K-03, O-17 (miasta) |
| P-07 | Brak 7 hubów tematów (404) i sprzeczne okruszki (widok ≠ JSON-LD) | **P2** | T-03, G-09, O-07, K-04 |
| P-08 | Linkowanie wewnętrzne: 45 artykułów z 1 linkiem, poradniki ↛ przepisy (0/15), przepis ↛ poradnik, 5 poradników bez klastra | **P2** | T-01 (linki), G-07, O-05, K-06, O-15 (klastry) |
| P-09 | Chwilowa awaria mostu LEX → twarde 404 na adresie z mapy; `force-dynamic` wyłącza cache, ETag i 304 | **P2** | T-02, T-17 (ETag) |
| P-10 | `/dla-mediow`, Legal Atlas i pro bono: szacunki oferowane jako dane do cytowania, obietnice bez pokrycia, niespójne fakty | **P2** | L-05, L-06, L-07, L-11, O-18, O-09 (część) |
| P-11 | Popyt na indeksowanie ≈ 4,5 strony HTML/dobę; bramka nurtu D mierzy GSC, choć strefa nie jest pobierana | **P2** | G-05, G-15, L-02, K-01 |
| P-12 | Braki pomiarowe: GSC tylko ze zrzutów, dziennik 7 dni bez `$host`, sondy z UA Googlebota, ruch organiczny zanieczyszczony skanerami | **P2** | G-02, G-03, G-08, G-14, G-16 (GSC), L-10, K-12, G-11 (część) |
| P-13 | Brak profilu linków zewnętrznych i zasobów, do których się linkuje | **P2** | L-01, L-09, K-07 (narzędzia), K § 10 M-4 |
| P-14 | Daty bez wartości: `lastmod` stały dla 239/243, „Ostatnia aktualizacja” = `new Date()`, `datePublished` wspólne | **P3** | T-04, G-06, O-12 |
| P-15 | Dane strukturalne: globalny `LegalService`, brak `@id`, 2× `Service` + `Article` na stronach usług, niepełny `Legislation`, brak `BreadcrumbList` w strefie przepisów, resztkowe `HowTo` | **P3** | T-05, T-06, O-14 |
| P-16 | Metadane: title/H1 przepisów bez tematu; 31 tytułów > 60; H1 strony głównej ≈ 130 znaków; brak `og:image` (2) | **P3** | O-03, O-13, T-15 |
| P-17 | Kanibalizacja intencji: poradnik, 15 stron miejskich i strona główna na tę samą frazę | **P3** | O-08 |
| P-18 | Luki w mapie fraz i plan treści (długi ogon, klastry konsumenckie i drogowe) — z ryzykiem *scaled content* | **P3** | K-07, O-16, K-02, K-08 |
| P-19 | Linki sitewide i z treści do adresów zablokowanych lub `noindex` (`/przepisy/szukaj` 242 + 105 anchorów, zbiory `noindex, nofollow` z `/przepisy`), `/mapa-strony` `noindex` | **P3** | T-07, O-05 (część), O-15 (anchory) |
| P-20 | Wydajność: LCP lab 4,2 s (strona główna), 3,0–3,2 s (podstrony) z dominującym Render Delay; ≈ 170–190 KiB nieużywanego JS; brak RUM | **P3** | T-08, G-11, T-17 (RUM) |
| P-21 | Encja marki: kolizja nazwy „e-kancelaria”, homonim Danaco Group LLC, brak `sameAs`, brak w katalogach legaltech | **P3** | L-03, L-04, L-12, K-09 |
| P-22 | Polityka linków: ryzyko sztucznego profilu (publikacje sponsorowane, sieć siostrzana, widżety) | **P3** | L-13 |
| P-23 | Canonical strony głównej dziedziczony z layoutu (404 i 36 tras); podwójne `meta robots` na 404 | **P4** | T-09 |
| P-24 | `/przepisy/…/ART-118` → 200 (warianty wielkości liter) | **P4** | T-10 |
| P-25 | 404 na chunk JS starego wydania dla WRS; Googlebot-Image 2× 404 na `/logo.png` (brak w źródłach) | **P4** | T-11 |
| P-26 | `/instytucje/jednostka/*` indeksowalne, poza mapą | **P4** | T-12 |
| P-27 | `limit_req` na `/przepisy` bez alarmu 429 dla Googlebota | **P4** | T-13 |
| P-28 | Semantyka HTML: brak `<header>`/`<article>`, h1→h3 na artykułach | **P4** | T-14 |
| P-29 | `robots.txt`: indeks map + 5 segmentów; `X-Powered-By` | **P4** | T-16, G-16 |

### 6.2. Karty problemów P1 i P2

#### P-01 · P1 · Strefa `/przepisy` — treść bez wartości dodanej, 30% mapy poza indeksem

- **Dowód:** GSC: 73 adresy segmentu 4 w „wykryta — niezindeksowana”. Dziennik: 0 pobrań kodeksów
  i artykułów, 3 pobrania mapy `sitemap/4.xml`. `strony.json`: 66 artykułów, mediana 128 słów w
  `<main>`, 15 stron z tekstem przepisu poniżej 30 słów. `page.tsx:73-114`: sam rekord z bazy, bez H2,
  objaśnienia i orzecznictwa. Huby kodeksów mają 103–196 słów.
- **Przyczyna:** strefa zaprojektowana jako okno na bazę LEX (`b3c76ab`), a nie jako treść redakcyjna.
  Tekst ustawy jest identyczny w ISAP, LexLege, Arslege i u konkurentów z komentarzem (K § 4.1).
- **Wpływ:** 30% mapy bez szansy na ruch. Po pobraniu grozi przejście do „zeskanowana —
  niezindeksowana” [S]. Duży udział cienkich stron obciąża ocenę jakości całej domeny YMYL
  (ryzyko, nie pomiar).
- **Uzasadnienie P1:** dotyczy największego pojedynczego bloku mapy, a problem jakości ma zasięg
  całej witryny. Decyzja jest tania (lista w `przepisy.ts`) i odblokowuje P-08 i P-11.
- **Rozwiązanie:** (1) decyzja redakcyjna do 14.09. W indeksie i mapie zostają hub, 6 kodeksów i
  artykuły z treścią własną. Pozostałe dostają `noindex, follow` przez bramkę `czyArtykulIndeksowany`
  (`przepisy.ts:56`) i schodzą z segmentu 4. (2) Szablon wg O § 12: „W skrócie”, objaśnienie,
  „W praktyce”, orzecznictwo z bazy z sygnaturami, powiązania, recenzent, stan prawny. (3) Partie po
  10–20, zaczynając od 21 artykułów z IN = 16. (4) Huby kodeksów: wstęp, spis według działów,
  anchory z tematem.

#### P-02 · P1 · Błędy merytoryczne w przepisach

- **Dowód:** `przepisy.ts:28` zawiera 480 i 491. HTML: „Art. 480 Uchylony (uchylony)”, JSON-LD
  `"name":"Uchylony"`. `przepisy-tematu.ts:32` daje anchor „sprzeciw od nakazu zapłaty” na 15 stronach
  `/nakaz-zaplaty/*`. `/przepisy/kodeks-pracy/art-183a`: title „Art. 183a”, a H1 „Art. 18³ᵃ”. Teksty
  KP: „art. 1511”, „art. 231”, „art. 411”, „art. 291”. Temat art. 922 KC: „Elemety”.
  `legislationDate = wejscie_w_zycie` (1965-01-01).
- **Przyczyna:** ręczna lista bez kontroli statusu jednostki; brak normalizacji `numer_kanon`.
- **Wpływ:** błędne informacje na stronach YMYL i w linkowaniu usług. Użytkownik z nakazem zapłaty
  trafia na pusty przepis.
- **Uzasadnienie P1:** błąd merytoryczny w temacie prawnym to bezpośredni sygnał niskiej rzetelności
  (wytyczne jakości YMYL). Poprawka jest tania.
- **Rozwiązanie:** usunąć 480/491 z `AKTY_PRZEPISOW`. Jednostka uchylona dostaje `noindex, follow`,
  `legislationLegalForce: NotInForce` i wskazanie następcy. Odsyłacz w `przepisy-tematu.ts` zamienić
  na właściwy przepis o sprzeciwie — **dobór potwierdza prawnik** (O-02 wskazuje art. 503 / 480² KPC).
  Segment `art-18-3a` z 301 ze starego adresu. Normalizacja indeksów górnych, słownik poprawek
  tematów, `legislationDate` = data uchwalenia, stan prawny w `legislationDateVersion`. Test w czasie
  budowy: każdy artykuł z listy ma niepusty tekst i status „obowiązuje”. Przy okazji zweryfikować
  sygnaturę precedensu III CZP 45/19 (O § 6).

#### P-03 · P1 · Próg Funduszu Alimentacyjnego — termin 30.09.2026

- **Dowód:** treść `/porady/alimenty-jak-uzyskac` 10.09 („na 2026 r. 1665 zł”);
  `PROWADZENIE-ekancelaria.md:65, :171`. Łatka `20260904-prog-alimentacyjny.patch` niewdrożona
  (`00-SPIS.md`).
- **Wpływ:** nieaktualna kwota na stronie YMYL z listy GSC. Tracona szansa na ruch w oknie zmiany
  01.10 [O].
- **Uzasadnienie P1:** twardy termin i gotowa poprawka.
- **Rozwiązanie:** wdrożyć łatkę przed 30.09 z datami obowiązywania obu progów i polem „stan prawny
  na”. Po 01.10 zaktualizować treść i datę. Jedno zgłoszenie adresu w „Sprawdzaniu adresu URL”.

#### P-04 · P1 · Fikcyjne opinie klientów

- **Dowód:** `src/data/social-proof.ts:3-33` (5 wpisów, `stars: 5`), `SocialProof.tsx:20-60`,
  H2 „Sprawy, które pomogliśmy wygrać”. Brak opłaconej sprawy produkcyjnej
  (`audyt-witryny-20260903.md` § 10.1).
- **Wpływ:** negatywny sygnał zaufania na stronie z największą liczbą linków wewnętrznych (233 z
  treści). Blokuje linki redakcyjne i partnerstwa (L-08). Ryzyko regulacyjne (kwalifikację potwierdza
  prawnik).
- **Uzasadnienie P1:** ryzyko prawne i reputacyjne całej marki; usunięcie kosztuje minuty. Sprawa
  jest otwarta od 03.09, a pomiar pokazuje, że nie wdrożono poprawki.
- **Rozwiązanie:** usunąć blok albo zastąpić go faktami sprawdzalnymi (`/przyklad-analizy`,
  zanonimizowany realny wynik za zgodą). Opinie wprowadzać dopiero z weryfikacją zakupu.

#### P-05 · P1 · E-E-A-T: brak osoby z uprawnieniami, deklaracje bez pokrycia

- **Dowód:** `src/lib/schema.ts:57-60`: autor `Organization` „Zespół e-kancelaria.app” na 15
  poradnikach, 105 stronach miejskich i 4 precedensach. Brak `Person` i `reviewedBy`.
  `o-nas/page.tsx:23` mówi o „zespole prawników i inżynierów”, a `:58` obiecuje „Cytujemy źródła —
  zawsze” przy 0 linkach zewnętrznych w `<main>` poradników. Na frazy rodzinne i spadkowe rankują
  strony podpisane przez imiennych adwokatów (K § 4.1).
- **Wpływ:** w YMYL treść bez osoby odpowiedzialnej przegrywa z kancelariami i wydawnictwami. To
  prawdopodobny składnik decyzji „zeskanowana — niezindeksowana” [O].
- **Uzasadnienie P1:** warunek konieczny dla P-01, P-06 i P-13 — bez recenzenta wzbogacona treść i PR
  nie przyniosą efektu.
- **Rozwiązanie:** recenzent (radca prawny lub adwokat) z numerem wpisu. Strony `/autorzy/<osoba>`
  i `/redakcja` (proces, udział AI, zgłaszanie błędów). `reviewedBy` i `lastReviewed`, widoczne
  „Sprawdził / stan prawny na”, cytowanie ISAP (ELI) i orzeczeń z sygnaturą. Usunąć lub osłabić
  deklaracje bez pokrycia.

#### P-06 · P1 · Szablon 105 stron miasto×temat

- **Dowód:** O-06 (pomiar 141 stron, nazwy miast znormalizowane): Jaccard w temacie mediana 0,45–0,50,
  53–58% shingli wspólnych dla wszystkich 15 stron, treść własna 26–33% (≈ 276–347 słów).
  `[topic]/[miasto]/page.tsx:372-377` zawiera akapit „Koszty są stałe dla całej Polski”, a
  `topics.ts:21-25` zakłada unikalność z nazwy sądu. GSC: 5 z 7 „zeskanowanych — niezindeksowanych” to
  ten typ. Na frazy „adwokat [miasto]” widoczne są wyłącznie lokalne kancelarie i agregatory (K-03).
- **Wpływ:** 43% mapy. Ryzyko oceny jako *doorway* / *scaled content* dla całego wzorca, a to główna
  powierzchnia SEO.
- **Uzasadnienie P1:** ryzyko jakości na poziomie witryny i jedyny szablon z potwierdzonym odrzuceniem
  przez Google.
- **Rozwiązanie (bez masowego `noindex`, S-11):** (1) treść wspólna idzie na hub tematu (P-07);
  (2) strona miejska tylko z treścią lokalną i proceduralną (wydziały i właściwość sądu, biuro
  podawcze, e-Biuro Podawcze/EPU, lokalne instytucje, pytania lokalne po recenzji prawnika — 86 par
  z `cityProfiles.ts` czeka na weryfikację); (3) intencja proceduralna w tytułach („pozew do SO
  Katowice”), bez konkurowania o „adwokat [miasto]”; (4) bramka shingli w kontroli wydania (heurystyka
  O § 13, S-16); (5) bramka danych po 90 dniach od hubów: brak wyświetleń → 301 do huba lub strony
  miasta; (6) usunąć `new Date()` (P-14). Kolejność: najpierw 7 stron z listy GSC, potem po jednym
  zgłoszeniu w „Sprawdzaniu adresu URL” dla każdej.

#### P-07 · P2 · Brak hubów tematów, sprzeczne okruszki

- **Dowód:** `src/app/[topic]/` zawiera tylko `[miasto]`, a `/rozwod` i `/spadki` → 404
  (`linki-spoza-mapy-status.txt`). Widoczne okruszki: Start › Rozwód (link do samej strony) › Katowice
  (`:253-257`). JSON-LD: Start › `/miasta/katowice` › Rozwód (`:193-197`). Propozycja z 04.09
  niewdrożona. **Uwaga:** twierdzenie o 404 dla Googlebota na hubach jest błędne (S-2).
- **Wpływ:** brak strony pod frazy ogólne i rodzica dla 105 stron; sprzeczne sygnały hierarchii;
  kanibalizacja (P-17).
- **Uzasadnienie P2:** warunek przebudowy P-06 i klastrów P-08/P-18. Nie blokuje indeksacji istniejących
  stron.
- **Rozwiązanie:** `src/app/[topic]/page.tsx` (`generateStaticParams` z `topics`, `dynamicParams = false`,
  własny canonical). Hub jako przewodnik z treścią przeniesioną ze stron miejskich (procedura, koszty,
  FAQ ogólne), mapą 15 miast, przepisami, poradnikami i precedensami, z recenzentem. 7 adresów w
  segmencie 3 mapy. Okruszki Start › Temat › Temat w mieście spójne w widoku i `BreadcrumbList`.

#### P-08 · P2 · Linkowanie wewnętrzne strefy przepisów i klastrów

- **Dowód:** `strony.json` segment 4: IN z treści = 1 dla 45 adresów, 16 dla 21. Głębokość
  `{1:1, 2:27, 3:45}`. `grep '/przepisy' src/app/porady/` → 0. `<main>` art. 118: tylko okruszki i
  `/zgloszenie`. Poradnik → poradnik tylko w 3/15. Pięć poradników bez `kategoria` (`porady.ts:27-37`)
  ma 1–4 linki wchodzące. Poradnik rozwodowy linkuje 6 z 15 miast. „Powiązane porady” to stała lista.
- **Wpływ:** niska ważność adresów w kolejce obchodu; Google nie widzi klastra.
- **Uzasadnienie P2:** jedyna tania dźwignia popytu na pobieranie (P-11). Działa jednak dopiero razem
  z P-01, bo linki do cienkich stron nie zmienią oceny jakości.
- **Rozwiązanie:** dwukierunkowo z istniejących danych (`PRZEPISY_TEMATU`, `PORADY.kategoria`):
  poradnik → cytowane przepisy i hub; artykuł → poradniki, hub, przepisy sąsiednie, odesłania z tekstu
  jako linki; poradnik → hub → 15 miast; `/porady` pogrupowane według klastrów; poradniki bez klastra
  przypięte. Linkować tylko artykuły, które zostają w indeksie (P-01). Miernik: pobrania
  `/przepisy/*/art-*` przez zweryfikowanego Googlebota w tygodniu.

#### P-09 · P2 · Awaria mostu LEX → 404 na adresie z mapy

- **Dowód:** § 3 #1. Dodatkowo `20260904-pamiec-danaco-data.txt`: 14 zabić OOM w dwie doby. Artykuły
  bez `x-nextjs-cache` i ETag (T-02, T-17).
- **Wpływ:** 404 na adresie z mapy w oknie awarii, najgroźniejsze przy pierwszym pobraniu; brak 304.
- **Uzasadnienie P2:** mechanizm potwierdzony, incydent niezmierzony (S-18). Poprawkę trzeba wdrożyć
  przed P-08, bo to ono zwiększy liczbę pobrań.
- **Rozwiązanie:** ISR (`revalidate = 86400` + `generateStaticParams` z listy). Rozróżnienie w
  `lib/przepisy.ts`: awaria → wyjątek (5xx), brak jednostki → `notFound()`. Opcjonalnie
  `proxy_cache_use_stale` w nginx. Test z zatrzymanym mostem na instancji próbnej: artykuł zwraca 200
  albo 5xx, nigdy 404.

#### P-10 · P2 · Materiały prasowe i programy bez pokrycia

- **Dowód:** `legal-atlas.ts:5` („realistic placeholder”), `:151`, `:158` wobec `dla-mediow/page.tsx:78`
  („Gotowe do cytowania z atrybucją”), `:114`, `:348`. Obiecane white papers, zdjęcia zespołu i wywiady
  nie istnieją (L-06). „76% Polaków” bez źródła. Pro bono „ruszy w II kwartale 2026”
  (`pro-bono/page.tsx:139`), a „Pierwszy model 1-for-1” (`:112`) jest bez dowodu. Trzy różne ceny „od”
  (99 / 149 / 249 zł), różne adresy prasowe (L-11). „20+ miast” przy 15 (O-18).
- **Wpływ:** przy pierwszym kontakcie z mediami grożą korekty i negatywne wzmianki, a przy danych
  o konkretnych sądach także ryzyko prawne. Dziś szkoda jest potencjalna, bo PR się nie zaczął.
- **Uzasadnienie P2 (nie „krytyczna” jak w L-05):** skutek materializuje się dopiero przy outreachu.
  Jest to jednak **bezwzględny warunek wstępny P-13** i poprawka jest tania — wykonać w pierwszym
  tygodniu.
- **Rozwiązanie:** usunąć ofertę cytowania Atlasu; `/dla-mediow` według stanu faktycznego (fact
  sheet z jednego modułu danych firmy, press kit, imienny kontakt, tylko opublikowane raporty); data
  pro bono → stan faktyczny; usunąć „pierwszy” i liczby bez źródła.

#### P-11 · P2 · Niski popyt na indeksowanie i wadliwa bramka nurtu D

- **Dowód:** 287 żądań zweryfikowanego Googlebota w ≈ 8,5 doby, w tym 36 pobrań HTML (23 unikalne),
  0× 429/5xx, mediana 4 ms. `stan-wykonania-20260902.md`: etapy D-2…D-7 czekają na „2–3 tygodnie
  obserwacji segmentu 4 w GSC”.
- **Przyczyna:** młoda domena (rejestracja 10.04.2026, RDAP), brak linków zewnętrznych (P-13) oraz
  jakość i spięcie treści (P-01, P-06, P-08).
- **Wpływ:** objaw zbiorczy — to on tłumaczy K-01 (0 wystąpień w 134 wynikach WebSearch).
- **Uzasadnienie P2:** to nie osobne zadanie, lecz miernik i reguły postępowania. Bramka D blokuje
  jednak etapy podnoszące wartość strefy, co wymaga decyzji.
- **Rozwiązanie:** bramkę D zastąpić miernikami z dziennika (unikalne artykuły i strony usług pobrane
  w tygodniu, udział przejść do „zindeksowana”); powiązania D-5 wykonać przed bramką. **Nie robić:**
  masowych próśb o indeksację, Indexing API, pingowania map, podbijania `lastmod`, blokowania `/_next/`,
  zmiany adresów strefy.

#### P-12 · P2 · Braki pomiarowe

- **Dowód:** GSC tylko jako zrzuty z co najmniej dwóch dni (G § ograniczenie 5). Dziennik od 01.09
  23:44, `log_format` bez `$host`/`$scheme` (`conf.d/e-kancelaria-wspolne.conf:10-13`), więc 3× 301
  na `/robots.txt` jest nieprzypisywalne. 608 z 902 żądań z UA „Googlebot” to własne sondy OVH. Wejścia
  „organiczne” zawierają skaner (§ 3 #22). Brak eksportów: Skuteczność, Linki, Mapy witryn,
  Statystyki indeksowania, CWV, szczegóły weryfikacji. Data „75 od 29.08” nierozstrzygnięta (G-02).
  Stan `/dla-mediow` i `/miasta/gdansk` w GSC nieaktualny (G-08).
- **Wpływ:** nie da się zmierzyć skutków żadnego wdrożenia ani ustalić kolejności treści liczbowo.
- **Uzasadnienie P2:** warunek oceny wszystkich pozostałych działań; koszt bliski zeru.
- **Rozwiązanie:** eksporty GSC według G § 7 (do 12.09), w tym „Szczegóły weryfikacji” i wykres
  dzienny. Bing Webmaster Tools i Ahrefs Webmaster Tools. Planer słów kluczowych na istniejącym koncie
  Ads i raport „Wyszukiwane hasła”. `$host $scheme` w formacie dziennika, dobowy zrzut zweryfikowanego
  Googlebota z retencją ≥ 90 dni. Własny UA sond. Filtr skanerów (ścieżki `/.git`, `*.php`, znane IP)
  w zestawieniu ruchu organicznego.

#### P-13 · P2 · Brak profilu linków i zasobów linkowalnych

- **Dowód:** Common Crawl: 0 przechwyceń w 4 kolekcjach 2026. Wayback: `[]`, potem 429/503 (niepewne).
  0 wzmianek zewnętrznych w WebSearch. Jedyny potwierdzony link pochodzi z witryny siostrzanej
  `danaco-lex.pl/o-nas`. Odsyłacze 02–10.09: wyłącznie wyszukiwarki, `ads.google.com` i spam. Brak
  tras narzędziowych w `src/app`, orzeczenia za kontem (`api/przepisy/orzeczenie/route.ts:29`).
  **Liczby domen odsyłających i metryk autorytetu nie zmierzono** — brak narzędzi.
- **Wpływ:** brak zewnętrznych sygnałów ważności i zaufania — jedna z przyczyn P-11 [O].
- **Uzasadnienie P2:** konieczne, ale długoterminowe. Zależy od P-04, P-05 i P-10 — przed ich
  wykonaniem outreach szkodzi.
- **Rozwiązanie:** plan L § 8 z korektą S-14. Najpierw zasoby z wartością: kalkulatory (termin
  sprzeciwu, przedawnienie, opłata sądowa, odsetki, zachowek) z recenzją prawnika; raporty z własnej
  bazy orzeczeń z opisaną metodą i CSV. Linki głębokie. Cele 40–70 domen to cele robocze [S], nie
  prognoza. Strefy `/przepisy` nie promować przed P-01.

### 6.3. Karty problemów P3 i P4 (skrót)

| ID | Dowód | Przyczyna | Wpływ | Uzasadnienie priorytetu | Rozwiązanie |
|---|---|---|---|---|---|
| P-14 | `mapa-{0..4}.xml` 239/243 × `2026-09-04`; `sitemap.ts:53`; `[topic]/[miasto]/page.tsx:215, :216, :229` | jedna stała `DATA_STANU`; data renderowania w widoku | Google ignoruje niewiarygodny `lastmod`; sztuczna świeżość w YMYL | P3: sygnał pomocniczy. `new Date()` usunąć razem z P-06 | `lastmod` dla każdego adresu z realnej zmiany treści; ta sama data w widoku, JSON-LD i mapie; osobno „stan prawny na” i data recenzji; usunąć `changefreq`/`priority` |
| P-15 | `strony.json`: `LegalService` 243/243; `layout.tsx:88-168`; `/rozwod/katowice` 7 bloków, 2× `Service`, `Article`; `Legislation` bez `url`/`LegalForce`; `BreadcrumbList` 0/73 w strefie przepisów; `HowTo` w `sprawa-spadkowa-…/page.tsx:123` | schematy dokładane przyrostowo | niejednoznaczne encje, brak okruszków w SERP | P3: brak wyników rozszerzonych nie blokuje indeksacji | graf z `@id` (`#organization`, `#website`); bez globalnego `LegalService` i `SearchAction`; jeden `Service` + `WebPage`, bez `Article` na stronach usług; `Legislation` wg T-06; `BreadcrumbList` zgodny z widokiem; usunąć `HowTo` |
| P-16 | `strony.json`: 31 tytułów > 60 (maks. 73), 2 opisy > 160; H1 artykułu „Art. 118” (`[artykul]/page.tsx:77-81`); description szablonowe (`:38`); H1 `/` ≈ 130 zn.; `og:image` brak na `/zgloszenie`, `/instytucje` | metadane z numeru i nazwy aktu; tytuły ad hoc | niższy CTR, słabe dopasowanie do „art 118 kc przedawnienie” | P3: strony przepisów i tak nie są dziś pobierane; zmiany w ramach szablonów P-01/P-06 | title „Art. 118 KC — terminy przedawnienia roszczeń”; H1 z tematem; skrócony wzorzec stron miejskich; `openGraph.images` na 2 stronach |
| P-17 | O § 9: „Sprzeciw od nakazu zapłaty 2026” wobec 15× „… w X 2026”; Jaccard poradnik↔miasta 0,005–0,014 | brak mapy fraz | rotacja stron w SERP [O]; **niepotwierdzone bez GSC** | P3: hipoteza do potwierdzenia | mapa fraz O § 8 (hub = ogólna, poradnik = informacyjna, miasto = lokalno-proceduralna); potwierdzenie eksportem zapytanie×strona |
| P-18 | `topics.ts:104-395` deklaruje frazy bez stron („ile kosztuje rozwód”, „zachowek”, „przedawnienie długu”…); ruch: poradnik o parkingu 11 z ≈ 62 wejść | treść planowana według usług × miasta | brak długiego ogona — realnego wektora dla młodej domeny | P3: rozwój; zależy od P-05, P-07 | fale K § 9 z limitem S-15: najpierw „pismo” (przewaga produktu) i klastry o niższej barierze YMYL (konsumenckie); każda szprycha z recenzentem; kolejną falę rozpocząć, gdy poprzednia zostanie zindeksowana |
| P-19 | `analiza-struktury.txt`: `/przepisy/szukaj` 242, `/zaloguj` 242, `/mapa-strony` 242; 105× anchor „w wyszukiwarce Danaco LEX” (`[topic]/[miasto]/page.tsx:455`); `Navbar.tsx:454`, `Footer.tsx:74`; `/przepisy` → 6 zbiorów `noindex, nofollow` | nawigacja aplikacyjna w globalnych komponentach | rozproszenie wagi, ryzyko „zindeksowana mimo blokady” | P3 | cel linków → `/przepisy`; anchor bez linku do zablokowanego adresu; z `/przepisy` usunąć linki do zbiorów `noindex` albo zdjąć im `noindex`, jeśli mają być publiczne; `/mapa-strony` decyzja jawna; **bez wewnętrznego `nofollow`** (S-12) |
| P-20 | Lighthouse mobile lab: `/` Perf 0,85, LCP 4,2 s (Render Delay 2 732 ms), TBT 120 ms; art. 118 LCP 3,2 s, TBT 210 ms; `/rozwod/katowice` LCP 3,0 s (H1), TBT 170 ms; CLS 0; nieużywany JS 172–191 KiB (w tym `gtag` AW 164 kB); 6 fontów w preload (`layout.tsx:21-41`); brak RUM | JS i hydratacja, fonty, tag Ads na każdej stronie | CWV to sygnał umiarkowany; nie tłumaczy braku indeksacji | P3 | diagnoza Render Delay (bundle analyzer, `dynamic()` poniżej zgięcia, komponenty serwerowe); `preload: false` dla JetBrains Mono, mniej wag Cormorant; tag Ads po zgodzie/`lazyOnload`; `useReportWebVitals`; eksport raportu CWV lub CrUX z kluczem API. **Preload tła `SubpageHero` nie jest priorytetem** (S-7) |
| P-21 | WebSearch „e-kancelaria.app” → 6 innych produktów; „Danaco Holding Group” → Danaco Group LLC (Dallas); `layout.tsx:104-106` bez `sameAs`; brak wpisu na legaltechmap.pl | nazwa opisowa, brak profili | zapytania markowe gubią się w homonimach; słabsza encja | P3 | pełna forma „e-kancelaria.app” w atrybucjach; profile (LinkedIn, Crunchbase dla polskiej spółki, katalogi legaltech) → `sameAs`; link do KRS na `/o-nas`; wyróżnik w tytule strony głównej |
| P-22 | formularz `/dla-mediow` z tematem „Publikacja sponsorowana”; wzorzec LexTool; `danaco-lex.pl` linkuje i powiela wzorce | presja na szybkie wyniki | przy zerowym profilu kilkanaście płatnych linków stanowi większość profilu | P3 (prewencja) | spisana polityka: `rel="sponsored"`, bez kupowania i wymiany linków, między witrynami Danaco tylko linki markowe z uzasadnieniem, widżety `nofollow` (S-14); disavow tylko przy dowodzie schematu |
| P-23 | `layout.tsx:63-64`; 404 z canonical na `/` i dwoma `meta robots` (`linki-spoza-mapy-status.txt`) | dziedziczenie metadanych App Router | dziś szum; ryzyko dla nowych tras | P4 | canonical per strona (`"./"` względem `metadataBase`); jedno `robots` w `not-found.tsx`; test: canonical = własny URL dla całej mapy |
| P-24 | `ART-118` → 200 z canonical (T-10) | normalizacja w `jednostkaZSegmentu()` | marginalny | P4 | `permanentRedirect()` na postać kanoniczną (razem z 301 dla `art-183a`, P-02) |
| P-25 | 1× 404 `/_next/static/chunks/2wpk5mx6tsqp0.js` (05.09); 2× 404 `/logo.png` dla Googlebot-Image (brak odwołań w bieżących źródłach — pozostałość historyczna) | podmiana wydań w całości | częściowo nieudany render w WRS | P4 | kopiowanie `.next/static` poprzedniego wydania (≥ 7 dni) albo `try_files` przez `current`/`prev`; `/logo.png` → 301 na `/logo-512.png` (opcjonalnie) |
| P-26 | 29 adresów `/instytucje/jednostka/*`, `index, follow`, poza mapą | brak decyzji | niespójny sygnał | P4 | mapa z jawną listą albo `index: false, follow: true` |
| P-27 | `rate=5r/s`, `burst=30`; 0× 429 dla Googlebota | ochrona bazy | dziś brak | P4 | alarm „429 dla zweryfikowanego Googlebota > 0”; po P-09 podnieść limit |
| P-28 | `<header>` 0, `<article>` 0; art. h2 = 0, h3 = 5 | szablony | niewielki | P4 | `<header>`, `<article>`, sekcje jako h2 (w szablonie P-01) |
| P-29 | `public/robots.txt`: 6 wierszy `Sitemap`; `x-powered-by: Next.js` | plik statyczny, domyślna konfiguracja | pomijalny | P4 | tylko `Sitemap: …/sitemap-index.xml`; `poweredByHeader: false`; w GSC przesłany tylko indeks map |

### 6.4. Mapa scalenia (każde ustalenie agenta → jeden problem)

| Problem | Ustalenia źródłowe |
|---|---|
| P-01 | O-01, G-10, K-05, G-01, T-01 (treść), O-17 (przepisy), O-19 |
| P-02 | O-02, O-04, T-06 (data) |
| P-03 | O-11, K-11 |
| P-04 | O-10, L-08 (opinie), K-10 (opinie), G-04 (czynnik) |
| P-05 | O-09, L-08 (ekspert), K-10, K-02 |
| P-06 | O-06, G-04, K-03, O-17 (miasta) |
| P-07 | T-03, G-09, O-07, K-04 |
| P-08 | T-01 (linki), G-07, O-05, K-06, O-15 (klastry) |
| P-09 | T-02, T-17 (ETag) |
| P-10 | L-05, L-06, L-07, L-11, O-18 |
| P-11 | G-05, G-15, L-02, K-01 |
| P-12 | G-02, G-03, G-08, G-14, G-16 (GSC), L-10, K-12, G-11 (dane) |
| P-13 | L-01, L-09, K-07 (narzędzia) |
| P-14 | T-04, G-06, O-12 |
| P-15 | T-05, T-06 (reszta), O-14 |
| P-16 | O-03, O-13, T-15 |
| P-17 | O-08 |
| P-18 | K-07, O-16, K-08 |
| P-19 | T-07, O-05 (linki noindex), O-15 (anchory) |
| P-20 | T-08, G-11, T-17 (RUM) |
| P-21 | L-03, L-04, L-12, K-09 |
| P-22 | L-13 |
| P-23 … P-29 | T-09, T-10, T-11, T-12, T-13, T-14, T-16 + G-16 (robots) |
| bez działań (potwierdzone) | G-12 (HTTPS; pilnować odnowienia przed 26.10), G-13 (raporty wycofane), G-17 (wdrożone rekomendacje działają: `?_rsc=` 0 od 04.09, `?dpl=` → 410, `burst=30`, `/zgloszenie` index), subdomena `api.` (`X-Robots-Tag: noindex`) |

## 7. Luki w analizie względem zakresu zlecenia

| # | Luka | Dlaczego istotna | Metoda pozyskania |
|---|---|---|---|
| U-1 | **Brak rozliczenia „zaindeksowane vs mapa” dla każdego segmentu.** Wiadomo tylko: 156 zaindeksowanych (28.08), 75 + 7 niezindeksowanych. Nikt nie ustalił, ile z 105 stron miasto×temat i 15 poradników jest w indeksie | skala P-06 może być mniejsza lub większa niż „5 z 7” | GSC → Indeksowanie → Strony, filtr mapy dla każdego segmentu (`sitemap/0…4.xml`), eksport listy zaindeksowanych |
| U-2 | Brak danych o zapytaniach, CTR i pozycjach — kanibalizacja (P-17) i mapa fraz są hipotezami | kolejność P-16…P-18 | GSC Skuteczność 16 mies.; Planer słów kluczowych (konto Ads) |
| U-3 | Brak testu renderowania Google (Sprawdzanie adresu URL, test wyników z elementami rozszerzonymi) | potwierdzenie render WRS i poprawności JSON-LD po P-15 | zrzuty Operatora; Rich Results Test, Schema Markup Validator |
| U-4 | Brak danych terenowych CWV (CrUX); lab mierzony z serwera (sieć optymistyczna) | ocena P-20 | CrUX API / PSI z kluczem; raport CWV w GSC; RUM |
| U-5 | Niezbadana duplikacja treści z witryną siostrzaną `danaco-lex.pl` (L-13: „powiela wzorce”) | ryzyko duplikatów międzydomenowych i sieci witryn | porównanie shingli głównych szablonów obu domen (metoda O § 2) |
| U-6 | Widoczność w odpowiedziach AI (AI Overviews, asystenci) — tylko postulat K D-6, bez pomiaru | rosnący udział zapytań informacyjnych bez kliknięcia | ręczna lista kontrolna 20–40 fraz miesięcznie; brak narzędzia w pakiecie |
| U-7 | Bing/IndexNow nieomówione | tanie przyspieszenie indeksacji w Bing (IndexNow nie działa dla Google) | Bing Webmaster Tools: weryfikacja, mapa, opcjonalnie IndexNow |
| U-8 | Brak powiązania SEO z konwersją: CSP blokuje `pagead2.googlesyndication.com` (`next.config.ts:85`), a `funnel_events` nie ma źródła ruchu | nie da się policzyć wartości ruchu organicznego | poprawka CSP (poza SEO); pole źródła w `zbieraj.py` (decyzja Operatora) |
| U-9 | Brak kontroli merytorycznej twierdzeń prawnych w 86 parach `cityProfiles.ts` i w poradnikach (poza progiem alimentacyjnym) | P-02, P-05, P-06 | recenzja prawnika według `twierdzenia-prawne-tresci-miejskich-20260904.md` § 3 |
| U-10 | Wayback Machine niedostępny w czasie pomiaru — „0 przechwyceń” niepewne | historia domeny (np. poprzedni właściciel przed 10.04.2026 — RDAP pokazuje tylko rejestrację) | ponowne zapytanie CDX; eksport GSC „Linki” |

## 8. Kolejność wykonania (wynikająca z zależności)

| Kiedy | Problemy | Uwaga |
|---|---|---|
| do 12.09 | P-12 (eksporty GSC, format dziennika) | punkt odniesienia dla wszystkich mierników |
| do 14.09 | P-04, P-10, P-02, decyzja o zakresie P-01 | tanie; usuwają ryzyka prawne i błędy YMYL |
| do 30.09 | P-03 (twardy termin), P-09, P-05 (recenzent — start procesu) | P-09 przed P-08 |
| do 21.09 – 10.2026 | P-07, P-08, P-14, P-19, P-11 (nowa bramka) | spięcie struktury |
| 10–12.2026 | P-06 (szablon + 7 stron GSC najpierw), P-01 (partie), P-15, P-16 | treść z recenzją |
| od 10.2026, ciągle | P-13, P-21, P-22, P-18, P-20, P-17 | po warunkach wstępnych P-04, P-05, P-10 |
| przy okazji | P-23 … P-29 | higiena |

---

Danaco Core CRS v1.0.0 / © Danaco Holding Group — audyt SEO e-kancelaria.app, Etap 1, weryfikacja QA, 10.09.2026
