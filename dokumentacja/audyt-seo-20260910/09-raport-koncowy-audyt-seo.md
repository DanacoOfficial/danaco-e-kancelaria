---
name: ekancelaria-audyt-seo-raport-koncowy-20260910
description: >-
  Raport końcowy audytu SEO e-kancelaria.app (Etap 1). Synteza pakietu danych (01), raportów
  pięciu agentów (02–06), wiążącej weryfikacji QA (07) i roadmapy (08): diagnoza indeksacji
  i Search Console, ranking problemów P1–P4, wpływ na ruch, pozycje, konwersję i ryzyko biznesowe,
  roadmapa naprawcza z pełną tabelą zadań Etapu 1.
date: 10.09.2026
status: raport audytowy — ZMIANY NIE ZOSTAŁY WDROŻONE, czekają na akceptację Operatora
---

# Raport końcowy audytu SEO e-kancelaria.app (10.09.2026)

> **Zmiana z 10.09.2026 (decyzja Operatora):** wariant „zdjęcie 66 artykułów z mapy” w R-1.08 jest
> wycofany. Obowiązuje dokończenie niedokończonych prac — `11-plan-dokonczenia-prac.md` (N-1…N-10).
>
> **Stan wdrożenia: żadna rekomendacja z tego raportu nie została wdrożona.** Audyt był wyłącznie
> odczytem: nie zmieniono niczego na produkcji, w źródłach aplikacji, w konfiguracji nginx ani
> w Search Console. Wszystkie zadania czekają na akceptację Operatora. Dziennik wdrożeń
> (`10-dziennik-wdrozen-seo.md`) nie ma dziś ani jednego wpisu.

**Podstawa raportu:** `00-etap0-raport-srodowiska.md` (środowisko), `01-pakiet-danych-audytu.md`
(zmierzone fakty), `02`–`06` (agenci: technika, GSC i indeksacja, on-page, off-page, konkurencja),
`07-qa-weryfikacja.md` (**wiążące priorytety i korekty liczb**), `08-roadmapa-wdrozeniowa.md` (plan).
Przy rozbieżności liczb obowiązuje QA § 3–4; każda liczba w tym raporcie jest z nim zgodna.

**Oznaczenia:** **[Z]** — zmierzone (plik, dziennik, kod); **[O]** — ocena ekspercka na podstawie
pomiaru i wytycznych Google; **[S]** — szacunek z podanym uzasadnieniem, nie prognoza.
Identyfikatory: `P-xx` — problem z listy QA (§ 6), `R-x.yy` — zadanie roadmapy, `S-xx` — korekta QA.

## Spis treści

1. Executive Summary
2. Najważniejsze problemy wpływające na SEO
3. Diagnoza przyczyn problemów z indeksacją
4. Diagnoza problemów w Google Search Console
5. Ranking największych błędów (P1 → P4)
6. Analiza wpływu każdego problemu na ruch organiczny
7. Analiza wpływu na pozycje słów kluczowych
8. Analiza wpływu na konwersję
9. Analiza ryzyka biznesowego
10. Roadmapa naprawcza
11. Czego nie obiecujemy
12. Dane do pozyskania od Operatora
13. Zasady dokumentowania wdrożeń

---

## 1. Executive Summary

Witryna e-kancelaria.app **nie ma blokady technicznej indeksacji**: wszystkie 243 adresy mapy
zwracają 200, mają `index, follow` i własny canonical, a serwer odpowiada Googlebotowi w medianie
4 ms bez żadnego 429 ani 5xx [Z]. Wąskim gardłem jest **znikomy popyt Google na pobieranie** —
36 pobrań stron HTML (23 unikalne adresy) w ≈ 8,5 doby, czyli ≈ 4,5 strony dziennie [Z, QA § 3 #6].
Za tym niskim popytem stoją przyczyny jakościowe, a nie konfiguracyjne: strefa `/przepisy`
(73 adresy, 30% mapy) to goły tekst ustawy bez wartości dodanej, 105 stron miasto×temat (43% mapy)
to szablon z 53–58% treści wspólnej, artykuły są słabo spięte linkami (45 z 73 adresów strefy ma
jeden link wchodzący), a domena zarejestrowana 10.04.2026 nie ma znanego profilu linków zewnętrznych.
Search Console potwierdza ten obraz: 75 adresów „wykryta — obecnie niezindeksowana” (cała strefa
przepisów i 2 stare adresy) i 7 „zeskanowana — niezindeksowana” (5 stron miasto×temat, 2 poradniki);
Google nie pobrał dotąd **żadnej** strony kodeksu ani artykułu [Z].
Na witrynie są też treści, które w temacie YMYL szkodzą bardziej niż braki techniczne: 5 fikcyjnych
opinii „klientów” z 5 gwiazdkami na stronie głównej, uchylone art. 480 i 491 KPC w indeksie (art. 480
linkowany z 15 stron jako „sprzeciw od nakazu zapłaty”), nieaktualny próg Funduszu Alimentacyjnego
z twardym terminem 30.09.2026 oraz brak osoby z uprawnieniami, która podpisuje treści prawne.
Ruch organiczny jest szczątkowy — po odsianiu skanera ≈ 62 wejścia od 55–56 adresów IP w 9 dni [Z],
a w 134 wynikach 20 zapytań kontrolnych witryna nie wystąpiła ani razu [Z, WebSearch — nie Google.pl];
pozyskanie klientów opiera się dziś na Google Ads.
Plan naprawczy ma pięć etapów (10.09.2026 – 10.09.2027): najpierw usunąć to, co szkodzi (fałsz, błędy,
cienkie adresy w mapie), potem spiąć strukturę (huby, linki, daty, odporność strefy przepisów),
dopiero potem przebudować szablony, skalować treść i pozyskiwać linki.
Etap 1 (do 24.09) to 11 tanich zadań, w większości bez nowych szablonów; ścieżka krytyczna całego
planu zależy od decyzji organizacyjnej — pozyskania recenzenta prawnego (R-1.11), a nie od kodu.
Raport nie obiecuje liczby wejść ani pozycji: brak danych Skuteczności GSC, wolumenów fraz i profilu
linków, które Operator może pozyskać bezpłatnie do 12.09 (§ 12).

**Liczby kluczowe (stan 10.09.2026):**

| Miernik | Wartość | Źródło |
|---|---|---|
| Adresy w mapie / zwracające 200 | 243 / 243 | `surowe/pelny-crawl/strony.tsv` [Z] |
| Zindeksowane (ostatni znany odczyt) | 156 (28.08.2026) | `PRZEKAZANIE-SESJI.md` [Z, dane nieaktualne] |
| „Wykryta — obecnie niezindeksowana” | 75 (73 × `/przepisy` + `/dla-mediow`, `/miasta/gdansk`) | zrzuty GSC [Z] |
| „Zeskanowana — niezindeksowana” | 7 | zrzuty GSC [Z] |
| Żądania zweryfikowanego Googlebota | 287 w ≈ 8,5 doby (≈ 36/dobę), w tym 36 pobrań HTML, 23 unikalne | `googlebot-zweryfikowany.log`, QA § 3 [Z] |
| Pobrania stron kodeksów i artykułów `/przepisy` | 0 | j.w. [Z] |
| Wejścia z wyszukiwarek (02–10.09, bez skanera) | ≈ 62 od 55–56 IP; `/` ≈ 29%, poradnik o parkingu ≈ 18% | QA § 3 #22 [Z] |
| Kliknięcia Google Ads (unikalne `gclid`, 03–10.09) | 379, w tym 322 w dniu 04.09; 96% na `/` | `ruch-ads-podsumowanie.txt` [Z] |
| LCP (Lighthouse mobile, lab) | `/` 4,2 s; art. 118 KC 3,2 s; `/rozwod/katowice` 3,0 s; CLS 0 | `surowe/lighthouse/` [Z, lab] |
| Domeny odsyłające | **niezmierzone** (brak narzędzi); znany 1 link siostrzany | agent 4 [ograniczenie] |

---

## 2. Najważniejsze problemy wpływające na SEO

Osiem problemów o największym wpływie, w kolejności QA (pełna lista w § 5).

| # | Problem | Dowód (skrót) | Dlaczego ważny |
|---|---|---|---|
| 1 | **P-01 · Strefa `/przepisy` bez wartości dodanej** | 66 artykułów: mediana 128 słów w `<main>` (zakres 68–1429), z czego ≈ 50 to szablon; `src/app/przepisy/[akt]/[artykul]/page.tsx:73-114` renderuje sam rekord z bazy; tekst identyczny z ISAP, LexLege, Arslege; 73 adresy wykryte, 0 pobranych [Z] | największy blok mapy (30%); po pobraniu grozi masowe „zeskanowana — niezindeksowana” [O]; cienkie strony obciążają ocenę jakości domeny YMYL [O] |
| 2 | **P-06 · Szablon 105 stron miasto×temat** | 53–58% shingli wspólnych dla 15 stron tematu, treść własna 26–33% (O-06); 5 z 7 „zeskanowanych — niezindeksowanych” to ten szablon; `[topic]/[miasto]/page.tsx:372-377` „Koszty są stałe dla całej Polski” [Z] | 43% mapy i główna powierzchnia SEO; ryzyko oceny jako *doorway* / *scaled content* [O] |
| 3 | **P-04 · Fikcyjne opinie klientów** | `src/data/social-proof.ts:3-33` — 5 wpisów `stars: 5` pod H2 „Sprawy, które pomogliśmy wygrać”; żadna płatność produkcyjna nie przeszła (`audyt-witryny-20260903.md` § 10.1) [Z] | fałsz na stronie z największą liczbą linków wewnętrznych (233 z treści); ryzyko prawne; blokuje PR i linki redakcyjne |
| 4 | **P-05 · Brak osoby z uprawnieniami (E-E-A-T)** | `src/lib/schema.ts:57-60` — autor `Organization` „Zespół e-kancelaria.app” na 15 poradnikach, 105 stronach miejskich i 4 precedensach; `o-nas/page.tsx:23` „zespół prawników”, `:58` „Cytujemy źródła — zawsze” przy 0 linkach zewnętrznych w `<main>` poradników [Z] | w YMYL warunek konieczny rankingu; bez recenzenta nie działa przebudowa treści (P-01, P-06) ani PR (P-13) |
| 5 | **P-02 · Błędy merytoryczne w przepisach** | `przepisy.ts:28` zawiera uchylone art. 480 i 491 KPC; `przepisy-tematu.ts:32` linkuje art. 480 jako „sprzeciw od nakazu zapłaty” z 15 stron `/nakaz-zaplaty/*`; „Art. 183a” zamiast 18³ᵃ KP; „Elemety” (art. 922 KC) [Z] | błędna informacja prawna to bezpośredni sygnał niskiej rzetelności YMYL |
| 6 | **P-03 · Próg Funduszu Alimentacyjnego** | `/porady/alimenty-jak-uzyskac` podaje 1665 zł jako obowiązujące „na 2026 r.”, a do 30.09.2026 obowiązuje 1209 zł; łatka `20260904-prog-alimentacyjny.patch` niewdrożona [Z] | twardy termin 30.09; adres z listy GSC „zeskanowana — niezindeksowana” |
| 7 | **P-08 + P-07 · Linkowanie i brak hubów** | 45 z 73 adresów strefy przepisów ma 1 link wchodzący; poradniki → przepisy 0/15; `src/app/[topic]/` zawiera tylko `[miasto]/` — 7 hubów tematów zwraca 404; okruszki w widoku ≠ JSON-LD [Z] | jedyna tania dźwignia popytu na pobieranie; brak strony pod frazę ogólną i rodzica dla 105 stron |
| 8 | **P-11 + P-13 · Niski popyt i brak linków zewnętrznych** | ≈ 4,5 strony HTML/dobę; 0 wizyt z linków na zewnętrznych stronach merytorycznych w dziennikach 02–10.09; Common Crawl 0 przechwyceń [Z]; liczby domen odsyłających nie zmierzono | objaw zbiorczy i długoterminowa przyczyna ograniczonej indeksacji młodej domeny |

**Rekomendacje wcześniej wdrożone — nie powtarzamy** (weryfikacja pomiarem, QA § 6.4, roadmapa § 10):
reguła `Disallow: /*?_rsc=` (0 żądań `?_rsc=` od 04.09), `?dpl=` → 410, `burst=30` na `/przepisy`
(0 × 429 dla Googlebota), `/zgloszenie` w indeksie, blok „Przepisy w tej sprawie” na stronach usług,
skrócenie tytułów (143 → 8), zastrzeżenie YMYL na 15 poradnikach, subdomena `api.` z
`X-Robots-Tag: noindex`, HTTPS i nagłówki bezpieczeństwa. **Wracamy tylko tam, gdzie pomiar wykazał
wadę:** `lastmod` z 01.09 wdrożono jako jedną stałą `DATA_STANU` (239 z 243 adresów z datą 2026-09-04 —
sygnał bezwartościowy, P-14); korekta kwot alimentacyjnych z 02.09 (`stan-wykonania-20260902.md`,
F1/F2) wprowadziła próg 1665 zł, który obowiązuje dopiero od 01.10 (P-03); w bloku „Przepisy w tej
sprawie” jest uchylony art. 480 KPC (P-02); po skróceniu nadal 31 tytułów > 60 znaków (P-16).

---

## 3. Diagnoza przyczyn problemów z indeksacją

### 3.1. Czego nie ma (wykluczone pomiarem)

| Hipoteza | Wynik pomiaru | Źródło |
|---|---|---|
| Błędy serwera, przeciążenie, limit | 0 × 5xx, 0 × 429 dla zweryfikowanego Googlebota; mediana 4 ms, p95 22 ms | `googlebot-zweryfikowany-podsumowanie.txt` [Z] |
| Blokada w robots.txt adresów z mapy | 0 z 243 | `crawl/robots.txt`, `strony.json` [Z] |
| `noindex`, błędny canonical na adresach z mapy | 0 z 243; każdy canonical = adres własny | `strony.json` [Z] |
| Przekierowania, TLS | `http→https` i `www→bez www` 301, ukośnik 308; certyfikat ważny do 26.10.2026, `certbot.timer` aktywny | pakiet 01 [Z] |
| Duplikaty title/description, brak H1 | brak duplikatów, 1 × H1 na każdej stronie | `analiza-struktury.txt` [Z] |
| Kara ręczna | nie da się wykluczyć bez zrzutu GSC „Ręczne działania” | ograniczenie → § 12 |

### 3.2. Łańcuch przyczyn

```
młoda domena (10.04.2026) + brak linków zewnętrznych (P-13)       ─┐
treść bez wartości dodanej: przepisy (P-01), szablon miast (P-06) ─┼─► niski popyt Google na pobieranie
brak sygnałów zaufania YMYL (P-04, P-05, P-10)                     ─┤    ≈ 4,5 strony HTML/dobę (P-11)
słabe spięcie linkami, brak hubów (P-07, P-08)                     ─┤
sygnały pomocnicze bez wartości: stały lastmod (P-14)              ─┘
                                        │
      ┌─────────────────────────────────┴───────────────────────────────┐
      ▼                                                                 ▼
„wykryta — niezindeksowana” (75)                        „zeskanowana — niezindeksowana” (7)
Google zna adres, nie widzi powodu, by go pobrać        Google pobrał, ocenił jakość, odrzucił
```

### 3.3. Przyczyny według wagi

| # | Przyczyna | Mechanizm | Dowód | Pewność |
|---|---|---|---|---|
| 1 | **Popyt na indeksowanie** (P-11) | Google przydziela domenie niewiele pobrań HTML; nowe adresy czekają w kolejce | 287 żądań w ≈ 8,5 doby, z czego 109 na `/_next/*`, 53 na `robots.txt`; HTML 36 pobrań / 23 unikalne; dziennie 1, 1, 1, 4, 5, 9, 0, 4, 11 (G-05) | [Z] |
| 2 | **Treść bez wartości dodanej w strefie przepisów** (P-01) | Google nie ma powodu indeksować kolejnej kopii tekstu ustawy; nawet po pobraniu decyzja będzie jakościowa | mediana 128 słów, 15 stron z tekstem przepisu < 30 słów; brak objaśnienia, orzecznictwa, powiązań (QA § 3 #20) | [Z] treść, [O] skutek |
| 3 | **Szablonowość stron miasto×temat** (P-06) | strony różniące się głównie nazwą miasta i sądu mają małą wartość odrębną | 5 z 7 „zeskanowanych — niezindeksowanych” to ten szablon; ostatnie skany z 12.05–05.07, przed poprawkami z 01–04.09 (G-04) | [Z] |
| 4 | **Słaba pozycja w grafie linków wewnętrznych** (P-08, P-07) | adres z jednym linkiem na głębokości 3 ma niską ważność w kolejce | głębokość strefy `{1:1, 2:27, 3:45}`; hub `/przepisy` ma 241 linków wchodzących i jest jedynym pobieranym adresem strefy (G-01, G-07) | [Z] |
| 5 | **Brak sygnałów zaufania YMYL** (P-04, P-05, P-10) | wytyczne jakości dla tematów „Your Money or Your Life” wymagają osoby odpowiedzialnej i rzetelności | fikcyjne opinie, autor-organizacja, deklaracje bez pokrycia | [Z] stan, [O] wpływ na decyzję Google |
| 6 | **Młoda domena bez linków zewnętrznych** (P-13) | brak zewnętrznych sygnałów ważności | rejestracja 10.04.2026 (RDAP); 0 wizyt z linków merytorycznych w dziennikach 02–10.09; liczba domen **niezmierzona** | [Z] ślady, [ograniczenie] profil |
| 7 | **Sygnały pomocnicze bez wartości** (P-14) | Google pomija `lastmod`, któremu nie może ufać | `src/data/data-stanu.ts:11` + `src/app/sitemap.ts:53`: 239/243 adresów z `lastmod` 2026-09-04 (QA § 3 #10) | [Z] |

### 3.4. Ryzyko, które jeszcze nie wystąpiło (P-09)

`src/app/przepisy/[akt]/[artykul]/page.tsx:16` ma `dynamic = "force-dynamic"`, a `:59` wywołuje
`notFound()`, gdy `src/lib/przepisy.ts:15-30` zwróci `null` — co dzieje się także przy awarii mostu
LEX lub timeoucie 9 s. Chwilowa awaria bazy (dokumentacja z 04.09: 14 zabić OOM w dwie doby na
danaco-data) daje więc **twarde 404 na adresie z mapy**. W dzienniku incydentu nie ma, bo Googlebot nie
pobrał jeszcze żadnego artykułu (QA S-18). Naprawa (R-2.01) musi poprzedzić wzmocnienie linkowania
(R-2.05), bo to ono zwiększy liczbę pobrań.

### 3.5. Wniosek praktyczny

Popytu na indeksowanie nie da się „kupić” zabiegami w Search Console. Rośnie on dzięki mniejszej
liczbie adresów niskiej wartości w mapie, lepszemu spięciu linkami stron priorytetowych, wiarygodnym
datom, treści z wartością dodaną i sygnałom zewnętrznym. Stąd kolejność roadmapy: zawężenie indeksu
strefy przepisów (R-1.08) przed rozbudową linkowania (R-2.05), a przebudowa szablonów (R-3.01, R-3.03)
dopiero z recenzentem (R-1.11 → R-2.08).

---

## 4. Diagnoza problemów w Google Search Console

**Ograniczenie:** brak dostępu API i eksportów; dostępne są tylko zrzuty ekranu Operatora,
opisane jako „stan 04.09”, choć zawierają zdarzenia z 05.09 i 07.09 — pochodzą więc z co najmniej dwóch
dni (agent 2, ograniczenie 5). Każda liczba GSC jest odczytem ze zrzutu, a nie eksportem.

### 4.1. „Strona wykryta — obecnie niezindeksowana”: 75 adresów

| Element | Diagnoza | Dowód |
|---|---|---|
| Skład | 73 adresy strefy `/przepisy` (hub, 6 kodeksów, 66 artykułów — cały segment 4 mapy) oraz `/dla-mediow` i `/miasta/gdansk` | zrzut GSC; lista = `crawl/mapa-4.xml` co do adresu [Z] |
| Źródło wykrycia | mapa witryny: Googlebot pobrał `/sitemap/4.xml` pierwszy raz 03.09 11:40:05 UTC, potem 04.09 i 06.09 | `googlebot-zweryfikowany.log` [Z] |
| Pobrania | ze strefy tylko hub `/przepisy` (3 pobrania HTML i 4 ładunki `?_rsc=`); 0 z 72 stron kodeksów i artykułów; „Ostatnie zindeksowanie: Nie dotyczy” dla wszystkich 75 | QA § 3 #2 [Z] |
| **Data „75 od 29.08”** | niemożliwa dla strefy przepisów: pierwsza odpowiedź 200 na `/przepisy` 02.09 16:02:32 UTC, commit `b3c76ab` 02.09 16:10:38 UTC; build z 29.07 nie ma tras przepisów, a jego segment 4 ma 0 `<loc>` | G-02, QA S-1 [Z] |
| Wyjaśnienie daty | H1 — artefakt wykresu po luce w danych 04.07–28.08 (45%); H2 — odczyt najbliższej etykiety osi (35%); inne (15%); wykrycie z innego źródła (5%); strefa czasowa (≈ 0%) | G-02 [O, wagi szacunkowe] |
| Znaczenie | strefa czeka w kolejce **od 7 dni, nie od 13**. Stan „wykryta, niepobrana” po tygodniu jest przy tym popycie typowy, nie awaryjny | QA S-1 [O] |
| `/dla-mediow`, `/miasta/gdansk` | obie pobrane 07.09 (06:01 i 06:25 UTC); stan w GSC nieaktualny, zmieni się przy aktualizacji raportu | G-08 [Z] |

### 4.2. „Weryfikacja poprawki: zakończona bez błędów” (30.05 → 05.09)

Weryfikacja obejmuje **zestaw adresów z dnia jej rozpoczęcia** (30.05; wykres pokazuje wtedy ok. 4
adresy). 73 adresy przepisów doszły 03.09, więc są nowymi wystąpieniami, poza tamtą kolejką. Wynik
„zakończona” **nic nie mówi o 75 bieżących adresach** i nie może być czytany jako „problem
rozwiązany” (G-03). Poprzednia weryfikacja trwała 98 dni i nie przyspieszyła obchodu — nowej nie
uruchamiać przed zmianami treści i linków. Który zestaw „przeszedł”, rozstrzygnie eksport
„Szczegóły weryfikacji” (R-1.01).

### 4.3. „Strona zeskanowana, ale jeszcze nie zindeksowana”: 7 adresów

| Adres | Ostatni skan w GSC | Pobrania 02–10.09 | Typ |
|---|---|---|---|
| `/rozwod/katowice` | 05.07 | 1 × (07.09 06:19, 200) | miasto×temat |
| `/prawo-pracy/warszawa` | 01.07 | 0 | miasto×temat |
| `/porady/alimenty-jak-uzyskac` | 28.06 | 0 | poradnik (P-03) |
| `/porady/rozwod-krok-po-kroku` | 27.06 | 0 | poradnik |
| `/spadki/poznan` | 26.06 | 0 | miasto×temat |
| `/windykacja/gdynia` | 12.06 | 0 | miasto×temat |
| `/rozwod/wroclaw` | 12.05 | 0 | miasto×temat |

**Diagnoza:** decyzja jakościowa Google na treści sprzed migracji z Vercela (29.07) i sprzed poprawek
z 01–04.09. Strony mają 1061–1793 słowa i 11–34 linki wchodzące z treści — to nie sieroctwo, lecz ocena
wartości (G-04). Współczynniki: szablon miast (P-06), brak autora z uprawnieniami (P-05), fikcyjne
opinie (P-04), brak rodzica w hierarchii (P-07). Weryfikacja trwa od 07.09 — nie restartować. Po
realnej zmianie treści: **pojedyncze** „Poproś o zindeksowanie” dla tych adresów (R-2.08, R-3.01).

### 4.4. Pozostałe raporty i historia

| Obszar | Stan | Ocena |
|---|---|---|
| Zindeksowane | 156 (28.08.2026), 32 niezindeksowane | liczba nieaktualna; brak podziału na segmenty mapy (luka U-1) |
| Historia 28.08: 16 zasobów `?dpl=` | dziś 410 | działa, bez działań (G-17) |
| 4 warianty protokołu/www, 2 formularze `noindex` | przekierowania 301 i `noindex` zamierzone | bez działań |
| Korzeń `api.e-kancelaria.app` | 200 `application/json`, `X-Robots-Tag: noindex, nofollow, noarchive` | stan poprawny (QA § 3) |
| Mapy witryn | technicznie poprawne; `robots.txt` deklaruje indeks map i dodatkowo 5 segmentów; `/sitemap.xml` → 301 | stan w GSC nieznany; zostawić tylko indeks (P-29) |
| Statystyki indeksowania, Linki, Skuteczność, CWV | **brak eksportów** | nie da się ocenić — § 12 |
| Mobile Usability, Page Experience | raporty wycofane przez Google | brak danych z GSC; zastępczo Lighthouse (G-13) |
| HTTPS | bez zastrzeżeń; odnowienie certyfikatu przed 26.10.2026 do kontroli na PK-2 | G-12 |
| Bezpieczeństwo i ręczne działania | nieznane | zrzut do pozyskania (R-1.01 pkt h) |

### 4.5. Czego w GSC nie robić

Masowe „Poproś o zindeksowanie” (limit dzienny, nie tworzy popytu), Indexing API (tylko `JobPosting`
i `BroadcastEvent`), „ping” map i ponowne przesyłanie (punkt ping wyłączony w 2023 r.), ponowna
weryfikacja przed zmianami, podbijanie `lastmod` przy wydaniach — roadmapa § 9.

---

## 5. Ranking największych błędów (P1 → P4)

Skala QA (§ 6): **P1** — blokuje indeksację dużej części witryny albo tworzy ryzyko jakości lub
zaufania całej domeny YMYL (także prawne) albo ma twardy termin; **P2** — istotnie ogranicza
indeksację lub ranking albo blokuje dalsze prace; **P3** — osłabia sygnały i efektywność; **P4** —
higiena i ryzyko przyszłe. Kolejność w obrębie priorytetu według QA.

| Poz. | ID | Problem | Prio | Kluczowy dowód | Zadania | Etap |
|---|---|---|---|---|---|---|
| 1 | P-01 | Strefa `/przepisy`: 66 artykułów to goły tekst ustawy; 73 adresy (30% mapy) wykryte, niepobrane | **P1** | mediana 128 słów; 0 pobrań | R-1.08, R-3.03, R-4.02 | 1 (zakres), 3–5 (treść) |
| 2 | P-02 | Błędy merytoryczne w przepisach (uchylone 480/491 KPC, 15 anchorów „sprzeciw”, „183a”, literówka, data aktu) | **P1** | `przepisy.ts:28`, `przepisy-tematu.ts:32` | R-1.07 | 1 |
| 3 | P-03 | Próg Funduszu Alimentacyjnego 1665 zł jako obowiązujący (do 30.09 — 1209 zł) | **P1** | treść `/porady/alimenty-jak-uzyskac` 10.09 | R-1.10, R-2.09 | 1–2 |
| 4 | P-04 | 5 fikcyjnych opinii „klientów” z 5 gwiazdkami | **P1** | `social-proof.ts:3-33` | R-1.04 | 1 |
| 5 | P-05 | Brak autora/recenzenta z uprawnieniami; deklaracje bez pokrycia | **P1** | `schema.ts:57-60`, `o-nas/page.tsx:23, :58` | R-1.06, R-1.11, R-2.08 | 1–3 |
| 6 | P-06 | 105 stron miasto×temat to szablon (53–58% treści wspólnej); 5 z 7 „zeskanowanych” | **P1** | O-06; GSC | R-3.01, R-3.02, R-4.01 | 3–4 |
| 7 | P-07 | Brak 7 hubów tematów (404), sprzeczne okruszki | P2 | `src/app/[topic]/` bez `page.tsx`; `:253-257` vs `:193-197` | R-2.04 | 2 |
| 8 | P-08 | Linkowanie: 45 adresów strefy z 1 linkiem, poradniki → przepisy 0/15, 5 poradników bez klastra | P2 | `strony.json`; `porady.ts:27-37` | R-2.05, R-3.03, R-4.06 | 2–3 |
| 9 | P-09 | Awaria mostu LEX → 404 na adresie z mapy; `force-dynamic` bez cache i ETag | P2 | `page.tsx:16, :59`; `lib/przepisy.ts:15-30` | R-2.01 | 2 |
| 10 | P-10 | `/dla-mediow`, Legal Atlas, pro bono: szacunki jako dane do cytowania, obietnice bez pokrycia | P2 | `legal-atlas.ts:5`; `dla-mediow/page.tsx:78`; `pro-bono/page.tsx:139, :112` | R-1.05, R-3.10 | 1, 3 |
| 11 | P-11 | Popyt ≈ 4,5 strony HTML/dobę; bramka nurtu D mierzy GSC, choć strefa nie jest pobierana | P2 | dziennik Googlebota; `stan-wykonania-20260902.md` | R-1.09, R-2.10 | 1–2 |
| 12 | P-12 | Braki pomiarowe: GSC tylko ze zrzutów, dziennik 7 dni bez `$host`, 608/902 żądań z UA „Googlebot” to własne sondy, ruch zanieczyszczony skanerem | P2 | `conf.d/e-kancelaria-wspolne.conf:10-13` | R-1.01, R-1.02, R-1.03 | 1 |
| 13 | P-13 | Brak profilu linków zewnętrznych i zasobów linkowalnych | P2 | Common Crawl 0; referery 02–10.09 | R-3.11, R-4.04, R-4.05, R-5.02–R-5.04 | 3–5 |
| 14 | P-14 | Daty bez wartości: `lastmod` stały 239/243, „Ostatnia aktualizacja” = `new Date()` | P3 | `sitemap.ts:53`; `[topic]/[miasto]/page.tsx:229` | R-2.07, R-5.05 | 2 |
| 15 | P-15 | Dane strukturalne: globalny `LegalService`, 2× `Service` + `Article`, niepełny `Legislation`, brak `BreadcrumbList` w przepisach, resztkowe `HowTo` | P3 | `layout.tsx:88-168`; `sprawa-spadkowa-…/page.tsx:123` | R-3.03, R-3.04 | 3 |
| 16 | P-16 | Metadane: title/H1 przepisów bez tematu; 31 tytułów > 60 znaków; H1 strony głównej ≈ 130 znaków; 2 × brak `og:image` | P3 | `strony.json` (QA § 3 #19) | R-3.03, R-3.05 | 3 |
| 17 | P-17 | Kanibalizacja intencji: poradnik, 15 stron miejskich i strona główna na tę samą frazę | P3 | O-08; **hipoteza bez GSC** | R-2.02, R-4.08 | 2–4 |
| 18 | P-18 | Luki w mapie fraz (długi ogon, klastry konsumenckie i drogowe) — z ryzykiem *scaled content* | P3 | `topics.ts:104-395` | R-3.07, R-3.08, R-4.03, R-5.01 | 3–5 |
| 19 | P-19 | Linki sitewide do adresów zablokowanych/`noindex` (`/przepisy/szukaj` z 242 stron, 105 anchorów) | P3 | `Navbar.tsx:454`, `Footer.tsx:74`, `[topic]/[miasto]/page.tsx:455` | R-2.06 | 2 |
| 20 | P-20 | Wydajność: LCP lab 4,2 s (`/`), 3,0–3,2 s (podstrony), Render Delay 2,4–2,7 s; ≈ 170–190 KiB nieużywanego JS | P3 | `surowe/lighthouse/` | R-3.06 | 3 |
| 21 | P-21 | Encja marki: kolizja nazwy „e-kancelaria”, homonim Danaco Group LLC, brak `sameAs` | P3 | `layout.tsx:104-106`; WebSearch | R-3.05, R-3.09 | 3 |
| 22 | P-22 | Polityka linków: ryzyko sztucznego profilu (sponsorowane, sieć siostrzana, widżety) | P3 | formularz `/dla-mediow` „Publikacja sponsorowana” | R-2.11, R-4.08 | 2 |
| 23 | P-23 | Canonical strony głównej dziedziczony z layoutu (404 i 36 tras); podwójne `meta robots` na 404 | P4 | `layout.tsx:63-64` | R-2.03 | 2 |
| 24 | P-24 | `/przepisy/…/ART-118` → 200 (warianty wielkości liter) | P4 | T-10 | R-1.07 | 1 |
| 25 | P-25 | 404 na chunk JS starego wydania dla WRS; 2 × 404 `/logo.png` dla Googlebot-Image | P4 | dziennik 05.09 | R-0.06, R-3.12 | 3 |
| 26 | P-26 | `/instytucje/jednostka/*` (29 adresów) indeksowalne, poza mapą | P4 | T-12 | R-3.13 | 3 |
| 27 | P-27 | `limit_req` na `/przepisy` (5 r/s, `burst=30`) bez alarmu 429 dla Googlebota | P4 | T-13 | R-1.03, R-3.12 | 1, 3 |
| 28 | P-28 | Semantyka HTML: brak `<header>`/`<article>`, h1 → h3 na artykułach | P4 | T-14 | R-3.03 | 3 |
| 29 | P-29 | `robots.txt`: indeks map + 5 segmentów; nagłówek `X-Powered-By` | P4 | `public/robots.txt:15-19` | R-2.07 | 2 |

Uwaga do P-07: twierdzenie agentów, że Googlebot otrzymywał 404 na hubach, **obalono** (QA § 3 #8 —
0 żądań hubów w dzienniku); problem pozostaje bez tego dowodu.

---

## 6. Analiza wpływu każdego problemu na ruch organiczny

**Zastrzeżenie metodyczne:** bez danych Skuteczności GSC (zapytania, wyświetlenia, CTR) i wolumenów
fraz nie da się podać ubytku ruchu w liczbach. Tabela opisuje mechanizm, zasięg (liczba adresów lub
udział mapy) i kierunek; ruch dziś jest punktem odniesienia: ≈ 62 wejścia w 9 dni, ekstrapolacja
liniowa ≈ 205 wejść/mies. [S — 62 / 9 × 30, bez sezonowości; QA S-9].

| ID | Mechanizm wpływu na ruch | Zasięg | Siła wpływu [O] | Stan dziś |
|---|---|---|---|---|
| P-01 | adresy niepobrane nie mogą przynosić ruchu; po pobraniu cienka treść prawdopodobnie nie wejdzie do indeksu | 73 adresy (30% mapy) | wysoka | 0 wejść organicznych na `/przepisy/*` [Z] |
| P-02 | uchylony przepis w linkowaniu 15 stron usług kieruje użytkownika na pusty przepis; sygnał niskiej rzetelności | 2 artykuły, 15 stron `/nakaz-zaplaty/*` | średnia (pośrednio przez ocenę jakości) | — |
| P-03 | nieaktualna kwota na stronie odrzuconej przez Google; tracone okno zapytań wokół zmiany progu 01.10 | 1 poradnik | średnia, czasowo skokowa | adres „zeskanowana — niezindeksowana” |
| P-04 | negatywny sygnał zaufania na stronie głównej; blokuje linki redakcyjne (P-13) | cała domena pośrednio | średnia–wysoka (pośrednio) | strona główna: ≈ 29% wejść organicznych |
| P-05 | w YMYL brak osoby odpowiedzialnej obniża szansę indeksacji i rankingu poradników i stron usług | 15 poradników, 105 stron, 4 precedensy | wysoka | 2 poradniki „zeskanowane — niezindeksowane” |
| P-06 | szablon odrzucany jakościowo; ryzyko rozlania oceny na cały wzorzec | 105 adresów (43% mapy) | wysoka | wejścia pojedyncze (`/windykacja/lodz` 2, `/spadki/bydgoszcz` 2, `/spadki/warszawa` 1) [Z] |
| P-07 | brak strony pod frazy ogólne tematu; brak rodzica dla 105 stron | 7 brakujących adresów | wysoka (potencjał niewykorzystany) | 0 — adresy nie istnieją |
| P-08 | niska ważność artykułów i poradników w kolejce obchodu; Google nie widzi klastrów | 45 adresów z 1 linkiem; 15 poradników | wysoka (dźwignia popytu) | 1 z 15 poradników pobrany przez Googlebota w 8 dni [Z] |
| P-09 | przyszłe 404 na adresach z mapy w oknie awarii mostu | 66 artykułów + 6 kodeksów | średnia (ryzyko, incydentu brak) | 0 incydentów w dzienniku |
| P-10 | dziś bez wpływu na ruch; przy PR ryzyko korekt i negatywnych wzmianek zamiast linków | `/dla-mediow`, `/pro-bono` | niska dziś, wysoka przy PR | PR nie wystartował |
| P-11 | objaw zbiorczy: ogranicza tempo, w jakim jakiekolwiek poprawki trafiają do indeksu | cała witryna | wysoka | ≈ 4,5 strony HTML/dobę [Z] |
| P-12 | brak wpływu bezpośredniego; bez pomiaru nie da się ocenić żadnego wdrożenia | — | pośrednio wysoka | ruch zawyżony o ≈ 25% przez skaner (QA § 3 #22) |
| P-13 | brak zewnętrznych sygnałów ważności i zaufania; brak ruchu z odesłań | cała domena | wysoka, długoterminowa | 0 wizyt z linków merytorycznych 02–10.09 [Z] |
| P-14 | Google pomija niewiarygodny `lastmod` — brak sygnału ponownego pobrania poprawionych stron | 239 z 243 adresów | średnia | — |
| P-15 | brak okruszków w SERP, niejednoznaczne encje; nie blokuje indeksacji | 243 adresy | niska–średnia | — |
| P-16 | niższy CTR i słabsze dopasowanie tytułów do zapytań | 31 tytułów; 66 artykułów | średnia (po indeksacji) | strony przepisów niepobierane |
| P-17 | rotacja stron na tę samą frazę [O] | poradnik + 15 stron + `/` | nieznana — **hipoteza bez GSC** | — |
| P-18 | brak stron pod długi ogon — realny wektor ruchu młodej domeny | frazy z `topics.ts` bez stron | wysoka (potencjał) | jedyny działający wektor: poradnik o parkingu, ≈ 18% wejść [Z] |
| P-19 | rozproszenie wagi linków na adresy zablokowane | 242 strony, 105 anchorów | niska–średnia | — |
| P-20 | CWV to sygnał umiarkowany; nie tłumaczy braku indeksacji | cała witryna | niska–średnia | pole terenowe (CrUX) nieznane |
| P-21 | zapytania markowe przejmują inne produkty „e-Kancelaria” | zapytania markowe | średnia | 0 wyników własnych na „e-kancelaria.app” w WebSearch [Z] |
| P-22 | dziś brak; przy zakupie linków ryzyko działania ręcznego | cała domena | niska dziś, wysoka przy naruszeniu | — |
| P-23 | szum sygnałów; ryzyko dla nowych tras (hub bez canonical dziedziczy canonical `/`) | 36 tras + 404 | niska dziś, wysoka dla hubów | — |
| P-24 | marginalne duplikaty adresów | warianty wielkości liter | pomijalna | — |
| P-25 | częściowo nieudany render w WRS | 3 × 404 w 8 dni | niska | — |
| P-26 | niespójny sygnał indeksowania | 29 adresów | niska | — |
| P-27 | przy wzroście pobrań możliwe 429 dla Googlebota | strefa przepisów | niska (0 × 429 dziś) | — |
| P-28 | słabsza struktura dokumentu | artykuły | niska | — |
| P-29 | higiena | — | pomijalna | — |

**Wniosek:** ok. 73% mapy (P-01 + P-06: 178 z 243 adresów) jest dziś w stanie, w którym nie przynosi
lub prawdopodobnie nie przyniesie ruchu [O]. Największy zwrot w ruchu dadzą — w tej kolejności — zawężenie
i wzbogacenie strefy przepisów, huby z linkowaniem, E-E-A-T oraz rozwój długiego ogona o niższej
barierze YMYL (klaster konsumencki, intencja „pismo”).

---

## 7. Analiza wpływu na pozycje słów kluczowych

**Ograniczenie wprost:** nie zmierzono żadnej pozycji w Google.pl. Brak eksportu Skuteczności GSC,
brak wolumenów (Planer, Senuto, Semrush, Ahrefs). Agent 5 użył narzędzia WebSearch (działa z USA,
5–10 wyników, kolejność niezgodna z Google.pl) — pokazuje ono **kto jest widoczny**, nie pozycje.
Wynik: **0 wystąpień e-kancelaria.app w 134 wynikach 20 zapytań** [Z], w tym na zapytanie markowe
(6 wyników to inne produkty „e-Kancelaria”). Jedyny znany odczyt GSC (3 mies. do 03.09): najlepsze
zapytanie „polski prawnik symulator” — 17 kliknięć na `/lexarena`, intencja niezgodna z ofertą
(`prace-20260903.md` § 8).

| Grupa fraz (przykład) | Kto jest widoczny [Z, WebSearch] | Strona e-kancelaria.app | Problemy, które blokują pozycję | Szansa [O] |
|---|---|---|---|---|
| lokalne „adwokat rozwód [miasto]” | lokalne kancelarie z imiennym adwokatem, agregatory (oferteo.pl) | 105 stron miasto×temat | P-06, P-05, brak lokalizacji fizycznej (bez GBP) | **bardzo niska** niezależnie od liczby stron |
| lokalno-proceduralne „sąd okręgowy [miasto] wydział rodzinny” | — nie badano | częściowo na stronach miasto×temat | P-06 (treść), P-16 (tytuły), P-07 | średnia po przebudowie (R-3.01) |
| „art. [n] [kodeks]” | bazy z komentarzem (pwrz.pl, lexlege.pl, arslege.pl), KIRP | 66 artykułów | P-01, P-16, P-08 | niska bez komentarza; średnia po R-3.03 |
| informacyjne „głowy”: pozew o rozwód, alimenty jak uzyskać | kancelarie z blogiem, sądy BIP, serwisy jednotematyczne | poradniki ogólne | P-05, P-07, P-17, P-13 | niska–średnia (YMYL) w krótkim terminie |
| długi ogon „pismo”: sprzeciw od nakazu zapłaty wzór, odwołanie od wypowiedzenia wzór | urzędy, wzory, serwis jednotematyczny | poradniki (część) lub brak | P-18, P-08, P-05 | **średnia — przewaga: gotowe pismo** |
| konsumenckie: parking pod marketem, reklamacja | media i fora, mało kancelarii | 1 poradnik z ruchem | P-18, P-08 | **wysoka** (niższa bariera YMYL) |
| terminowe: fundusz alimentacyjny próg | — nie badano | sekcja poradnika | P-03, P-14 | wysoka w oknie 01.10 przy poprawnej treści |
| produktowe: prawnik AI, porada prawna online | AI-legaltech, platformy z prawnikami, gov.pl | strona główna | P-21, P-04, P-13 | niska |
| markowe: e-kancelaria.app | inne produkty o nazwie „e-Kancelaria” | strona główna | P-21 | średnia po R-3.05, R-3.09 |

**Mechanizmy wpływu na pozycje:** (1) strona niezindeksowana nie ma pozycji — dotyczy P-01 i części
P-06; (2) w YMYL o kolejności decydują sygnały rzetelności (P-02, P-03, P-04, P-05) — konkurenci
rankujący na frazy rodzinne i spadkowe mają imiennych adwokatów; (3) brak hubów i słabe linkowanie
(P-07, P-08) rozprasza sygnały tematu; (4) kanibalizacja (P-17) — do potwierdzenia eksportem
zapytanie × strona; (5) metadane (P-16) wpływają na CTR, a pośrednio na widoczność.

**Jak zmierzyć:** GSC Skuteczność 16 mies. (R-1.01), Planer słów kluczowych z istniejącego konta Ads
i raport „Wyszukiwane hasła” (R-1.02), lista śledzonych 40 fraz sprawdzana co miesiąc w Google.pl
(incognito, lokalizacja PL). Kolumnę wolumenu w mapie fraz (agent 5 § 6) uzupełnić przed R-2.02.

---

## 8. Analiza wpływu na konwersję

### 8.1. Co wiemy [Z]

| Fakt | Źródło |
|---|---|
| Żadna płatność produkcyjna nie przeszła (stan 03.09) | `audyt-witryny-20260903.md` § 10.1 |
| 02.09: 37 wejść na formularz, 1 przejście do kasy; 03.09: 72 wejścia na formularz, 0 przejść do kasy | `prace-20260903.md` § 8 |
| Do 04.09 koszyk resetował wybór pakietu do `pro` („najlepsze wyjaśnienie zerowej konwersji”); poprawka jest w bieżącym wydaniu (`initialPlanId` w `serwis/current/.next/static/chunks/1q496hiiufg40.js`, wydanie `2026-09-07-p9-wejscia-prezentacja`) | `kontrola-20260904.md`; pomiar 10.09 |
| Google Ads: 379 unikalnych kliknięć, 322 w dniu 04.09 i 62 w 05.09, potem 0–3 dziennie; 96% ląduje na `/` | `ruch-ads-podsumowanie.txt` |
| CSP blokuje zdarzenie tagu konwersji Ads (`pagead2.googlesyndication.com` poza `connect-src`, `next.config.ts:85`) | pakiet 01 |
| `funnel_events` (Worker `/track`) nie zapisuje źródła ruchu — nie da się przypisać konwersji do wejść organicznych | QA U-8 |
| Wejścia organiczne: `/` ≈ 29%, poradnik o parkingu ≈ 18%, pojedyncze strony usług i prawne | QA § 3 #22 |

**Nie znamy:** liczby konwersji po 04.09, współczynnika konwersji ruchu organicznego i płatnego,
wartości klienta. Dane lejka są w `/administracja` i `funnel_events` (D1) — do pozyskania od Operatora
(§ 12).

### 8.2. Wpływ problemów SEO na konwersję

| Problem | Mechanizm | Kierunek [O] |
|---|---|---|
| P-04 fikcyjne opinie | ryzyko utraty zaufania użytkownika, który rozpozna nieweryfikowalne opinie; ryzyko regulacyjne | usunięcie może chwilowo zmniejszyć „dowód społeczny”, ale usuwa ryzyko prawne; zastępstwo: `/przyklad-analizy` (realny wynik) |
| P-05, P-10 deklaracje bez pokrycia | rozbieżność „zespół prawników” wobec produktu AI podważa wiarygodność przed płatnością | jawna informacja o udziale AI i recenzencie wspiera decyzję zakupową w YMYL |
| P-02, P-03 błędy merytoryczne | użytkownik z nakazem zapłaty trafia na uchylony przepis; nieaktualna kwota podważa zaufanie do analizy | negatywny |
| P-07 brak hubów | ruch z fraz ogólnych nie ma strony docelowej ze ścieżką do zlecenia | potencjał niewykorzystany |
| P-06 szablon miast | strony celują w intencję „adwokat w mieście”, której produkt online nie spełnia — niedopasowanie intencji obniża konwersję nawet przy ruchu | przebudowa na intencję proceduralną lepiej odpowiada produktowi „pismo” |
| P-18 długi ogon „pismo” | intencja „zrób to sam” jest najbliższa ofercie (gotowe pismo) | najwyższy potencjał konwersji ruchu organicznego [O] |
| P-20 wydajność | LCP 4,2 s na stronie głównej — tam ląduje 96% ruchu płatnego | umiarkowany wpływ na współczynnik odrzuceń |
| P-12, U-8 pomiar | bez źródła w lejku i z blokowanym tagiem Ads nie da się wycenić ruchu organicznego ani optymalizować kampanii | warunek wszelkiej oceny (R-2.12, poza SEO) |

**Wniosek:** dziś wąskim gardłem sprzedaży nie jest SEO, lecz wolumen ruchu (organiczny szczątkowy,
płatny skokowy) i niepotwierdzona konwersja lejka. SEO może stać się kanałem pozyskania dopiero po
indeksacji stron o intencji „pismo” i konsumenckiej; do tego czasu sprzedaż zależy od Ads [O].

---

## 9. Analiza ryzyka biznesowego

| Ryzyko | Prawdopodob. [O] | Skutek | Problemy | Ograniczenie (zadanie) |
|---|---|---|---|---|
| **Roszczenia lub działanie regulatora z tytułu fikcyjnych opinii** (kwalifikację prawną potwierdza prawnik, QA S-19) | średnie | kara, negatywny rozgłos, utrata zaufania | P-04 | usunięcie w W1 (R-1.04) |
| **Szkoda użytkownika z błędnej informacji prawnej** (uchylony przepis, nieaktualny próg) | średnie | reklamacje, reputacja, odpowiedzialność | P-02, P-03 | R-1.07, R-1.10 przed 30.09 |
| **Ocena całej domeny YMYL jako niskiej jakości** (cienkie i szablonowe strony ≈ 73% mapy) | średnie–wysokie | trwała niska widoczność, wypadanie kolejnych stron | P-01, P-06 | R-1.08, R-3.01–R-3.03 |
| **Zależność pozyskania klientów od Google Ads** | pewne (stan) | koszt pozyskania rośnie przy każdym tygodniu bez indeksacji | P-11, P-13 | cała roadmapa; pomiar R-2.12 |
| **Kompromitacja w mediach** (szacunki Legal Atlas „do cytowania”) | niskie dziś, rośnie z PR | korekty, spalone relacje | P-10 | R-1.05 przed jakimkolwiek PR |
| **Sztuczny profil linków pod presją szybkich wyników** | średnie | działanie ręczne Google | P-22 | polityka R-2.11 |
| **Wydanie SEO blokuje sprzedaż** (precedens 02.09: 7 wydań w kilka godzin dwukrotnie zablokowało sprzedaż) | średnie | utrata przychodu | proces | pakiety wydań, kontrola `payment_method_types` = 0, R-0.03 |
| **Utrata historii kodu** — 4 repozytoria bez zdalnej kopii (E0-02, krytyczna) | niskie, skutek katastrofalny | brak możliwości wycofania zmian SEO | Etap 0 | R-0.02 przed pierwszym wydaniem |
| **Awaria mostu LEX → 404 na adresach z mapy** | średnie po wzroście pobrań | wypadanie adresów z indeksu | P-09 | R-2.01 przed R-2.05 |
| **Rozmycie marki przez homonimy** | wysokie | zapytania markowe trafiają do konkurencji | P-21 | R-3.05, R-3.09 |
| **Brak recenzenta prawnego** | nieznane | przesunięcie Etapów 3–5 (ścieżka krytyczna) | P-05 | R-1.11; wariant rezerwowy na PK-1 |
| **Masowa produkcja treści AI oceniona jako *scaled content abuse*** | średnie przy złym tempie | ryzyko dla całej domeny | P-18 | limit fal, recenzja, fala po indeksacji poprzedniej (S-15) |
| **Wygaśnięcie certyfikatu TLS** (26.10.2026) | niskie (`certbot.timer` aktywny) | przerwa HTTPS | — | kontrola na PK-2 |

---

## 10. Roadmapa naprawcza

Pełny plan: **`08-roadmapa-wdrozeniowa.md`** (zadania R-0.01…R-5.08, KPI, monitorowanie, ryzyka,
zależności, zasady stałe). Poniżej streszczenie i pełna tabela Etapu 1.

### 10.1. Pięć etapów

| Etap | Okres | Cel | Zadania główne | Punkt kontrolny |
|---|---|---|---|---|
| 0 — warunki wstępne | 10–16.09.2026 (równolegle) | bezpieczne wydania i wiarygodny pomiar | R-0.02 replika Git (decyzja wobec „zakazu kopii”), R-0.03 procedura wdrożenia z plikiem `WYDANIE` (SHA), R-0.01 dostęp do danaco-data, R-0.04 synchronizacja konfiguracji | przed W1 |
| **1 — krytyczne** | 10.09 – 24.09.2026 | usunąć fałsz i błędy, zawęzić indeks strefy przepisów, stan wyjściowy pomiaru | R-1.01…R-1.11 (tabela 10.2) | **PK-1: 24.09.2026** |
| 2 — wysoki priorytet | 24.09 – 10.10.2026 | odporność strefy przepisów, huby, linkowanie, daty, E-E-A-T | R-2.01 ISR, R-2.03 canonical, R-2.04 huby, R-2.05 linkowanie, R-2.06, R-2.07 `lastmod`, R-2.08 autorzy i recenzja, R-2.09 próg po 01.10, R-2.10 raport tygodniowy, R-2.11 polityka linków | PK-2: 12.10.2026 |
| 3 — średnioterminowe | 10.10 – 10.12.2026 | nowe szablony miasto×temat i artykułu przepisu, dane strukturalne, wydajność, encja | R-3.01 pilot 5 stron, R-3.02 pozostałe 100, R-3.03 szablon przepisu i partia 1, R-3.04–R-3.06, R-3.07 fala „pismo”, R-3.08 klaster konsumencki, R-3.09–R-3.14 | PK-3: 10.12.2026 |
| 4 — skalowanie | 10.12.2026 – 10.03.2027 | bramka 90 dni dla stron miejskich, kolejne partie, pierwsze zasoby linkowalne | R-4.01 bramka 90 dni, R-4.02 partie przepisów, R-4.03 fala „pytanie”, R-4.04 raport #1, R-4.05 kalkulator #1 | PK-4: 10.03.2027 |
| 5 — strategia wzrostu | 10.03 – 10.09.2027 | autorytet tematyczny w klastrach o niższej barierze YMYL | R-5.01 klastry, R-5.02 narzędzia, R-5.03 uczelnie/pro bono (tylko przy działającym programie), R-5.04 raporty, R-5.05 kalendarz zmian prawa, R-5.08 przegląd roczny | PK-5: 10.09.2027 |

**Ścieżka krytyczna:** recenzent (R-1.11) → E-E-A-T (R-2.08) → szablony treści (R-3.01, R-3.03) →
fale treści i PR. Każdy tydzień opóźnienia R-1.11 przesuwa Etapy 3–5. Pozostałe zależności
twarde: R-2.01 przed R-2.05; R-1.08 przed R-2.05 i R-3.03; R-2.03 przed R-2.04; R-1.04, R-1.05,
R-2.08, R-2.11 przed jakimkolwiek PR.

### 10.2. Etap 1 — pełna tabela zadań (10.09 – 24.09.2026)

Czas w dniach roboczych jednej osoby, szacunek [S] z liczby plików do zmiany; czas oczekiwania na
decyzję lub recenzję podany osobno. Wpływ SEO to ocena mechanizmu, nie prognoza liczbowa.

| ID | Opis | Uzasadnienie | Prio | Wpływ SEO | Czas [S] | Trudność | Właściciel | Oczekiwany rezultat (KPI: stan → cel) |
|---|---|---|---|---|---|---|---|---|
| R-1.01 | **Eksporty GSC — stan wyjściowy (do 12.09):** Strony (widok ogólny + filtr każdego segmentu `sitemap/0…4.xml`), wykres dzienny i „Szczegóły weryfikacji” dla „wykryta” i „zeskanowana”, Statystyki indeksowania 90 dni (hosty `@`, `www.`, `api.`), Mapy witryn, Linki, Skuteczność 16 mies. (zapytanie × strona), CWV, Bezpieczeństwo i ręczne działania, Sprawdzanie adresu URL (art. 118 KC, `/przepisy/kodeks-cywilny`, `/rozwod/katowice`, `/dla-mediow`); w Mapach witryn zostawić tylko indeks | P-12; luki U-1, U-2, U-3; rozstrzygnięcie daty „29.08” (G-02) i weryfikacji (G-03) | P2 | pośredni, wysoki — bez tego nie da się ocenić żadnego wdrożenia | 0,5 d | niska | Operator; specjalista SEO (aneks do `03`) | liczbowy stan wyjściowy per segment; eksporty 9/9; data „75 od 29.08” rozstrzygnięta |
| R-1.02 | **Konta narzędzi bezpłatnych:** Bing Webmaster Tools (import z GSC, indeks map), Ahrefs Webmaster Tools, Google Alerts („e-kancelaria.app”, „Danaco Holding Group”); Planer słów kluczowych i raport „Wyszukiwane hasła” z kampanii 04–05.09 | P-12, P-13 (pomiar profilu), P-17; luka U-7 | P2 | pośredni | 0,5 d | niska | Operator; specjalista SEO | BWT i AWT zweryfikowane; kolumna „wolumen” w mapie fraz uzupełniona; pierwsze dane o domenach odsyłających |
| R-1.03 | **Dziennik i obserwator:** `$host $scheme` w `log_format` (`conf.d/e-kancelaria-wspolne.conf:10-13`); dobowy zrzut zweryfikowanego Googlebota z retencją ≥ 90 dni; własne sondy z UA `e-kancelaria-audyt/1.0`; osobne liczniki dla `art-*`, kodeksów, hubów, miasto×temat, poradników; alarm 429/5xx/404 dla robota na adresie z mapy; filtr skanerów w zestawieniu ruchu | P-12, P-27 (alarm), G-14 | P2 | pośredni, wysoki (miernik całej roadmapy) | 1–1,5 d | średnia | administrator serwera (po R-0.01, R-0.04) | retencja 7 → ≥ 90 dni; żądania z UA „Googlebot” spoza Google 608/902 → 0; `$host` w 100% wpisów |
| R-1.04 | **Usunięcie 5 fikcyjnych opinii** i H2 „Sprawy, które pomogliśmy wygrać” (`src/data/social-proof.ts:3-33`, `SocialProof.tsx:20-60`); ewentualnie odsyłacz do `/przyklad-analizy`; opinie tylko z weryfikacją zakupu | P-04; usunięcie nie zależy od kwalifikacji prawnej (S-19) | **P1** | średni (zaufanie YMYL na stronie z 233 linkami z treści); usuwa ryzyko prawne | 0,5 d | niska | Operator (decyzja); programista Next.js | 5 → 0 opinii bez weryfikacji zakupu (OB — HTML `/`) |
| R-1.05 | **Materiały prasowe według stanu faktycznego:** usunąć ofertę cytowania Legal Atlas (`legal-atlas.ts:5` wobec `dla-mediow/page.tsx:78`), obietnice nieistniejących white papers, zdjęć, wywiadów (`:114`, `:348`); pro bono — data według stanu (`pro-bono/page.tsx:139`), bez „Pierwszy model 1-for-1” (`:112`); jedne ceny „od” z `plans.ts`; „20+ miast” → 15; usunąć „76%” i liczby bez źródła | P-10; bezwzględny warunek wstępny P-13 | P2 (termin QA: 1. tydzień) | niski dziś, wysoki dla PR | 1–1,5 d | niska | Operator (fakty); programista Next.js; PR (przegląd) | twierdzenia bez pokrycia na `/dla-mediow`, `/pro-bono`, w Atlasie → 0 |
| R-1.06 | **Deklaracje bez pokrycia:** „zespół prawników i inżynierów” (`o-nas/page.tsx:23`, `:137`), „Cytujemy źródła — zawsze” (`:58`) — usunąć albo sformułować zgodnie ze stanem do czasu R-2.08 | P-05 (część tania) | **P1** | średni (wiarygodność) | 0,5 d | niska | Operator; programista Next.js | deklaracje bez pokrycia 2 → 0 |
| R-1.07 | **Korekty merytoryczne strefy przepisów:** (1) usunąć art. 480 i 491 KPC z `AKTY_PRZEPISOW` (`przepisy.ts:28`) — adresy `noindex, follow`, `legislationLegalForce: NotInForce`, wskazanie następcy; (2) odsyłacz „sprzeciw od nakazu zapłaty” (`przepisy-tematu.ts:32`) na właściwy przepis — **dobór potwierdza radca prawny**, a bez niego odsyłacz usunąć; (3) `art-18-3a` z 301 z `art-183a` i `permanentRedirect()` dla wariantów wielkości liter; (4) normalizacja indeksów górnych KP; (5) literówka „Elemety”; (6) `legislationDate` = data uchwalenia; (7) test budowy: każdy artykuł z listy ma tekst i status „obowiązuje”; (8) weryfikacja sygnatury III CZP 45/19 | P-02, P-24 | **P1** | średni (rzetelność YMYL; poprawne linkowanie 15 stron usług) | 1,5–2 d + 0,5 d recenzji | niska–średnia | programista Next.js; radca prawny (pkt 2 i 8) | uchylone w `AKTY_PRZEPISOW` 2 → 0; anchor „sprzeciw…” → art. 480: 15 → 0; test budowy zielony; `/ART-118` → 301/308 |
| R-1.08 | **Decyzja o zakresie indeksu strefy przepisów (do 14.09), wdrożenie w W1.** W indeksie i segmencie 4 zostają hub `/przepisy` i 6 kodeksów; 66 artykułów (dziś żaden nie ma treści własnej) dostaje `noindex, follow` przez `czyArtykulIndeksowany` (`przepisy.ts:56`) i schodzi z mapy (wariant zalecany A); 21 artykułów z 16 linkami wchodzącymi idzie do pierwszej partii R-3.03. Adresów strefy nie zmieniać | P-01; QA § 8 | **P1** | wysoki (66 cienkich adresów poza kolejką; ochrona oceny jakości domeny YMYL) | 1 d decyzji + 0,5 d wdrożenia | niska | Operator, redaktor prawny (decyzja); programista Next.js | segment 4: 73 → 7 adresów; mapa 243 → 177, wszystkie 200; licznik „wykryta” w GSC może spadać powoli (`noindex` działa po pobraniu) |
| R-1.09 | **Nowa bramka nurtu D:** bramkę D-4 („2–3 tygodnie obserwacji segmentu 4 w GSC”) zastąpić miernikami z dziennika — unikalne artykuły i strony usług pobrane w tygodniu, udział przejść do „zindeksowana”; powiązania D-5 przed bramką (R-2.05); lista „nie robić” (roadmapa § 9) | P-11 | P2 | pośredni, wysoki (odblokowuje etapy D) | 0,5 d | niska | Operator; specjalista SEO | decyzja zapisana; D-5 odblokowane |
| R-1.10 | **Próg Funduszu Alimentacyjnego:** łatka `20260904-prog-alimentacyjny.patch` na `/porady/alimenty-jak-uzyskac` — do 30.09.2026 obowiązuje 1209 zł, od 01.10.2026 — 1665 zł, pole „stan prawny na”; radca prawny potwierdza pozostałe kwoty; jedno zgłoszenie w „Sprawdzaniu adresu URL” | P-03 (twardy termin 30.09) | **P1** | średni (błąd YMYL na adresie z listy GSC; okno zapytań wokół 01.10) | 0,5 d + recenzja | niska | redaktor prawny/radca prawny; programista Next.js; Operator (zgłoszenie) | kwota zgodna ze stanem prawnym na 30.09 i 01.10, wdrożona najpóźniej 29.09 |
| R-1.11 | **Recenzent prawny — start procesu:** radca prawny lub adwokat z numerem wpisu; zakres (poradniki, huby, strony miejskie, przepisy, PR), czas recenzji, zgoda na publikację imienia, nazwiska i numeru wpisu, zgłaszanie błędów | P-05 — warunek dla P-01, P-06, P-13; ścieżka krytyczna planu | **P1** | wysoki pośrednio (E-E-A-T YMYL) | 5–10 d kalendarzowych (umowa) | średnia (organizacyjna) | Operator | umowa lub zgoda do PK-1 albo nowa data i wariant rezerwowy |

**Warunki wstępne Etapu 1 (z Etapu 0):** R-0.02 (replika Git; E0-02 krytyczna — historia istnieje
w jednym egzemplarzu) i R-0.03 (procedura wdrożenia, plik `WYDANIE` z SHA, instancja próbna na porcie
4001) — przed wydaniem W1; R-0.01 i R-0.04 — przed R-1.03.

**Pakiety wydań Etapu 1:** 11–12.09 — R-1.01, R-1.02, R-0.02, R-0.03 (bez wydania); do 14.09 —
decyzja R-1.08, zlecenie R-1.11, potwierdzenia prawnika; **W1 (15–17.09)** — R-1.04 + R-1.05 +
R-1.06 + R-1.07 + R-1.08 (+ R-1.10, jeśli recenzja gotowa), **bez podbijania `DATA_STANU`**;
17–22.09 — R-0.01 → R-0.04 → R-1.03, R-1.09; **W2 najpóźniej 24.09 (nieprzekraczalnie 29.09)** —
R-1.10, jeśli nie weszło w W1.

**PK-1 (24.09.2026) — warunki zamknięcia:** W1 wdrożone i wpisane do dziennika z SHA; ponowny obchód:
0 fikcyjnych opinii, 0 uchylonych przepisów w indeksie, segment 4 = 7 adresów, mapa 177 adresów,
wszystkie 200; eksporty GSC w `dokumentacja/`; dziennik z retencją i `$host`; próg alimentacyjny
wdrożony lub zaplanowany na ≤ 29.09 z potwierdzeniem prawnika; recenzent pozyskany albo przyjęty
wariant rezerwowy.

---

## 11. Czego nie obiecujemy

**Nie obiecujemy liczby wejść, pozycji ani terminu pełnej indeksacji.** Nie ma dziś danych, z których
dałoby się to rzetelnie wyliczyć (ruch = Σ wolumen frazy × CTR pozycji; wolumenów i pozycji brak).
Wszystkie cele liczbowe w roadmapie oznaczone [S] są celami roboczymi, nie prognozą. Decyzja
o indeksacji należy do Google — możemy usunąć przeszkody i wzmocnić sygnały, nie wymusić wynik.

**Realistyczne czasy reakcji Google** (na podstawie pomiaru i dokumentacji, nie gwarancji):

| Zmiana | Kiedy Google to zobaczy | Na czym opieramy |
|---|---|---|
| `noindex` na 66 artykułach (R-1.08) | dopiero po pobraniu każdego adresu; przy ≈ 4,5 strony HTML/dobę licznik „wykryta” może spadać tygodniami — to nie porażka | mechanizm `noindex`; G-05 |
| Poprawki treści na 7 stronach „zeskanowanych” | pierwsze pobranie po zgłoszeniu zwykle w ciągu dni; zmiana stanu w raporcie — odczyt +14/+28 dni, bez obietnicy wyniku | roadmapa R-3.01; opóźnienie raportu GSC |
| Nowe huby tematów (R-2.04) | pierwsze pobranie widoczne w dzienniku; stan w GSC po 4–8 tygodniach | roadmapa R-2.04 |
| Partia wzbogaconych artykułów (R-3.03) | stan partii w GSC po 3–6 tygodniach | roadmapa R-3.03 |
| Pełny przegląd 243 adresów przy obecnym popycie | co najmniej ≈ 54 dni — **rząd wielkości**, szacunek liniowy 243 / 4,5 bez ponownych odwiedzin (QA S-20); w praktyce dłużej | G-05 |
| Weryfikacja poprawki w GSC | poprzednia trwała 98 dni (30.05 → 05.09) i nie przyspieszyła obchodu | G-03 |
| Ocena stron miasto×temat po przebudowie | bramka danych po 90 dniach od hubów (≈ od 05.01.2027); strona niezindeksowana dostaje +60 dni, a nie wyrok | R-4.01 |
| Profil linków | cele 12-miesięczne (40–70 domen, w tym redakcyjnych 10–20) to cele robocze [S], zależne od jakości zasobów i PR | agent 4 § 7.2 |
| Wyniki rozszerzone | FAQ w wynikach tylko dla serwisów rządowych i medycznych (od 08.2023), HowTo wycofane, `Legislation` bez wyniku rozszerzonego — poprawki schematów dają poprawność encji, nie wygląd SERP | QA § 5 |
| Core Web Vitals | sygnał umiarkowany; poprawa LCP nie rozwiąże indeksacji | QA § 5, P-20 |

Nie obiecujemy też, że **żadna** strona nie wypadnie z indeksu po zmianach — zawężenie strefy przepisów
jest świadome, a aktualizacje algorytmu (core update) mogą powodować wahania niezależne od naszych
wdrożeń; dziennik wdrożeń ma pozwolić je odróżnić.

---

## 12. Dane do pozyskania od Operatora

| # | Dane | Po co | Metoda | Termin |
|---|---|---|---|---|
| D-1 | GSC Indeksowanie → Strony: widok ogólny i filtr każdego segmentu `sitemap/0…4.xml`, eksport listy zaindeksowanych | stan wyjściowy per segment (U-1); skala P-06 | przycisk „Eksportuj” (CSV / Arkusze) | do 12.09 |
| D-2 | Wykres dzienny powodu „wykryta — niezindeksowana” i „zeskanowana — niezindeksowana” | rozstrzygnięcie daty „29.08” (G-02) | eksport → arkusz „Wykres” | do 12.09 |
| D-3 | „Szczegóły weryfikacji” obu powodów | który zestaw „przeszedł” 05.09 (G-03); postęp weryfikacji z 07.09 | zakładka weryfikacji → eksport | do 12.09 |
| D-4 | Statystyki indeksowania (90 dni) z podziałem według odpowiedzi, typu pliku, celu, typu Googlebota; hosty `@`, `www.`, `api.` | historia sprzed 01.09, której nie ma w dziennikach | Ustawienia → Statystyki indeksowania | do 12.09 |
| D-5 | Mapy witryn — stan, data odczytu, liczba wykrytych adresów per segment | czy Google odczytał segment 4 | Mapy witryn | do 12.09 |
| D-6 | Skuteczność 16 mies.: zapytania, strony, urządzenia, daty; filtry `/przepisy`, `/porady/`, wzorce miast | pozycje, CTR, kanibalizacja (U-2, P-17) | Skuteczność → eksport | do 12.09, potem co tydzień |
| D-7 | Linki (zewnętrzne i wewnętrzne), „Najnowsze linki” | profil linków (P-13), zamiast metryk narzędzi płatnych | Linki → eksport | do 12.09, potem co miesiąc |
| D-8 | Podstawowe wskaźniki internetowe, HTTPS, Bezpieczeństwo i ręczne działania | CWV terenowe (U-4), wykluczenie kary ręcznej | zrzuty | do 12.09 |
| D-9 | Sprawdzanie adresu URL z testem aktywnym: art. 118 KC, `/przepisy/kodeks-cywilny`, `/rozwod/katowice`, `/dla-mediow` | „Wykryto przez”, canonical wybrany przez Google, render mobilny (U-3) | zrzuty | do 12.09 |
| D-10 | Bing Webmaster Tools, Ahrefs Webmaster Tools, Google Alerts | drugie i trzecie źródło linków; wzmianki | zakładanie kont (bezpłatne) | do 12.09 |
| D-11 | Planer słów kluczowych (istniejące konto Ads `AW-18428421445`) i raport „Wyszukiwane hasła” z kampanii 04–05.09 | wolumeny fraz; kolejność klastrów | Google Ads | do 12.09 |
| D-12 | Dane lejka i sprzedaży od 04.09 (`/administracja`, `funnel_events`, Stripe): wejścia na `/zgloszenie`, przejścia do kasy, płatności | ocena konwersji (§ 8); punkt odniesienia | eksport z panelu | do PK-1 |
| D-13 | Decyzje: usunięcie opinii (R-1.04), zakres indeksu przepisów (R-1.08), fakty do `/dla-mediow` i `/pro-bono` (R-1.05), zbiory `noindex` i `/mapa-strony` (R-2.06), `/instytucje/jednostka/*` (R-3.13) | warunek wydania W1 i W4 | decyzja pisemna | do 14.09 (W1) |
| D-14 | Recenzent prawny z numerem wpisu (R-1.11) i potwierdzenia: następca art. 480 KPC w linkowaniu, kwoty alimentacyjne, sygnatura III CZP 45/19 | P-02, P-03, P-05 | umowa / zlecenie | do 14.09 (potwierdzenia), PK-1 (umowa) |
| D-15 | Decyzja wobec „zakazu kopii” — replika Git na danaco-data (R-0.02); dostęp do danaco-system i danaco-data (R-0.01) | bezpieczeństwo wydań; stan mostu LEX i obserwatora | decyzja + klucz SSH | przed W1 |
| D-16 | Pole źródła ruchu w `zbieraj.py`/`funnel_events` (decyzja RODO) i poprawka CSP dla tagu Ads (R-2.12) | powiązanie SEO z konwersją (U-8) | decyzja Operatora | Etap 2 |
| D-17 | Klucz API do CrUX/PageSpeed Insights | dane terenowe CWV (U-4) | Google Cloud, projekt z kluczem | Etap 3 |

---

## 13. Zasady dokumentowania wdrożeń

Każde wdrożenie wynikające z tego audytu dokumentuje się w **`10-dziennik-wdrozen-seo.md`** — jeden
wpis na wydanie, dopisany w dniu wdrożenia, **przed** kontrolą powdrożeniową. Wdrożenie bez wpisu nie
jest uznane za wykonane.

| Pole | Treść | Przykład |
|---|---|---|
| Identyfikator | zadanie roadmapy i problem | `R-1.04 / P-04` |
| Data i godzina | czas UTC przełączenia `current` | `2026-09-16 07:30 UTC` |
| Commit / wydanie | SHA w repozytorium głównym, nazwa katalogu w `serwis/releases/`, tag `wydanie/<data>-<nazwa>`; SHA zapisany w pliku `WYDANIE` wydania | `abc1234`, `2026-09-16-w1` |
| Zmiana | pliki i konfiguracja | `src/data/social-proof.ts`, `SocialProof.tsx` |
| Przewidywany wpływ SEO | mechanizm i spodziewany kierunek, **bez obietnic liczbowych** | „usunięcie sygnału fałszu na stronie głównej; wpływ pośredni na zaufanie YMYL” |
| Miernik | wskaźnik mierzalny wprost | żądania zweryfikowanego Googlebota do strefy; licznik w kubełku GSC; liczba adresów w segmencie mapy; wejścia organiczne bez skanerów |
| Stan wyjściowy | wartość miernika w dniu wdrożenia | stan z 10.09 w `10-dziennik-wdrozen-seo.md` lub z eksportów R-1.01 |
| Termin kontroli | odczyty **+7, +14, +28 dni** z datami kalendarzowymi; źródło (GSC, dobowy zrzut Googlebota, obserwator indeksacji, ponowny obchód) | `+7: 23.09, +14: 30.09, +28: 14.10` |
| Wycofanie | polecenie przywracające poprzedni stan | przełączenie `current` → `prev`, tag poprzedniego wydania |
| Wynik | uzupełniany przy każdej kontroli; odchylenie od przewidywań opisane wprost | — |

**Reguły:**

1. Jedno wydanie = pakiet zadań uzgodniony przed budową (precedens 02.09). Przed przełączeniem
   `current`: ponowny obchód całej mapy (statusy, canonical, robots, `lastmod`), a dla stron treści —
   bramka shingli; kontrola `payment_method_types` = 0 i `npm test`.
2. Stan wyjściowy mierzy się tą samą metodą co kontrolę (ta sama sonda z UA `e-kancelaria-audyt/1.0`,
   najwyżej 1 żądanie na sekundę; ten sam filtr skanerów w ruchu).
3. Skutki własnych wdrożeń odróżnia się od zewnętrznych (aktualizacje algorytmu) przez daty w dzienniku
   — bez reakcji hurtowych na wahania.
4. Każde „Poproś o zindeksowanie” zapisuje się w dzienniku z adresem i datą; wyłącznie pojedynczo i po
   realnej zmianie treści.
5. Odchylenie wyniku od przewidywania na odczycie +28 dni wymaga decyzji na najbliższym punkcie
   kontrolnym (PK-1…PK-5): kontynuować, skorygować albo wycofać.

---

**Stan dokumentu:** raport końcowy Etapu 1 audytu. **Zmiany nie zostały wdrożone i czekają na
akceptację Operatora.** Po akceptacji pierwszym krokiem są eksporty GSC (R-1.01) i warunki wstępne
R-0.02, R-0.03; pierwsze wydanie SEO (W1) planowane jest na 15–17.09.2026.

Danaco Core CRS v1.0.0 / © Danaco Holding Group — audyt SEO e-kancelaria.app, raport końcowy, 10.09.2026
