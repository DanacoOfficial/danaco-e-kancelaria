---
name: ekancelaria-audyt-seo-roadmapa-20260910
description: >-
  Roadmapa wdrożeniowa SEO e-kancelaria.app w pięciu etapach (0–14 dni, 14–30 dni, 1–3 mies.,
  3–6 mies., 6–12 mies.) na podstawie scalonej listy problemów QA P-01…P-29 i raportów 02–06.
  Warunki wstępne z Etapu 0 (repozytoria, wdrożenia), zadania R-x.yy z właścicielem, czasem,
  trudnością, zależnościami, miernikiem i metodą monitorowania; pakiety wydań, ryzyka i punkty
  kontrolne.
date: 10.09.2026
status: plan do akceptacji Operatora — żadne zadanie nie zostało wykonane; audyt był wyłącznie odczytem
---

# Roadmapa wdrożeniowa SEO e-kancelaria.app (10.09.2026 – 10.09.2027)

## 1. Założenia

**Diagnoza, na której opiera się plan** (`07-qa-weryfikacja.md` § 1): blokady technicznej nie ma.
Indeksację ogranicza niski popyt Google na pobieranie: 36 pobrań HTML (23 unikalne adresy)
w ≈ 8,5 doby, 0 pobrań stron artykułów przepisów (`surowe/googlebot-zweryfikowany.log`). Za tym
stoją: treść bez wartości dodanej (P-01), szablonowość 105 stron miasto×temat (P-06), słabe spięcie
linkami (P-08), brak sygnałów zaufania YMYL (P-04, P-05, P-10) i brak linków zewnętrznych (P-13).
Z tego wynika kolejność: **najpierw usunąć to, co szkodzi (fałsz, błędy, cienkie adresy w mapie),
potem spiąć strukturę, dopiero potem skalować treść i pozyskiwać linki.**

**Kalendarz etapów** (dzień 0 = 10.09.2026):

| Etap | Okres | Charakter | Punkt kontrolny |
|---|---|---|---|
| 0 — warunki wstępne | 10–16.09.2026, równolegle z Etapem 1 | repozytoria, procedura wdrożenia, pomiar | przed pierwszym wydaniem SEO |
| 1 — krytyczne | 10.09 – 24.09.2026 | ryzyka prawne i YMYL, zakres indeksu, pomiar wyjściowy | **PK-1: czw. 24.09.2026** |
| 2 — wysoki priorytet | 24.09 – 10.10.2026 | odporność strefy przepisów, huby, linkowanie, daty, E-E-A-T | **PK-2: pon. 12.10.2026** |
| 3 — średnioterminowe | 10.10 – 10.12.2026 | nowe szablony (miasto×temat, przepis), dane strukturalne, wydajność, encja | **PK-3: czw. 10.12.2026** |
| 4 — skalowanie widoczności | 10.12.2026 – 10.03.2027 | bramka 90 dni, kolejne partie treści, pierwsze zasoby linkowalne | **PK-4: śr. 10.03.2027** |
| 5 — strategia wzrostu | 10.03 – 10.09.2027 | klastry, narzędzia, PR, przegląd roczny | **PK-5: pt. 10.09.2027** |

**Konwencje:**

- **Priorytet zadania** dziedziczy skalę QA (P1 krytyczny … P4 niski) z problemu, który zadanie
  rozwiązuje.
- **Wpływ SEO:** wysoki / średni / niski — ocena mechanizmu według wytycznych Google i ustaleń
  audytu, a nie prognoza liczbowa.
- **Czas wykonania** podaję w dniach roboczych jako szacunek **[S]**. Wynika z liczby plików do
  zmiany (ścieżki z raportów 02–07) oraz z nakładów L § 8.1 dla zadań PR. Czas oczekiwania na decyzję
  lub recenzję podaję osobno.
- **Trudność:** niska (dane lub 1–2 pliki, bez ryzyka regresji), średnia (nowa trasa, szablon,
  konfiguracja serwera), wysoka (przebudowa szablonu na wielu stronach, praca redakcyjna z recenzją).
- **KPI** podaję jako „stan wyjściowy → oczekiwany kierunek lub próg”. Stan wyjściowy pochodzi
  z pomiaru 10.09 (`10-dziennik-wdrozen-seo.md`, pakiet 01, QA § 3). Progi binarne (np. „0 × 404 na
  adresach z mapy”) są kryteriami odbioru. Liczby celu oznaczone [S] są celami roboczymi, nie
  obietnicą wyniku.
- **Metody monitorowania** (skróty w tabelach):
  - **GSC** — Search Console, raporty wskazane w zadaniu;
  - **DZ** — dobowy zrzut zweryfikowanego Googlebota (odwrotny DNS z potwierdzeniem w przód),
    po wdrożeniu R-1.03;
  - **OI** — obserwator indeksacji (`obserwator-indeksacji.sh`, danaco-data), po rozszerzeniu
    w R-1.03;
  - **OB** — ponowny obchód mapy skryptem `surowe/pelny_crawl.py`, najwyżej 1 żądanie na sekundę,
    UA audytowe;
  - **RRT** — Rich Results Test i Schema Markup Validator;
  - **LH** — Lighthouse mobile.
- Każde wydanie dostaje wpis w `10-dziennik-wdrozen-seo.md` z SHA, miernikiem, stanem wyjściowym
  i terminami odczytu +7/+14/+28 dni.

## 2. Warunki wstępne z Etapu 0 (reorganizacja repozytoriów i wdrożeń)

Etap 0 (`00-etap0-raport-srodowiska.md`) nie jest zadaniem SEO. Jest nim jednak tam, gdzie od
niego zależy bezpieczeństwo wydań i wiarygodność pomiaru. Poniższe kroki muszą poprzedzić
wskazane zadania SEO. Pozostałe kroki Etapu 0 wykonuje się poza oknami wydań SEO.

| ID | Działanie (krok planu Etapu 0) | Nieprawidłowość | Blokuje | Właściciel | Czas [S] | Kontrola |
|---|---|---|---|---|---|---|
| R-0.01 | Pomiar hostów danaco-system i danaco-data oraz dostęp do nich z sesji wdrożeniowej (krok 0) | E0-11, ograniczenie raportu E0 | R-1.03 (obserwator na danaco-data), R-2.01 (most LEX i OOM na danaco-data) | Operator, administrator serwera | 0,5 d | spis ścieżek monitoringu i lustra |
| R-0.02 | `git fsck` i replika lustrzana R1–R4 na danaco-data (krok 1); **decyzja Operatora wobec „zakazu kopii”** | **E0-02 (krytyczna)** | **każdą zmianę kodu SEO** — historia istnieje dziś w jednym egzemplarzu | Operator (decyzja), administrator serwera | 0,5 d | SHA głów zgodne w lustrze |
| R-0.03 | Procedura wdrożenia i `wdroz.sh` na aktualne ścieżki, plik `WYDANIE` z SHA w każdym wydaniu, tag `wydanie/<data>-<nazwa>`, instancja próbna na porcie 4001 (krok 4) | E0-04, E0-10 | **pierwsze wydanie SEO** (W1); dziennik wdrożeń wymaga SHA; test R-2.01 wymaga instancji próbnej. Kontrola powdrożeniowa z `PROWADZENIE-ekancelaria.md` § 6.3 wskazuje nieistniejącą ścieżkę `/srv/e-kancelaria/current` | programista Next.js, administrator serwera | 1 d | wydanie próbne na 4001; `WYDANIE` zawiera SHA |
| R-0.04 | Synchronizacja `infrastruktura/` (R3) ze stanem produkcji: vhost, `conf.d`, jednostki, mosty (kroki 2–3 dla R3) | E0-05 | **każdą zmianę nginx:** R-1.03, R-2.07 (nagłówki), R-3.12. Zmiana w nginx tylko na jawnej różnicy wobec repozytorium | administrator serwera | 1 d | `diff` z `/etc` pusty |
| R-0.05 | Scalenie R2 → `aplikacja/` metodą `subtree` (krok 2) | E0-01 | nie blokuje: `subtree` zachowuje commity, więc zmiany SEO w R2 przejdą z historią. Wykonać w oknie bez wydań, najlepiej między W1 a W3 | programista Next.js | 0,5 d | diff drzew = pusty; budowa z `aplikacja/` |
| R-0.06 | Porządki: `/var/www/e-kancelaria-statyczne` → `serwis/statyczne`, usunięcie 11 wydań i kopii (kroki 5–8) | E0-06 … E0-09 | nic nie blokuje, ale **nie w dniu wydania SEO**. Retencja: zachować `.next/static` poprzedniego wydania ≥ 7 dni (P-25) | administrator serwera | 1 d | 200 na 5 zasobach statycznych; brak nowych 404 w DZ |

**Kolejność:** R-0.02 i R-0.03 przed W1 (docelowo 11–14.09), R-0.01 i R-0.04 przed R-1.03,
R-0.05 i R-0.06 w oknach między wydaniami.

## 3. ETAP 1 — Krytyczne działania (0–14 dni: 10.09 – 24.09.2026)

**Cel etapu:** usunąć z witryny treści fałszywe i błędne merytorycznie, zawęzić indeks strefy
przepisów do adresów z wartością i ustalić mierzalny stan wyjściowy. Zadania są tanie
i w większości nie wymagają nowych szablonów.

### 3.1. Zadania

| ID | Zadanie | Uzasadnienie | Prio | Wpływ SEO | Czas [S] | Trudność | Właściciel | Zależy od |
|---|---|---|---|---|---|---|---|---|
| R-1.01 | **Eksporty GSC — stan wyjściowy** (do 12.09) według G § 7. (a) Indeksowanie → Strony: widok ogólny i filtr każdego segmentu `sitemap/0…4.xml`. (b) Wykres dzienny i „Szczegóły weryfikacji” dla „wykryta” i „zeskanowana”. (c) Statystyki indeksowania, 90 dni, z podziałem na odpowiedź, typ pliku, cel i hosty `@`, `www.`, `api.`. (d) Mapy witryn. (e) Linki. (f) Skuteczność, 16 mies., zapytanie × strona. (g) CWV. (h) Bezpieczeństwo i ręczne działania. (i) Sprawdzanie adresu URL z testem aktywnym dla art. 118 KC, `/przepisy/kodeks-cywilny`, `/rozwod/katowice`, `/dla-mediow`. W „Mapach witryn” zostawić tylko `sitemap-index.xml` | P-12; luki U-1, U-2, U-3; rozstrzygnięcie G-02/G-03 | P2 | pośredni, wysoki: bez tego nie da się ocenić żadnego wdrożenia | 0,5 d | niska | Operator; specjalista SEO (odczyt, aneks do 03) | — |
| R-1.02 | **Konta narzędzi bezpłatnych:** Bing Webmaster Tools (import z GSC, przesłanie indeksu map; IndexNow opcjonalnie), Ahrefs Webmaster Tools, Google Alerts („e-kancelaria.app”, „Danaco Holding Group”). Planer słów kluczowych dla fraz z O § 8 i K § 6 oraz raport „Wyszukiwane hasła” z kampanii 04–05.09 | P-12, P-13 (pomiar profilu), P-17; U-7 | P2 | pośredni | 0,5 d | niska | Operator; specjalista SEO | — |
| R-1.03 | **Dziennik i obserwator:** (1) `$host $scheme` w `log_format` (`conf.d/e-kancelaria-wspolne.conf:10-13`); (2) dobowy zrzut zweryfikowanego Googlebota do `logi/` z retencją ≥ 90 dni (E0 poz. 24); (3) własne sondy z UA `e-kancelaria-audyt/1.0` zamiast „Googlebot”; (4) w obserwatorze osobne liczniki dla `art-*`, kodeksów, hubów, miasto×temat i poradników — dziś `przepisy_robot` liczy łącznie z hubem; (5) alarm: zweryfikowany Googlebot dostał 429, 5xx albo 404 na adresie z mapy; (6) filtr skanerów (`/.git`, `*.php`, znane IP) w zestawieniu ruchu organicznego | P-12, P-27 (alarm), G-14 | P2 | pośredni, wysoki (miernik całej roadmapy) | 1–1,5 d | średnia | administrator serwera | R-0.01, R-0.04 |
| R-1.04 | **Usunięcie 5 fikcyjnych opinii** i H2 „Sprawy, które pomogliśmy wygrać” (`src/data/social-proof.ts:3-33`, `SocialProof.tsx:20-60`). W zamian — o ile w ogóle — odsyłacz do `/przyklad-analizy`. Opinie dopiero z weryfikacją zakupu. Kwalifikację prawną potwierdza radca prawny, ale usunięcie od niej nie zależy (S-19) | P-04 | P1 | średni (zaufanie YMYL na stronie z 233 linkami z treści); usuwa ryzyko prawne | 0,5 d | niska | Operator (decyzja), programista Next.js | R-0.03 |
| R-1.05 | **Materiały prasowe według stanu faktycznego.** Usunąć ofertę cytowania Legal Atlas (`legal-atlas.ts:5` „realistic placeholder” wobec `dla-mediow/page.tsx:78`). Usunąć obietnice nieistniejących white papers, zdjęć i wywiadów (`:114`, `:348`). Pro bono: data startu według stanu faktycznego (`pro-bono/page.tsx:139`), bez „Pierwszy model 1-for-1” (`:112`). Ujednolicić ceny „od” z `plans.ts`. „20+ miast” → 15. Usunąć „76%” i inne liczby bez źródła | P-10; bezwzględny warunek wstępny P-13 | P2 (termin QA: 1. tydzień) | niski dziś, wysoki dla PR później | 1–1,5 d | niska | Operator (fakty), programista Next.js, PR (przegląd) | R-0.03 |
| R-1.06 | **Deklaracje bez pokrycia:** „zespół prawników i inżynierów” (`o-nas/page.tsx:23`, `:137`) i „Cytujemy źródła — zawsze” (`:58`) przy 0 linkach zewnętrznych w `<main>` poradników. Usunąć albo sformułować zgodnie ze stanem, do czasu R-2.08 | P-05 (część tania) | P1 | średni (Trustworthiness) | 0,5 d | niska | Operator, programista Next.js | R-0.03 |
| R-1.07 | **Korekty merytoryczne strefy przepisów.** (1) Usunąć art. 480 i 491 KPC z `AKTY_PRZEPISOW` (`przepisy.ts:28`). Adresy zostają jako `noindex, follow` z `legislationLegalForce: NotInForce` i wskazaniem następcy. (2) Odsyłacz „sprzeciw od nakazu zapłaty” (`przepisy-tematu.ts:32`, 15 stron `/nakaz-zaplaty/*`) na właściwy przepis — **dobór potwierdza radca prawny** (O-02 wskazuje art. 505 lub 480² KPC). (3) `art-18-3a` z 301 z `art-183a` oraz `permanentRedirect()` dla wariantów wielkości liter (`ART-118`). (4) Normalizacja indeksów górnych w tekstach KP. (5) Literówka „Elemety” (art. 922 KC). (6) `legislationDate` = data uchwalenia, stan w `legislationDateVersion`. (7) Test budowy: każdy artykuł z listy ma niepusty tekst i status „obowiązuje”. (8) Weryfikacja sygnatury III CZP 45/19 na stronie precedensu | P-02, P-24 | P1 | średni (rzetelność YMYL, poprawne linkowanie 15 stron usług) | 1,5–2 d + 0,5 d recenzji | niska–średnia | programista Next.js; radca prawny (pkt 2 i 8) | R-0.03; R-1.11 (pkt 2 i 8, można przez prawnika doraźnie) |
| R-1.08 | **Decyzja o zakresie indeksu strefy przepisów** (do 14.09) i wdrożenie w W1. W indeksie i segmencie 4 mapy zostają: hub `/przepisy`, 6 kodeksów i artykuły z treścią własną — dziś **żaden** artykuł jej nie ma. Pozostałe 66 dostają `noindex, follow` przez `czyArtykulIndeksowany` (`przepisy.ts:56`) i schodzą z segmentu 4. **Wariant zalecany (A):** wszystkie 66 do czasu wzbogacenia; 21 artykułów z IN = 16 idzie do pierwszej partii R-3.03. Linki ze 105 stron usług do tych 21 zostają, bo służą użytkownikowi i będą ścieżką ponownego pobrania. **Wariant B:** 21 zostaje w mapie, a R-3.03 musi wtedy wyprzedzić R-2.05. Nie zmieniać adresów strefy | P-01; QA § 8 | P1 | wysoki (usuwa 66 cienkich adresów z kolejki; chroni ocenę jakości domeny YMYL) | 1 d decyzji + 0,5 d wdrożenia | niska | Operator, redaktor prawny (decyzja); programista Next.js | R-1.07 (w tym samym wydaniu) |
| R-1.09 | **Nowa bramka nurtu D i reguły postępowania.** Bramkę D-4 („2–3 tygodnie obserwacji segmentu 4 w GSC”, `stan-wykonania-20260902.md`) zastąpić miernikami z DZ/OI: unikalne artykuły i strony usług pobrane w tygodniu oraz udział przejść do „zindeksowana”. Powiązania (D-5) wykonać przed bramką (R-2.05). Przyjąć listę „nie robić” z § 9 | P-11 | P2 | pośredni, wysoki (odblokowuje etapy D) | 0,5 d | niska | Operator; specjalista SEO | R-1.03 |
| R-1.10 | **Próg Funduszu Alimentacyjnego:** wdrożyć łatkę `/srv/danaco/_propozycje-20260904/20260904-prog-alimentacyjny.patch` na `/porady/alimenty-jak-uzyskac`: do 30.09.2026 obowiązuje 1209 zł, od 01.10.2026 — 1665 zł, z polem „stan prawny na”. Radca prawny potwierdza też pozostałe kwoty na stronie (świadczenie, 900/1000 zł — `PROWADZENIE-ekancelaria.md` § 4). Potem jedno zgłoszenie w „Sprawdzaniu adresu URL” | P-03 | P1 (twardy termin) | średni (błąd YMYL na adresie z listy GSC; okno zapytań wokół 01.10) | 0,5 d + recenzja | niska | redaktor prawny/radca prawny, programista Next.js, Operator (zgłoszenie) | R-0.03 |
| R-1.11 | **Recenzent prawny — start procesu:** radca prawny lub adwokat z numerem wpisu. Zakres (poradniki, huby, strony miejskie, przepisy, materiały PR), czas na recenzję, zgoda na publikację imienia, nazwiska i numeru wpisu, sposób zgłaszania błędów. Bez tego nie ruszają R-2.08, R-3.01, R-3.03 i P-13 | P-05 (warunek dla P-01, P-06, P-13) | P1 | wysoki pośrednio (E-E-A-T YMYL) | 5–10 d kalendarzowych (umowa) | średnia (organizacyjna) | Operator | — |

### 3.2. Kolejność i pakiety wydań

Zasada z `PROWADZENIE-ekancelaria.md` § 6.1: wdrożenie uzgadnia się przed budową, a zmiany łączy
w pakiety. 02.09 siedem wydań w kilka godzin dwukrotnie zablokowało sprzedaż.

1. **11–12.09:** R-1.01, R-1.02 (Operator; bez wydania); R-0.02, R-0.03.
2. **do 14.09:** decyzja R-1.08; zlecenie R-1.11; potwierdzenie prawnika dla R-1.07 pkt 2 i R-1.10.
3. **Wydanie W1 (15–17.09):** R-1.04 + R-1.05 + R-1.06 + R-1.07 + R-1.08, plus R-1.10, jeśli
   recenzja kwot jest gotowa. **`DATA_STANU` nie podbijać** (§ 9) — prawdziwy `lastmod` przychodzi
   w R-2.07. Kontrola: `npm test`, kontrole z procedury (po R-0.03), OB na 243 adresach.
4. **17–22.09:** R-0.01 → R-0.04 → R-1.03; R-1.09.
5. **Wydanie W2 (najpóźniej 24.09, nieprzekraczalnie 29.09):** R-1.10, jeśli nie weszło w W1.

### 3.3. Rezultat i pomiar

| ID | Oczekiwany rezultat | KPI (stan → cel) | Monitorowanie |
|---|---|---|---|
| R-1.01 | liczbowy stan wyjściowy per segment; rozstrzygnięte „75 od 29.08” | eksporty 9/9 wykonane; aneks w `03-…md` | GSC |
| R-1.02 | drugie i trzecie źródło danych o linkach; wolumeny fraz | BWT i AWT zweryfikowane; kolumna „wolumen” w K § 6 uzupełniona | BWT, AWT, Planer |
| R-1.03 | wiarygodny, trwały dziennik robota | retencja: 7 dni → ≥ 90 dni; żądania z UA „Googlebot” spoza Google: 608/902 → 0 w DZ; `$host` w 100% wpisów | DZ, OI |
| R-1.04 | brak fikcyjnych opinii | 5 → 0 opinii bez weryfikacji zakupu | OB (HTML `/`) |
| R-1.05 | materiały prasowe zgodne z faktami | twierdzenia bez pokrycia na `/dla-mediow`, `/pro-bono`, w Atlasie (lista L-05…L-07, L-11, O-18) → 0 | OB, przegląd PR |
| R-1.06 | deklaracje zgodne ze stanem | 2 → 0 | OB |
| R-1.07 | brak uchylonych przepisów w indeksie i linkowaniu | uchylone w `AKTY_PRZEPISOW`: 2 → 0; anchor „sprzeciw…” → art. 480: 15 → 0; test budowy zielony; `/ART-118` → 308/301 | OB, `npm test` |
| R-1.08 | segment 4 tylko z adresami o wartości | segment 4: 73 → 7 adresów; 66 artykułów `noindex, follow`. Licznik „wykryta” w GSC może spadać powoli — `noindex` działa dopiero po pobraniu, więc to nie jest porażka | OB, GSC Mapy witryn (segment 4) |
| R-1.09 | bramka D mierzy to, co się dzieje | decyzja zapisana; D-5 odblokowane | — |
| R-1.10 | poprawna kwota przed 30.09 | kwota zgodna ze stanem prawnym 30.09 i 01.10 | GSC Sprawdzanie adresu URL; OB |
| R-1.11 | recenzent pozyskany | umowa lub zgoda do PK-1 albo nowa data i wariant rezerwowy | — |

### 3.4. Ryzyka etapu

| Ryzyko | Skutek | Ograniczenie |
|---|---|---|
| Brak decyzji Operatora (R-1.04, R-1.08) — sprawy otwarte od 03.09 | etap nie zamyka się; ryzyko prawne trwa | decyzje z domyślnym wariantem zalecanym; termin 14.09 |
| Brak prawnika do R-1.07 pkt 2 i R-1.10 | uchylony przepis w linkowaniu; kwota po terminie | R-1.07 pkt 1, 3–7 wdrożyć bez czekania; w pkt 2 **usunąć** odsyłacz do art. 480 zamiast zgadywać następcę (zasada z `stan-wykonania-20260902.md`: błędna liczba jest gorsza niż brak zmiany) |
| Zmiana nginx bez zsynchronizowanego repozytorium | rozjazd konfiguracji, przestój | R-0.04 przed R-1.03; `nginx -t`, praca na jawnej różnicy |
| `noindex` odebrany jako „utrata” 73 adresów | presja na cofnięcie | adresy nie były pobrane ani indeksowane (0 pobrań w DZ) — nic się nie traci; wracają partiami w R-3.03 |
| Wydanie W1 łamie sprzedaż (precedens 02.09) | utrata przychodu | kontrola powdrożeniowa z § 6.3 procedury (po R-0.03) i `payment_method_types` = 0 |

### 3.5. Punkt kontrolny PK-1 (czw. 24.09.2026)

Warunki zamknięcia etapu:

1. W1 wdrożone i wpisane do dziennika z SHA.
2. OB: 0 opinii fikcyjnych, 0 uchylonych przepisów w indeksie, segment 4 = 7 adresów, 243 → 177 adresów
   w mapie, wszystkie 200.
3. Eksporty GSC w `dokumentacja/`.
4. DZ działa z retencją i `$host`.
5. Próg alimentacyjny wdrożony albo zaplanowany na ≤ 29.09 z potwierdzeniem prawnika.
6. Recenzent pozyskany albo przyjęty wariant rezerwowy.

**Decyzja na PK-1:** czy Etap 2 rusza w pełnym zakresie. Bez recenzenta R-2.08 przesuwa się,
a R-2.04 rusza z treścią istniejącą.

## 4. ETAP 2 — Działania wysokiego priorytetu (14–30 dni: 24.09 – 10.10.2026)

**Cel etapu:** strefa przepisów odporna na awarię mostu, powstaje brakujący poziom hierarchii
(huby), a linkowanie i daty dają Google wiarygodne sygnały. Start E-E-A-T na stronach.

### 4.1. Zadania

| ID | Zadanie | Uzasadnienie | Prio | Wpływ SEO | Czas [S] | Trudność | Właściciel | Zależy od |
|---|---|---|---|---|---|---|---|---|
| R-2.01 | **ISR i rozróżnienie awarii od braku** w `src/app/przepisy/[akt]/[artykul]/page.tsx`: zamiast `force-dynamic` (`:16`) — `revalidate = 86400` i `generateStaticParams` z listy. `src/lib/przepisy.ts:15-30`: awaria lub timeout → wyjątek (5xx), brak jednostki → `notFound()` (`:59`). Opcjonalnie `proxy_cache_use_stale` w nginx. Test na instancji próbnej z zatrzymanym `ekancelaria-most-przepisy`: 200 albo 5xx, **nigdy 404** | P-09, T-17 | P2 (QA: przed P-08, do 30.09) | średni (chroni adresy z mapy przy pierwszym pobraniu; `x-nextjs-cache`, ETag) | 2–3 d | średnia | programista Next.js; administrator serwera (test, nginx) | R-0.03 (port 4001); R-0.01 (stan danaco-data, OOM) |
| R-2.02 | **Mapa fraz v1:** jedna fraza główna na stronę według O § 8 (hub = ogólna i transakcyjna, poradnik = informacyjna, miasto = lokalno-proceduralna), wolumeny z R-1.02, sprawdzenie w eksporcie zapytanie × strona z R-1.01. Wynik wiąże tytuły w R-2.04 i R-3.05 | P-17, U-2 | P3 (warunek R-2.04) | średni (ogranicza kanibalizację przy tworzeniu hubów) | 2 d | niska | specjalista SEO | R-1.01, R-1.02 |
| R-2.03 | **Canonical per strona** (`'./'` względem `metadataBase` zamiast globalnego `layout.tsx:63-64`) i jedno `meta robots` w `not-found.tsx`. Test: canonical = własny adres dla całej mapy | P-23 | P4, ale warunek R-2.04 (nowa trasa bez własnego canonical dziedziczy canonical strony głównej) | niski dziś, wysoki dla nowych tras | 0,5–1 d | niska | programista Next.js | R-0.03 |
| R-2.04 | **Huby 7 tematów:** `src/app/[topic]/page.tsx` z `generateStaticParams` z `topics`, `dynamicParams = false`, własnym canonical, tytułem z R-2.02. Treść przewodnika: procedura, koszty, FAQ ogólne — przeniesione ze stron miejskich, które oczyści R-3.01. Do tego mapa 15 miast, przepisy (tylko indeksowane), poradniki, precedensy. 7 adresów w segmencie 3. Okruszki Start › Temat › Temat w mieście spójne w widoku (`[topic]/[miasto]/page.tsx:253-257`) i `BreadcrumbList` (`:193-197`). Recenzję dopisać, gdy R-1.11 da recenzenta | P-07; K § 9 fala 1 | P2 | wysoki (strona pod frazę ogólną, rodzic dla 105 stron, miejsce na treść wspólną z P-06) | 3–5 d + redakcja | średnia | programista Next.js; redaktor prawny; specjalista SEO | R-2.02, R-2.03 |
| R-2.05 | **Linkowanie wewnętrzne (D-5)** z istniejących danych (`PRZEPISY_TEMATU`, `PORADY.kategoria`): (1) poradnik → hub i poradniki klastra (dziś poradnik → poradnik 3/15); (2) hub → 15 miast i szprychy; (3) `/porady` pogrupowane według klastrów; (4) 5 poradników bez `kategoria` (`porady.ts:27-37`) przypięte; (5) artykuł → hub, poradniki, przepisy sąsiednie, odesłania z tekstu jako linki; (6) poradnik → artykuł przepisu **tylko do artykułów w indeksie** — w wariancie A od R-3.03 | P-08; K § 8 | P2 | wysoki (jedyna tania dźwignia popytu na pobieranie, P-11) | 2–4 d | średnia | programista Next.js; specjalista SEO (reguły anchorów) | R-2.01, R-2.04, R-1.08 |
| R-2.06 | **Linki do adresów zablokowanych i `noindex`:** `/przepisy/szukaj` w nawigacji i stopce (242 strony; `Navbar.tsx:454`, `Footer.tsx:74`) → `/przepisy`. 105 anchorów „w wyszukiwarce Danaco LEX” (`[topic]/[miasto]/page.tsx:455`) → bez linku albo `/przepisy`. Z `/przepisy` usunąć linki do zbiorów `noindex, nofollow` albo zdjąć im `noindex`, jeśli mają być publiczne. Jawna decyzja o `/mapa-strony`. **Bez wewnętrznego `nofollow`** (S-12) | P-19 | P3 (te same pliki co R-2.05) | średni | 1 d | niska | programista Next.js; Operator (decyzja o zbiorach i `/mapa-strony`) | R-2.05 (jedno wydanie) |
| R-2.07 | **Daty i mapa witryny:** `lastmod` dla każdego adresu z daty realnej zmiany treści (pole daty w danych albo data ostatniego commitu pliku źródłowego), zamiast `DATA_STANU` (`sitemap.ts:53`); usunąć `changeFrequency`/`priority`. Na stronach miejskich zamiast „Ostatnia aktualizacja: `new Date()`” (`[topic]/[miasto]/page.tsx:229`) data z tego samego źródła co `lastmod` i `dateModified`. Osobne pola „stan prawny na” i „data recenzji”. `robots.txt`: tylko `Sitemap: /sitemap-index.xml` (`public/robots.txt:15-19` do usunięcia); `poweredByHeader: false`. **Odstępstwo od QA:** `new Date()` usuwam tu, a nie w R-3.01, bo P-14 wymaga spójności widoku z `lastmod` w tym samym wydaniu | P-14, P-29 | P3 | średni (`lastmod` wiarygodny = sygnał ponownego pobrania; koniec sztucznej świeżości YMYL) | 1,5–2 d | niska–średnia | programista Next.js | R-2.04 (nowe adresy w mapie) |
| R-2.08 | **E-E-A-T na stronach:** `/autorzy/<osoba>` (uprawnienia, numer wpisu, `sameAs` do samorządu), `/redakcja` (kto pisze, kto recenzuje, udział AI, zgłaszanie błędów). `Person` + `reviewedBy` + `lastReviewed` zamiast samego `Organization` (`src/lib/schema.ts:57-60`). Widoczne „Sprawdził / stan prawny na”. Cytowanie ISAP (ELI) i orzeczeń z sygnaturą. Pierwsza partia recenzji: `/porady/alimenty-jak-uzyskac` i `/porady/rozwod-krok-po-kroku` (z listy „zeskanowane”), potem poradniki rodzinne i spadkowe. Po recenzji jedno zgłoszenie w „Sprawdzaniu adresu URL” na każdy adres | P-05; O § 11 | P1 | wysoki (warunek konieczny rankingu YMYL; prawdopodobny składnik „zeskanowana — niezindeksowana” [O]) | 2–3 d kodu + recenzja 1–2 d na poradnik | średnia–wysoka | programista Next.js; radca prawny; redaktor prawny | R-1.11 |
| R-2.09 | **Próg alimentacyjny po 01.10:** treść na stan od 01.10.2026 (1665 zł), data zmiany i „stan prawny na”. Jedno zgłoszenie adresu | P-03 | P1 | niski–średni | 0,5 d | niska | redaktor prawny, programista Next.js, Operator | R-1.10 |
| R-2.10 | **Raport tygodniowy nowej bramki:** co poniedziałek z DZ/OI — unikalne adresy HTML pobrane w tygodniu według typu, pobrania `art-*`, 404/429/5xx dla robota, pobrania segmentów mapy; raz na 2 tygodnie liczniki GSC. Wpis do dziennika wdrożeń przy odczytach +7/+14/+28 | P-11, P-12 | P2 | pośredni | 0,5 d + 0,5 h/tydz. | niska | specjalista SEO; administrator serwera | R-1.03, R-1.09 |
| R-2.11 | **Spisana polityka linków:** `rel="sponsored"` dla materiałów płatnych, bez kupowania i wymiany linków, między witrynami Danaco tylko linki markowe z uzasadnieniem, widżety `nofollow` (S-14), disavow tylko przy dowodzie schematu | P-22 | P3 (prewencja przed PR) | pośredni (chroni przed działaniem ręcznym) | 0,5 d | niska | Operator; specjalista SEO; PR | — |
| R-2.12 | *Zadanie towarzyszące, poza SEO:* powiązanie ruchu z konwersją. `connect-src` w CSP bez `pagead2.googlesyndication.com` (`next.config.ts:85`) blokuje zdarzenia Ads; pole źródła ruchu w `zbieraj.py` (decyzja Operatora, RODO) | U-8 | — | brak bezpośredniego; umożliwia wycenę ruchu organicznego | 0,5–1 d | niska | programista Next.js; Operator | — |

### 4.2. Kolejność i pakiety wydań

1. **24–29.09:** R-2.01 (test na 4001) i R-2.03 → **wydanie W3**. R-2.02 (praca SEO bez wydania)
   i R-2.11 równolegle.
2. **30.09–06.10:** R-2.04 + R-2.05 + R-2.06 + R-2.07 → **wydanie W4** (jedno wydanie: huby,
   linki i `lastmod` powinny wejść razem, żeby daty w mapie od razu opisywały nową strukturę).
3. **01.10:** R-2.09 (małe wydanie W5 albo część W4, jeśli W4 wypada 01–02.10).
4. **od 29.09 co tydzień:** R-2.10. R-2.08 według postępu recenzji — kod w W4, treści recenzowane
   w kolejnych wydaniach.

### 4.3. Rezultat i pomiar

| ID | Oczekiwany rezultat | KPI (stan → cel) | Monitorowanie |
|---|---|---|---|
| R-2.01 | artykuł z mapy nigdy nie zwraca 404 z powodu awarii | test z zatrzymanym mostem: 404 → 0; `x-nextjs-cache` na artykułach: brak → obecny; 404 na adresach z mapy dla robota: 0 | test 4001, DZ (alarm z R-1.03) |
| R-2.02 | każda strona ma jedną frazę główną | 0 par stron o tej samej frazie głównej w mapie fraz | arkusz mapy fraz; GSC zapytanie × strona |
| R-2.03 | nowe trasy nie dziedziczą canonical strony głównej | trasy z canonical ≠ własny URL: 36 → 0; `meta robots` na 404: 2 → 1 | OB |
| R-2.04 | 7 hubów w indeksie, spójna hierarchia | huby 200: 0/7 → 7/7; okruszki widok = JSON-LD na 105/105; pierwsze pobranie hubów przez robota (DZ); stan hubów w GSC po 4–8 tyg. | OB, DZ, GSC Strony (segment 3) |
| R-2.05 | klastry widoczne w grafie linków | poradnik → poradnik: 3/15 → 15/15; poradniki bez klastra: 5 → 0; linki poradnik → hub: 0 → 15; unikalne strony usług i poradników pobrane przez robota w tygodniu — stan z pierwszego raportu R-2.10 → wzrost; G proponuje próg „> 30 unikalnych stron HTML/tydz.” [S] | OB (`strony.json`), DZ |
| R-2.06 | brak linków do zablokowanych adresów | strony z linkiem do `/przepisy/szukaj`: 242 → 0; anchory do zablokowanego celu: 105 → 0 | OB (linki spoza mapy) |
| R-2.07 | wiarygodne daty | adresy z identycznym `lastmod`: 239/243 → wyłącznie adresy rzeczywiście zmienione tego samego dnia; `new Date()` w widoku: 105 → 0; wiersze `Sitemap` w robots: 6 → 1 | OB (`mapa-*.xml`), GSC Mapy witryn |
| R-2.08 | osoba odpowiedzialna za treść YMYL | poradniki z `reviewedBy` i datą recenzji: 0/15 → ≥ 2/15 do PK-2 i 15/15 do PK-3 [S]; `/autorzy`, `/redakcja` 200 | OB, RRT, GSC (2 adresy z listy „zeskanowane”) |
| R-2.09 | treść aktualna po 01.10 | kwota i data zgodne ze stanem prawnym | OB; wejścia organiczne na adres (dziennik) |
| R-2.10 | decyzje oparte na danych z dziennika | raport co tydzień, 0 pominiętych tygodni | DZ, OI, GSC |
| R-2.11 | zasady przed pierwszym PR | dokument przyjęty przez Operatora | — |

### 4.4. Ryzyka etapu

| Ryzyko | Skutek | Ograniczenie |
|---|---|---|
| ISR przy awarii mostu serwuje przestarzałą wersję przepisu | nieaktualny tekst w YMYL | `revalidate` 24 h, data wersji widoczna (`legislationDateVersion`); przy zmianie ustawy rewalidacja ręczna |
| Hub powiela treść 15 stron miejskich do czasu R-3.01 | chwilowa duplikacja wewnętrzna | okres przejściowy ≤ 2 mies.; R-3.01 usuwa treść wspólną ze stron miejskich |
| Hub bez recenzenta | słabszy sygnał E-E-A-T | treść istniejąca (już publiczna), recenzja dopisana w R-2.08; hub nie czeka |
| Wydanie W4 duże (4 zadania) | trudniejsze wycofanie | tag `wydanie/*` (R-0.03), wycofanie całości przez `current` → `prev`; OB 250 adresów przed przełączeniem |
| Kuszące „podbicie” `lastmod` wszystkich adresów przy W4 | Google przestaje ufać `lastmod` domeny | data tylko tam, gdzie treść realnie się zmieniła (strony miejskie zmienione przez okruszki i link do huba — tak; pozostałe — nie) |
| Certyfikat TLS ważny do 26.10.2026 | przerwa HTTPS | `certbot.timer` aktywny; na PK-2 sprawdzić, czy odnowienie nastąpiło (≈ 30 dni przed wygaśnięciem) |

### 4.5. Punkt kontrolny PK-2 (pon. 12.10.2026)

Warunki zamknięcia etapu:

1. W3 i W4 wdrożone i w dzienniku.
2. Test mostu zaliczony; 0 × 404 i 0 × 5xx dla robota na adresach z mapy od W3.
3. 7 hubów 200 i w segmencie 3; okruszki spójne.
4. OB: 0 linków do `/przepisy/szukaj`, `lastmod` zróżnicowany.
5. Co najmniej 2 raporty tygodniowe R-2.10.
6. `/autorzy` i `/redakcja` online, jeśli jest recenzent.
7. Treść alimentów w stanie z 01.10.

**Decyzja na PK-2:** kolejność przebudowy stron miasto×temat (tematy według danych R-1.01/R-2.02)
i skład pierwszej partii artykułów (R-3.03).

## 5. ETAP 3 — Optymalizacje średnioterminowe (1–3 miesiące: 10.10 – 10.12.2026)

**Cel etapu:** nowe szablony treści dla dwóch największych bloków mapy (105 stron miasto×temat,
66 artykułów) z bramką jakości w wydaniu. Porządek w danych strukturalnych i metadanych,
wydajność, encja marki. Przygotowanie zasobów linkowalnych.

### 5.1. Zadania

| ID | Zadanie | Uzasadnienie | Prio | Wpływ SEO | Czas [S] | Trudność | Właściciel | Zależy od |
|---|---|---|---|---|---|---|---|---|
| R-3.01 | **Nowy szablon miasto×temat i pilot.** Szablon według O § 13: treść wspólna tylko na hubie; na stronie sekcje lokalne i proceduralne — sąd i wydział, właściwość, biuro podawcze, e-Biuro Podawcze/EPU, instytucje, pytania lokalne po recenzji; tytuł proceduralny („pozew do SO Katowice”); jeden `Service` + `WebPage`. Bramka shingli w kontroli wydania: udział wspólnych shingli ≥ 50% albo < 600 słów własnych → `noindex, follow` i poza mapą. To heurystyka wewnętrzna, nie norma Google (S-16). Pilot: 5 stron z listy „zeskanowane” (`/rozwod/katowice`, `/prawo-pracy/warszawa`, `/spadki/poznan`, `/windykacja/gdynia`, `/rozwod/wroclaw`), potem po jednym zgłoszeniu w „Sprawdzaniu adresu URL” | P-06; K-03 | P1 | wysoki (43% mapy; ryzyko *doorway* / *scaled content*) | 5–8 d szablonu + 1 d redakcji na stronę + recenzja | wysoka | programista Next.js; redaktor prawny; radca prawny (86 par `cityProfiles.ts`, wydziały sądów — `twierdzenia-prawne-tresci-miejskich-20260904.md` § 3); specjalista SEO (bramka) | R-2.04, R-2.08, R-1.11 |
| R-3.02 | **Przebudowa pozostałych 100 stron miasto×temat** partiami po temacie (15 stron), w kolejności z PK-2. Każda partia przechodzi bramkę shingli. Strona, która jej nie przejdzie, nie trafia do mapy. **Bez masowego `noindex`** (S-11) | P-06 | P1 | wysoki | 2–3 d na temat + recenzja | wysoka | jw. | R-3.01 (wynik pilota) |
| R-3.03 | **Szablon artykułu przepisu i partia 1.** Szablon według O § 12: H1 z przedmiotem przepisu, „W skrócie”, objaśnienie, „W praktyce”, orzecznictwo z bazy z sygnaturą, pytania, powiązane przepisy, odsyłacze do huba i poradnika, recenzent, stan prawny. `<header>`/`<article>`, sekcje jako h2 (P-28). `Legislation` według T-06 i `BreadcrumbList` (P-15). Title/description z tematu (P-16, `[artykul]/page.tsx:29-38`, `:77-81`). Huby kodeksów: wstęp, spis według działów. Partia 1: 10–20 z 21 artykułów o IN = 16, po recenzji. Powrót do segmentu 4 z prawdziwym `lastmod`, linki poradnik → artykuł (R-2.05 pkt 6) | P-01, P-08, P-15, P-16, P-28 | P1 | wysoki (przewaga nad ISAP/LexLege: objaśnienie i orzecznictwo) | 4–6 d szablonu + 0,5–1 d redakcji i recenzji na artykuł | wysoka | programista Next.js; redaktor prawny; radca prawny | R-1.07, R-1.08, R-2.01, R-2.08 |
| R-3.04 | **Dane strukturalne — model encji:** graf z `@id` (`#organizacja`, `#website`); bez globalnego `LegalService` i `SearchAction` (`layout.tsx:88-90`, `:168`); strony usług: jeden `Service` + `WebPage`, bez `Article` i drugiego `Service`; usunąć resztkowe `HowTo` (`porady/sprawa-spadkowa-polsko-niemiecka-2026/page.tsx:123`); `BreadcrumbList` zgodny z widokiem na wszystkich typach stron | P-15 | P3 | średni (jednoznaczne encje, okruszki w SERP) | 2–3 d | średnia | programista Next.js; specjalista SEO (walidacja) | R-2.04, R-2.08 (`Person`) |
| R-3.05 | **Metadane pozostałe:** 31 tytułów > 60 znaków (maks. `/instytucje` 73), 2 opisy > 160, H1 strony głównej ≈ 130 znaków, `og:image` na `/zgloszenie` i `/instytucje`. Tytuł strony głównej z wyróżnikiem marki („e-kancelaria.app” w pełnej formie, funkcja) | P-16, P-21 (część) | P3 | średni (CTR; zapytania markowe) | 1–1,5 d | niska | specjalista SEO (treść); programista Next.js | R-2.02 |
| R-3.06 | **Wydajność:** diagnoza Render Delay 2,4–2,7 s (bundle analyzer, `dynamic()` poniżej zgięcia, komponenty serwerowe); `preload: false` dla JetBrains Mono i mniej wag Cormorant (`layout.tsx:21-41`); tag Ads po zgodzie albo `lazyOnload`; `useReportWebVitals` (RUM); CrUX/PSI z kluczem API. Preload tła `SubpageHero` **nie** jest priorytetem (S-7) | P-20; U-4 | P3 | niski–średni (CWV to sygnał umiarkowany, nie tłumaczy braku indeksacji) | 3–5 d | średnia | programista Next.js | R-2.12 (Ads/CSP — ta sama warstwa) |
| R-3.07 | **Fala 2 treści „pismo”** (≤ 7 szprych: sprzeciw — wzór, odwołanie od wypowiedzenia — wzór, zarzut przedawnienia, pozew o alimenty, pozew o rozwód, odpowiedź na wezwanie za parking, odstąpienie od umowy). Każda z recenzentem i linkami do huba. **Warunek startu:** huby z R-2.04 zindeksowane w GSC (zasada S-15: kolejna fala po indeksacji poprzedniej) | P-18; K § 9 fala 2 | P3 | średni–wysoki (długi ogon — realny wektor młodej domeny) | 1,5–2 d redakcji + recenzja na stronę | wysoka | redaktor prawny; radca prawny; specjalista SEO; programista Next.js | R-2.04 (zindeksowane), R-2.08 |
| R-3.08 | **Klaster konsumencki:** rozbudowa `/porady/wezwanie-do-zaplaty-parking-market`, jedynej strony z ruchem poza stroną główną (11 z ≈ 62 wejść), o FAQ i wzór odpowiedzi. Spięcie z reklamacją i odstąpieniem od umowy; sekcja w `/porady`. Hub konsumencki dopiero przy ≥ 4 szprychach | P-18; K-08 | P3 | średni (wzmacnia działający wektor, niższa bariera YMYL) | 2 d + recenzja | średnia | redaktor prawny; radca prawny | R-2.05 |
| R-3.09 | **Encja marki:** profile firmowe (LinkedIn, Crunchbase polskiej spółki) → `sameAs` w `Organization` (`layout.tsx:104-106`); link do KRS na `/o-nas`; pełna forma „e-kancelaria.app” w atrybucjach; zgłoszenia do katalogów legaltech (legaltechmap.pl i inne z L § 8.1 mies. 2). GBP **tylko** przy realnej obsłudze pod adresem | P-21; L § 8.1 mies. 1–2 | P3 | średni (zapytania markowe przy 6 homonimach; pierwsze naturalne linki profilowe) | S 16 rbh + D 4 rbh [S z L § 8.1] | niska | PR; programista Next.js (`sameAs`) | R-1.05 (spójne fakty) |
| R-3.10 | **`/dla-mediow` jako zasób:** fact sheet z jednego modułu danych firmy (ceny, liczba miast, adresy — koniec trzech wersji), press kit do pobrania, imienny kontakt, biogram recenzenta, tylko opublikowane raporty | P-10; PR-2 | P2 | średni (warunek skuteczności PR) | 2–3 d | niska–średnia | PR; programista Next.js | R-1.05, R-1.11 |
| R-3.11 | **Przygotowanie zasobów linkowalnych:** (1) raport #1 z bazy orzeczeń — ustalenie z właścicielem bazy, co da się rzetelnie policzyć, opis metody, CSV, komentarz recenzenta; (2) specyfikacja kalkulatora #1 (termin sprzeciwu albo przedawnienie art. 118 KC) z podstawą prawną. Nic nie wychodzi do mediów przed R-1.04, R-1.05, R-2.08 | P-13; L § 8.1 mies. 2–3, PR-1, PR-3 | P2 | wysoki długoterminowo (linki redakcyjne i zasobowe) | S 16 · P 8 · D 16 rbh [S z L § 8.1] | wysoka (rzetelność danych) | PR; radca prawny; programista Next.js; Operator (dostęp do bazy) | R-1.05, R-2.08, R-2.11 |
| R-3.12 | **Higiena wydań i serwera:** `.next/static` poprzedniego wydania dostępne ≥ 7 dni albo `try_files` przez `current`/`prev`; `/logo.png` → 301 `/logo-512.png`; podniesienie `limit_req` na `/przepisy` (dziś 5 r/s, `burst=30`) po ISR | P-25, P-27 | P4 | niski (pełny render WRS) | 1 d | średnia | administrator serwera | R-0.04, R-0.06, R-2.01 |
| R-3.13 | **Status `/instytucje/jednostka/*`:** jawna lista w mapie (jeśli dane teleadresowe sądów mają wartość i są aktualne) albo `index: false, follow: true` | P-26 | P4 | niski | 0,5 d | niska | Operator (decyzja); programista Next.js | — |
| R-3.14 | **Badanie duplikacji z `danaco-lex.pl`:** porównanie shingli głównych szablonów obu domen (metoda O § 2); w razie wspólnych bloków — rozdzielenie treści albo canonical międzydomenowy | U-5, P-22 | P3 | średni (ryzyko sieci witryn i duplikatów) | 1 d | niska | specjalista SEO | — |

### 5.2. Kolejność

1. **10–31.10:** R-3.01 (szablon i pilot 5 stron) → wydanie W6. Równolegle R-3.03 (szablon)
   i R-3.09, R-3.13, R-3.14.
2. **XI.2026:** R-3.03 partia 1 → W7. R-3.02 pierwsze dwa tematy, jeśli pilot przeszedł bramkę
   i nie pogorszył DZ/GSC. R-3.04 i R-3.05 (jedno wydanie z R-3.02). R-3.10. R-3.12.
3. **XII.2026 do PK-3:** kolejne tematy R-3.02; R-3.06; R-3.07 i R-3.08, gdy warunek indeksacji
   hubów spełniony; R-3.11 (przygotowanie, bez publikacji).

### 5.3. Rezultat i pomiar

| ID | Oczekiwany rezultat | KPI (stan → cel) | Monitorowanie |
|---|---|---|---|
| R-3.01 | 5 stron pilota z treścią lokalną | treść własna: 26–33% → ≥ 60% [S, heurystyka O § 13]; wspólne shingle dla 15 stron tematu: 53–58% → < 50%; pobranie 5 stron przez robota po zgłoszeniu; stan w GSC: „zeskanowana — niezindeksowana” → „zindeksowana” (odczyt +14/+28 dni, bez obietnicy) | skrypt shingli w wydaniu, DZ, GSC Sprawdzanie adresu URL |
| R-3.02 | strony miasto×temat bez szablonowej duplikacji | strony przez bramkę shingli: 0/105 → wszystkie strony w mapie; strony poza bramką: liczba jawna, poza mapą | bramka w wydaniu, OB, GSC Strony (segment 3) |
| R-3.03 | pierwsze artykuły z wartością dodaną w indeksie | artykuły z treścią własną w segmencie 4: 0 → 10–20; pobrania `art-*` przez robota: 0 → pierwsze pobrania partii w DZ; stan partii w GSC po 3–6 tyg. | DZ, OI, GSC (filtr `sitemap/4.xml`) |
| R-3.04 | jednoznaczny graf encji | `LegalService` globalnie: 243/243 → 0; `BreadcrumbList` w strefie przepisów: 0/73 → wszystkie strony indeksowane; `HowTo`: 1 → 0; błędy RRT: 0 | RRT na 6 typach stron, GSC Ulepszenia |
| R-3.05 | metadane w limitach | tytuły > 60: 31 → 0 (poza uzasadnionymi wyjątkami); opisy > 160: 2 → 0; `og:image` brak: 2 → 0 | OB |
| R-3.06 | krótszy Render Delay, RUM | LCP lab: 4,2 / 3,2 / 3,0 s → poniżej 2,5 s na 3 stronach pomiaru [S, próg „dobry” CWV]; nieużywany JS: 172–191 KiB → spadek; dane RUM dostępne | LH, RUM, GSC CWV |
| R-3.07 | ≤ 7 szprych „pismo” | szprychy zindeksowane / opublikowane (GSC) | GSC, DZ |
| R-3.08 | wzmocniony klaster z ruchem | wejścia organiczne na poradnik (dziennik): 11 w 9 dni → wzrost; wyświetlenia GSC | dziennik nginx (filtr skanerów), GSC |
| R-3.09 | encja marki powiązana | `sameAs`: 0 → ≥ 2 profile; wpisy w katalogach legaltech: 0 → 2–4 [S z L § 8.1]; wynik własny na „e-kancelaria.app” w Google.pl: brak → obecny | ręczna kontrola, GSC Linki, AWT |
| R-3.10 | zasób dla mediów zgodny z faktami | twierdzenia bez źródła: 0; imienny kontakt: 0 → 1 | przegląd PR, OB |
| R-3.11 | raport i kalkulator gotowe do publikacji w Etapie 4 | metoda raportu zatwierdzona przez recenzenta; specyfikacja kalkulatora z podstawą prawną | — |
| R-3.12 | brak 404 na zasobach renderowania | 404 dla robota na `/_next/static/*` i `/logo.png`: 3 w 8 dni → 0 | DZ |
| R-3.13 | jawny status katalogu | 29 adresów: w mapie albo `noindex, follow` | OB |
| R-3.14 | ocena ryzyka duplikacji międzydomenowej | wynik porównania i decyzja | skrypt shingli |

### 5.4. Ryzyka etapu

| Ryzyko | Skutek | Ograniczenie |
|---|---|---|
| Przepustowość recenzenta (≈ 100 stron miejskich + 10–20 artykułów + szprychy) | etap się rozciąga; pokusa publikacji bez recenzji | kolejność: pilot → partia artykułów → tematy; limit tempa zamiast obniżania jakości; bez recenzji nie publikować treści z liczbami i sygnaturami |
| Pilot miasto×temat nie przechodzi bramki (za mało treści lokalnej) | nie ma czym zastąpić szablonu | wtedy przyspieszyć bramkę danych (R-4.01) dla tematu: 301 do huba zamiast sztucznego „wypełniacza” |
| Dane lokalne nieaktualne (wydziały, godziny, adresy sądów) | błąd YMYL na 105 stronach | źródło = strona sądu z linkiem i datą sprawdzenia; recenzja U-9 |
| Treść generowana szablonowo z pomocą AI oceniona jako *scaled content abuse* | ryzyko dla całej domeny | unikalna wartość (dane z bazy, lokalne fakty, recenzja osobą z uprawnieniami); jawna informacja o udziale AI na `/redakcja` |
| Równoległa przebudowa dwóch szablonów | regresje, trudne wycofanie | osobne wydania W6/W7; OB i bramka shingli przed każdym przełączeniem |

### 5.5. Punkt kontrolny PK-3 (czw. 10.12.2026)

Warunki zamknięcia etapu:

1. Pilot R-3.01 oceniony na danych GSC i DZ (+28 dni).
2. Szablon miasto×temat wdrożony co najmniej na temacie pilota i dwóch kolejnych; bramka shingli
   w kontroli wydania.
3. Partia 1 artykułów w segmencie 4 i pobrana przez robota (DZ).
4. RRT bez błędów; 0 tytułów > 60 bez wyjątku.
5. 15/15 poradników z recenzją [S] albo jawny harmonogram brakujących.
6. Eksport GSC porównawczy wobec R-1.01: zindeksowane per segment, „wykryta”, „zeskanowana”,
   Statystyki indeksowania.

**Decyzja na PK-3:** tempo partii przepisów i fali 3. Tempo ustala się według udziału
zindeksowanych w poprzedniej partii (§ 9, reguła 5). Termin startu bramki 90 dni.

## 6. ETAP 4 — Skalowanie widoczności (3–6 miesięcy: 10.12.2026 – 10.03.2027)

**Cel etapu:** skalować tylko to, co przeszło bramki. Rozstrzygnąć los stron miasto×temat bez
wyświetleń, dołożyć kolejne partie treści i opublikować pierwsze zasoby linkowalne.

### 6.1. Zadania

| ID | Zadanie | Uzasadnienie | Prio | Wpływ SEO | Czas [S] | Trudność | Właściciel | Zależy od |
|---|---|---|---|---|---|---|---|---|
| R-4.01 | **Bramka danych 90 dni dla stron miasto×temat.** Liczona od uruchomienia hubów (W4, ≈ 01–06.10 → odczyt od ≈ 05.01.2027). Strona bez wyświetleń w GSC → 301 do huba tematu albo do `/miasta/<miasto>`. `noindex` tylko tam, gdzie strona ma zostać dla użytkownika (S-11). Decyzja per strona, nie hurtem | P-06; K-03, S-11 | P1 | wysoki (mniej adresów niskiej wartości, koncentracja sygnałów) | 2 d analizy + 1 d wdrożenia | średnia | specjalista SEO (analiza); Operator (decyzja); programista Next.js | R-2.04, R-3.02, eksport GSC Skuteczność |
| R-4.02 | **Kolejne partie artykułów przepisów** (po 10–20) według szablonu R-3.03. Następna partia rusza, gdy poprzednia ma zadowalający udział zindeksowanych: próg ustalony na PK-3 [S] | P-01, P-08 | P1 | średni–wysoki | 0,5–1 d na artykuł + recenzja | wysoka | redaktor prawny; radca prawny; programista Next.js | R-3.03, PK-3 |
| R-4.03 | **Fala 3 treści „pytanie”** (8–10: przedawnienie długu — ile lat, ile kosztuje rozwód, zachowek — ile wynosi, odrzucenie spadku, zwolnienie dyscyplinarne, kwota wolna od zajęcia, podwyższenie alimentów, mandat — odmowa). Hub konsumencki, gdy klaster ma ≥ 4 szprychy | P-18; K § 9 fala 3 | P3 | średni–wysoki | 1,5–2 d + recenzja na stronę | wysoka | redaktor prawny; radca prawny; specjalista SEO | R-3.07 zindeksowana (S-15) |
| R-4.04 | **Publikacja raportu #1** na otwartej stronie (metoda, CSV, licencja z atrybucją, komentarz recenzenta) i imienna wysyłka do mediów prawniczych i legaltech — bez list masowych | P-13; L § 8.1 mies. 3, PR-1 | P2 | wysoki długoterminowo | S 24 · P 8 · D 8 rbh [S] | średnia | PR; radca prawny; programista Next.js | R-3.11, R-3.10 |
| R-4.05 | **Kalkulator #1** (termin sprzeciwu albo przedawnienie) bez konta, z podstawą prawną, datą aktualizacji i recenzją. Outreach do blogów prawniczych, rzeczników konsumentów i portali finansowych. Widżet do osadzenia tylko z linkiem `nofollow` albo bez linku (S-14) | P-13; L § 8.1 mies. 4–5, PR-3 | P2 | wysoki długoterminowo (naturalne linki zasobowe) | S 36 · P 8 · D 40 rbh [S] | wysoka | programista Next.js; radca prawny; PR | R-3.11, R-2.11 |
| R-4.06 | **Orzecznictwo i precedensy:** 4 strony precedensów (dziś po 1 linku, 319–357 słów) rozbudowane i spięte z przepisami i poradnikami; objaśnienia orzeczeń z Danaco LEX jako treść unikalna | P-08, P-18; K D-2 | P3 | średni (wyróżnik wobec baz przepisów) | 1 d na stronę + recenzja | średnia | redaktor prawny; radca prawny | R-3.03 |
| R-4.07 | **Komentarz ekspercki:** recenzent jako źródło dla dziennikarzy przy zmianach w prawie, według kalendarza wejść w życie | P-13, P-05; PR-7 | P3 | średni (cytowania, wzmianki → prośba o link) | P 4–12 rbh/mies. [S] | średnia | radca prawny; PR | R-1.11, R-3.10 |
| R-4.08 | **Przegląd kwartalny (I.2027):** mapa fraz v2 i potwierdzenie albo obalenie kanibalizacji w eksporcie zapytanie × strona (P-17); profil linków z GSC, AWT i BWT — anchory, strony docelowe, niechciane linki (P-22); ponowne zapytanie Common Crawl i Wayback (U-10) | P-17, P-13, P-22 | P3 | pośredni | 2 d | niska | specjalista SEO | R-1.01, R-1.02 |

### 6.2. Kolejność

Grudzień: R-4.04 (publikacja z okresem świątecznym uwzględnionym w wysyłce — wysyłka
w I.2027) i R-4.06. Styczeń: R-4.01 (od ≈ 05.01), R-4.08, R-4.02 partia 2, R-4.05 (budowa).
Luty–marzec: R-4.05 outreach, R-4.03, R-4.02 partia 3, R-4.07 ciągle.

### 6.3. Rezultat i pomiar

| ID | Oczekiwany rezultat | KPI (stan → cel) | Monitorowanie |
|---|---|---|---|
| R-4.01 | tylko strony miasto×temat z sygnałem popytu w indeksie | strony bez wyświetleń po 90 dniach: liczba z eksportu → 0 w indeksie (301 lub `noindex`); 0 łańcuchów przekierowań | GSC Skuteczność (strona), OB |
| R-4.02 | rosnąca liczba artykułów z wartością | artykuły wzbogacone: 10–20 → 30–50 [S, tempo zależne od bramki]; udział zindeksowanych w każdej partii | GSC (`sitemap/4.xml`), DZ |
| R-4.03 | pokrycie długiego ogona | szprychy zindeksowane / opublikowane; wyświetlenia na frazy z K § 6 | GSC |
| R-4.04 | pierwsze linki redakcyjne | domeny odsyłające redakcyjne: 0 znanych → 3–6 [S z L § 8.1 mies. 3] | GSC Linki, AWT, alerty |
| R-4.05 | zasób zbierający naturalne linki | domeny linkujące do kalkulatora: 0 → 2–6 [S]; wejścia na narzędzie | GSC Linki, AWT, dziennik |
| R-4.06 | precedensy jako treść unikalna | linki wchodzące z treści: 1 → ≥ 3 na stronę; stan w GSC | OB, GSC |
| R-4.07 | cytowania eksperta | wzmianki i cytowania (alerty) | Google Alerts |
| R-4.08 | aktualna mapa fraz, czysty profil | raport kwartalny; decyzja o disavow tylko przy dowodzie schematu | GSC, AWT, BWT |

### 6.4. Ryzyka etapu

| Ryzyko | Skutek | Ograniczenie |
|---|---|---|
| 90 dni to za mało danych dla młodej domeny (wyświetlenia bliskie zera wszędzie) | błędne scalenie stron, które by „dojrzały” | decyzja per strona z uwzględnieniem stanu indeksacji; strona niezindeksowana nie jest oceniana „brakiem wyświetleń”, tylko przedłużana o 60 dni albo scalana, jeśli nie przeszła bramki shingli |
| Media cytują raport z błędną interpretacją | korekty, negatywne wzmianki | metoda i ograniczenia na stronie raportu; recenzja; kontakt imienny |
| Kalkulator poda błędny termin (np. doręczenie zastępcze) | szkoda użytkownika YMYL | testy przypadków brzegowych zatwierdzone przez recenzenta; zastrzeżenie; data aktualizacji |
| Presja na szybkie linki (sponsorowane) | sztuczny profil przy zerowym naturalnym | polityka R-2.11; `rel="sponsored"` |

### 6.5. Punkt kontrolny PK-4 (śr. 10.03.2027)

Warunki zamknięcia etapu:

1. Bramka 90 dni rozstrzygnięta dla wszystkich 105 stron (lista decyzji).
2. Co najmniej 2 partie artykułów po bramce.
3. Raport #1 i kalkulator #1 opublikowane.
4. Przegląd kwartalny zapisany.
5. Porównanie z R-1.01 i PK-3: zindeksowane per segment, unikalne adresy pobierane tygodniowo,
   wejścia organiczne bez skanerów, domeny odsyłające (GSC/AWT).

**Decyzja na PK-4:** które klastry skalować w Etapie 5, na podstawie wyświetleń i indeksacji
klastrów.

## 7. ETAP 5 — Strategia wzrostu (6–12 miesięcy: 10.03 – 10.09.2027)

**Cel etapu:** autorytet tematyczny w wybranych klastrach o niższej barierze YMYL. Stały strumień
zasobów zasługujących na linki, powtarzalny kalendarz aktualizacji. Wzrost bez rozcieńczania
jakości domeny.

### 7.1. Zadania

| ID | Zadanie | Uzasadnienie | Prio | Wpływ SEO | Czas [S] | Trudność | Właściciel | Zależy od |
|---|---|---|---|---|---|---|---|---|
| R-5.01 | **Klastry do 8–15 szprych** w klastrach wybranych na PK-4; nowy hub drogowy przy ≥ 4 szprychach. 40–60 stron w roku z K § 9 fala 5 to **górny limit, nie cel** (S-15). Każda fala po indeksacji poprzedniej | P-18 | P3 | wysoki (autorytet tematyczny) | 1,5–2 d + recenzja na stronę | wysoka | redaktor prawny; radca prawny; specjalista SEO | PK-4 |
| R-5.02 | **Narzędzie #2** (opłata sądowa od pozwu albo odsetki ustawowe ze stawkami i datami obowiązywania) i kalkulator zachowku. Odzyskiwanie wzmianek bez linku | P-13, P-18; L § 8.1 mies. 7 i 10, M-4 | P2 | wysoki długoterminowo | D 32 · S 16 · P 4 rbh na narzędzie [S] | wysoka | programista Next.js; radca prawny; PR | R-4.05 (doświadczenia) |
| R-5.03 | **Uczelnie i kliniki prawa; pro bono z partnerami** (NGO, kliniki) — **tylko jeśli program realnie działa** (P-10); publiczny licznik, raport kwartalny | P-13, P-10; PR-5, PR-6 | P3 | średni (`.edu.pl`, `.org.pl`) | S 32 · P 16 · D 8 rbh [S] | średnia | PR; Operator; radca prawny | R-1.05, R-3.10 |
| R-5.04 | **Raport #2 i #3 lub aktualizacja roczna #1**; Legal Atlas 2.0 wyłącznie po przeliczeniu z faktycznych sprawozdań MS i GUS BDL, z metodą i datą | P-13, P-10; PR-4 | P2 | wysoki długoterminowo | S 24 · P 12–16 · D 8 rbh na raport [S] | wysoka | PR; radca prawny; Operator | R-4.04 |
| R-5.05 | **Kalendarz zmian prawa** (progi, opłaty, terminy) i coroczna aktualizacja szprych z prawdziwą datą (`lastmod`, „stan prawny na”). Wniosek z P-03: zmiana z terminem ma właściciela i datę w kalendarzu | P-03, P-14; K D-5 | P3 | średni (okna ruchu, świeżość YMYL) | 1 d + 0,5 d/mies. | niska | redaktor prawny; specjalista SEO | R-2.07 |
| R-5.06 | **Widoczność w odpowiedziach AI:** ręczna lista kontrolna 20–40 fraz raz w miesiącu (AI Overviews, asystenci); format odpowiedzi gotowej do cytowania (pierwszy akapit, tabela terminów) w szablonach | U-6; K D-6 | P3 | nieznany — brak narzędzia pomiaru | 0,5 d/mies. | niska | specjalista SEO | R-3.03, R-3.07 |
| R-5.07 | **Wydarzenia i społeczność legaltech** (meetupy, konkursy, podcasty): temat „AI w pomocy prawnej — co działa, czego nie wolno” ze stanowiskiem prawnym | P-13, P-21; PR-8 | P3 | średni (wzmianki, encja) | S 20 · P 4 rbh [S] | średnia | PR; radca prawny | R-1.11 |
| R-5.08 | **Przegląd roczny i plan roku 2:** profil linków, indeksacja per segment, klastry, bramki; decyzja o dalszym rozszerzaniu strefy przepisów i stron miejskich wyłącznie po bramkach (K D-3) | P-01, P-06, P-11 | P3 | pośredni | 2–3 d | niska | specjalista SEO; Operator | wszystkie |

### 7.2. Kolejność

III–IV.2027: R-5.01 (pierwszy klaster), R-5.04 raport #2, R-5.03 (uczelnie). V–VI.2027: R-5.03
(pro bono, jeśli działa), R-5.07. VII.2027: R-5.02. VIII.2027: R-5.04 raport #3. IX.2027: R-5.08.
Ciągle: R-5.05, R-5.06, przeglądy kwartalne (VI i IX.2027) jak R-4.08.

### 7.3. Rezultat i pomiar

| ID | Oczekiwany rezultat | KPI (stan → cel) | Monitorowanie |
|---|---|---|---|
| R-5.01 | klastry z autorytetem tematycznym | udział fraz klastra z pozycją ≤ 10 z listy śledzonej — pierwszy pomiar na PK-4 → wzrost; szprychy zindeksowane / opublikowane | GSC Skuteczność, lista fraz |
| R-5.02 | drugie i trzecie narzędzie | domeny linkujące do narzędzi (GSC/AWT) | GSC Linki, AWT |
| R-5.03 | linki instytucjonalne | domeny `.edu.pl` / `.org.pl`: 0 znanych → 3–8 [S z L § 8.1] | GSC Linki, AWT |
| R-5.04 | powtarzalne cytowania | publikacje redakcyjne per raport | alerty, GSC Linki |
| R-5.05 | aktualne treści z terminem | treści z przeterminowaną kwotą lub datą: 0 | kalendarz, OB |
| R-5.06 | obraz widoczności w AI | protokół miesięczny 20–40 fraz | ręczny |
| R-5.07 | wzmianki branżowe | wzmianki i linki ze stron wydarzeń | alerty, GSC Linki |
| R-5.08 | ocena roku | domeny odsyłające bez siostrzanych: 0–3 (szac. 10.09.2026) → 40–70 [S z L § 7.2, cel roboczy]; udział anchorów markowych i URL ≥ 60% [S]; zindeksowane / przesłane w mapie per segment | GSC, AWT, BWT, DZ |

### 7.4. Ryzyka etapu

| Ryzyko | Skutek | Ograniczenie |
|---|---|---|
| Tempo treści przerasta recenzję | *scaled content abuse*, błędy YMYL | limit fal; recenzja obowiązkowa; bramka indeksacji poprzedniej fali |
| Aktualizacja algorytmu jakości (core update) | wahania widoczności | dziennik wdrożeń pozwala odróżnić skutki własnych zmian od zewnętrznych; bez reakcji hurtowych |
| Rotacja recenzenta | utrata ciągłości E-E-A-T | drugi recenzent; `reviewedBy` per strona z datą |
| Pro bono i uczelnie bez realnego programu | powrót problemu P-10 | R-5.03 tylko przy działającym programie |

### 7.5. Punkt kontrolny PK-5 (pt. 10.09.2027)

Przegląd roczny R-5.08 zapisany. Wszystkie problemy P-01…P-29 zamknięte albo z jawnym
uzasadnieniem pozostawienia (§ 10). Mierniki porównane z R-1.01. Plan roku 2 przyjęty.

## 8. Zależności między zadaniami

```mermaid
flowchart LR
    E02["R-0.02 replika Git"] --> E03["R-0.03 procedura + WYDANIE"]
    E01["R-0.01 dostęp danaco-data"] --> R103["R-1.03 dziennik + obserwator"]
    E04["R-0.04 infrastruktura = produkcja"] --> R103
    E03 --> W1["W1: R-1.04 opinie · R-1.05 PR · R-1.06 deklaracje · R-1.07 korekty · R-1.08 zakres przepisów"]
    R101["R-1.01 eksporty GSC"] --> R202["R-2.02 mapa fraz"]
    R102["R-1.02 BWT/AWT/Planer"] --> R202
    R103 --> R109["R-1.09 nowa bramka D"] --> R210["R-2.10 raport tygodniowy"]
    R111["R-1.11 recenzent"] --> R208["R-2.08 E-E-A-T"]
    E03 --> R201["R-2.01 ISR / 5xx"]
    R203["R-2.03 canonical per strona"] --> R204["R-2.04 huby"]
    R202 --> R204
    R201 --> R205["R-2.05 linkowanie"]
    R204 --> R205
    W1 --> R205
    R205 --> R206["R-2.06 linki do zablokowanych"]
    R204 --> R207["R-2.07 lastmod + daty"]
    R204 --> R301["R-3.01 szablon miasto×temat + pilot"]
    R208 --> R301
    R301 --> R302["R-3.02 pozostałe 100 stron"] --> R401["R-4.01 bramka 90 dni"]
    R201 --> R303["R-3.03 szablon przepisu + partia 1"]
    R208 --> R303
    W1 --> R303
    R303 --> R402["R-4.02 kolejne partie"]
    R204 --> R307["R-3.07 fala 2 'pismo'"] --> R403["R-4.03 fala 3"] --> R501["R-5.01 klastry"]
    W1 --> R310["R-3.10 /dla-mediow"] --> R404["R-4.04 raport #1"]
    R208 --> R311["R-3.11 przygotowanie zasobów"] --> R404
    R311 --> R405["R-4.05 kalkulator #1"] --> R502["R-5.02 narzędzie #2"]
    R211["R-2.11 polityka linków"] --> R404
```

**Zależności krytyczne (ścieżka krytyczna planu):**

1. **Recenzent (R-1.11) → E-E-A-T (R-2.08) → oba szablony treści (R-3.01, R-3.03) → wszystkie
   fale treści i PR.** Najdłuższy łańcuch zależy od decyzji organizacyjnej, nie od kodu. Każdy
   tydzień opóźnienia R-1.11 przesuwa Etapy 3–5.
2. **R-2.01 przed R-2.05:** więcej linków do artykułów oznacza więcej pobrań. Bez ISR każde
   pobranie w oknie awarii mostu to 404 na adresie z mapy (P-09, S-18).
3. **R-1.08 przed R-2.05 i R-3.03:** linkować z treści tylko do artykułów w indeksie. Artykuł
   wraca do mapy dopiero z treścią własną.
4. **R-2.03 przed R-2.04:** nowa trasa bez własnego canonical dziedziczy canonical strony głównej
   (`layout.tsx:63-64`).
5. **R-2.04 przed R-3.01:** treść wspólna ze stron miejskich potrzebuje miejsca docelowego (hub).
6. **R-1.04, R-1.05, R-2.08, R-2.11 przed jakimkolwiek PR (R-3.11 → R-4.04):** outreach przy
   fikcyjnych opiniach i szacunkach „do cytowania” szkodzi (L § 6).
7. **Kolejna fala treści po indeksacji poprzedniej** (S-15): R-2.04 → R-3.07 → R-4.03 → R-5.01;
   R-3.03 → R-4.02.

## 9. Zasady stałe (obowiązują we wszystkich etapach)

**Nie robić** (G § 1.4, QA § 5, T § 6):

| Czego nie robić | Dlaczego |
|---|---|
| Masowe „Poproś o zindeksowanie” | limit dzienny mały; prośba nie tworzy popytu ani nie zmienia oceny jakości. Tylko pojedynczo, po realnej zmianie treści (R-1.10, R-2.08, R-3.01) |
| Indexing API | wyłącznie dla `JobPosting` i `BroadcastEvent` |
| „Ping” map, ponowne przesyłanie map | punkt ping wyłączony w 2023 r.; bez efektu |
| Podbijanie `lastmod` lub `DATA_STANU` przy wydaniu | Google przestaje ufać `lastmod` domeny |
| Blokowanie `/_next/` w robots.txt | 109 z 287 żądań robota to zasoby renderowania |
| Zdjęcie `Disallow: /*?_rsc=` | działa: 0 żądań `?_rsc=` od 04.09 (G-17) |
| Zmiana adresów strefy przepisów lub przenosiny | zeruje to, co Google już wie; bez zysku |
| Masowy `noindex` stron miasto×temat | usuwa główną powierzchnię SEO, a problem jakości zostaje; decyzje per strona (S-11) |
| Wewnętrzny `rel="nofollow"` | nie steruje przepływem wagi; zmieniać cel linku (S-12) |
| Ponowna weryfikacja w GSC przed zmianą treści i linków | nie przyspiesza obchodu; poprzednia trwała 98 dni |
| Kupowanie linków, wymiana, stopki witryn siostrzanych, widżety z linkiem `dofollow` | schemat linków w rozumieniu wytycznych Google (P-22, S-14) |
| Liczby, kwoty i sygnatury bez źródła i recenzji | YMYL; błędna liczba jest gorsza niż brak zmiany |

**Reguły procesu:**

1. Jedno wydanie = pakiet zadań uzgodniony przed budową, wpis w `10-dziennik-wdrozen-seo.md`
   z SHA (`WYDANIE`), kontrola powdrożeniowa, odczyty +7/+14/+28 dni.
2. Przed przełączeniem `current`: OB na całej mapie (statusy, canonical, robots, `lastmod`) oraz
   dla stron treści bramka shingli.
3. Każda strona YMYL publikowana po R-2.08 ma: recenzenta z datą, „stan prawny na”, podstawę
   prawną z odsyłaczami, zastrzeżenie i ścieżkę zgłoszenia błędu (O § 11).
4. Sondy własne tylko z UA `e-kancelaria-audyt/1.0` i najwyżej 1 żądanie na sekundę.
5. Tempo partii (przepisy, szprychy, strony miejskie) wyznacza udział zindeksowanych w poprzedniej
   partii (GSC, filtr segmentu mapy). Próg ustalany na punktach kontrolnych.

## 10. Pokrycie problemów QA zadaniami

| Problem | Prio | Zadania | Etap zamknięcia |
|---|---|---|---|
| P-01 strefa przepisów bez wartości | P1 | R-1.08, R-3.03, R-4.02, R-5.08 | 1 (zakres), 3–5 (treść) |
| P-02 błędy merytoryczne w przepisach | P1 | R-1.07 | 1 |
| P-03 próg alimentacyjny | P1 | R-1.10, R-2.09, R-5.05 | 2 |
| P-04 fikcyjne opinie | P1 | R-1.04 | 1 |
| P-05 E-E-A-T | P1 | R-1.06, R-1.11, R-2.08 | 2–3 |
| P-06 szablon miasto×temat | P1 | R-3.01, R-3.02, R-4.01 | 4 |
| P-07 huby tematów | P2 | R-2.04 | 2 |
| P-08 linkowanie wewnętrzne | P2 | R-2.05, R-3.03, R-4.06 | 2–3 |
| P-09 awaria mostu → 404 | P2 | R-2.01 | 2 |
| P-10 materiały prasowe | P2 | R-1.05, R-3.10, R-5.03, R-5.04 | 1 (usunięcie), 3 (zasób) |
| P-11 popyt i bramka D | P2 | R-1.09, R-2.10, R-5.08 | 2 (miernik stały) |
| P-12 braki pomiarowe | P2 | R-1.01, R-1.02, R-1.03, R-2.10 | 1 |
| P-13 profil linków | P2 | R-3.11, R-4.04, R-4.05, R-4.07, R-5.02–R-5.04, R-5.07 | 5 (ciągłe) |
| P-14 daty | P3 | R-2.07, R-5.05 | 2 |
| P-15 dane strukturalne | P3 | R-3.03, R-3.04 | 3 |
| P-16 metadane | P3 | R-3.03, R-3.05 | 3 |
| P-17 kanibalizacja | P3 | R-2.02, R-4.08 | 4 (potwierdzenie danymi) |
| P-18 luki w mapie fraz | P3 | R-3.07, R-3.08, R-4.03, R-5.01 | 5 |
| P-19 linki do adresów zablokowanych | P3 | R-2.06 | 2 |
| P-20 wydajność | P3 | R-3.06 | 3 |
| P-21 encja marki | P3 | R-3.05, R-3.09, R-5.07 | 3 |
| P-22 polityka linków | P3 | R-2.11, R-4.08 | 2 |
| P-23 canonical dziedziczony | P4 | R-2.03 | 2 |
| P-24 wielkość liter w adresie | P4 | R-1.07 | 1 |
| P-25 404 na zasobach starego wydania | P4 | R-0.06, R-3.12 | 3 |
| P-26 `/instytucje/jednostka/*` | P4 | R-3.13 | 3 |
| P-27 `limit_req` bez alarmu | P4 | R-1.03 (alarm), R-3.12 (limit) | 3 |
| P-28 semantyka HTML | P4 | R-3.03 | 3 |
| P-29 robots.txt, `X-Powered-By` | P4 | R-2.07 | 2 |
| luki U-1…U-10 (QA § 7) | — | U-1/U-2/U-3 → R-1.01; U-4 → R-3.06; U-5 → R-3.14; U-6 → R-5.06; U-7 → R-1.02; U-8 → R-2.12; U-9 → R-1.10, R-3.01; U-10 → R-4.08 | — |

Poza roadmapą, bo potwierdzone jako działające (QA § 6.4): HTTPS i nagłówki (G-12, z kontrolą
odnowienia na PK-2), reguła `?_rsc=`, `?dpl=` → 410, `burst=30`, `/zgloszenie` w indeksie,
subdomena `api.` z `X-Robots-Tag: noindex`. Nie powtarzam zadań już wdrożonych
(`stan-wykonania-20260902.md`, `PROWADZENIE-ekancelaria.md` § 8–9): blok „Przepisy w tej sprawie”,
skrócenie tytułów 143 → 8, zastrzeżenie YMYL na 15 poradnikach, odsyłacze do `/przepisy`
w nawigacji. Wracam do nich tylko tam, gdzie pomiar pokazuje wadę (R-1.07 — treść bloku,
R-3.05 — 31 tytułów > 60).

## 11. Ograniczenia planu i sposób pozyskania brakujących danych

| Ograniczenie | Skutek dla planu | Metoda pozyskania |
|---|---|---|
| GSC tylko ze zrzutów z 04.09; brak liczby zindeksowanych per segment (U-1) | stan wyjściowy KPI indeksacji niepełny | R-1.01 (do 12.09) |
| Brak zapytań, CTR i pozycji (U-2) | mapa fraz, kolejność klastrów i kanibalizacja to oceny jakościowe | R-1.01 (Skuteczność 16 mies.), R-1.02 (Planer, raport haseł Ads) |
| Brak profilu linków i metryk autorytetu | cele P-13 są celami roboczymi [S], bez liczby wyjściowej | R-1.02 (AWT, BWT), GSC Linki; nie używam metryk narzędzi płatnych |
| Brak danych terenowych CWV (U-4) | cele R-3.06 oparte na lab | CrUX/PSI z kluczem, raport CWV w GSC, RUM (R-3.06) |
| Dostępność recenzenta nieznana | czas Etapów 3–5 niepewny | R-1.11; na PK-1 wariant rezerwowy |
| Przepustowość zespołu nieznana | czasy [S] podane w dniach roboczych jednej osoby, bez kalendarza zasobów | harmonogram osobowy na PK-1 |
| Hosty danaco-system i danaco-data nieosiągalne z sesji audytu | stan obserwatora, lustra i mostu LEX z dokumentacji | R-0.01 |
| Brak prognozy ruchu | plan nie obiecuje liczby wejść ani pozycji | ruch = Σ (wolumen × CTR pozycji); wyliczalny dopiero po R-1.01/R-1.02 (K § 10.4) |

---

Danaco Core CRS v1.0.0 / © Danaco Holding Group — audyt SEO e-kancelaria.app, Etap 1,
roadmapa wdrożeniowa, 10.09.2026
