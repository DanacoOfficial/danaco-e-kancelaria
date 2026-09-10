---
name: ekancelaria-audyt-seo-agent2-gsc-indeksacja-20260910
description: >-
  Audyt SEO e-kancelaria.app, Agent 2: Google Search Console i indeksacja. Zrzuty GSC
  zestawione z dziennikiem zweryfikowanego Googlebota, historią wydań i źródłami
  aplikacji. Obejmuje diagnozę 75 adresów „wykryta – obecnie niezindeksowana” i 7
  „zeskanowana – niezindeksowana”, rozstrzygnięcie anomalii daty 29.08 oraz plan działań.
date: 10.09.2026
status: raport audytowy (odczyt) — bez zmian na produkcji ani w źródłach
---

# Audyt SEO e-kancelaria.app — Agent 2: Google Search Console i indeksacja

**Data:** 10.09.2026
**Zakres:** raporty GSC „Indeksowanie stron” (Page Indexing) z weryfikacją poprawek, mapy witryn,
statystyki indeksowania (odtworzone z dziennika serwera), Podstawowe wskaźniki internetowe (Core Web
Vitals), HTTPS, obsługa na urządzeniach mobilnych (Mobile Usability, raport wycofany), Page Experience.
Zestawienie z dziennikiem zweryfikowanego Googlebota, z historią GSC w `PRZEKAZANIE-SESJI.md`,
z historią Git źródeł i z datami wydań.

**Metoda:**

| Źródło | Co z niego wzięto |
|---|---|
| `01-pakiet-danych-audytu.md` | stan GSC ze zrzutów Operatora (75 / 7 adresów, wykres, weryfikacje) |
| `surowe/googlebot-zweryfikowany.log` (287 wierszy, 02.09 02:04 – 10.09 13:12 UTC) | każde żądanie Googlebota z IP 66.249.x potwierdzonego odwrotnym DNS: adres, kod, UA, czas |
| `/var/log/nginx/e-kancelaria.access.log.8.gz` (01.09 23:44 – 03.09 00:11 UTC) | chwila pierwszej odpowiedzi 200 strefy `/przepisy`, historia pobrań `/sitemap/4.xml` |
| `surowe/pelny-crawl/strony.json`, `analiza-struktury.txt` | status, robots, canonical, linki wchodzące i głębokość 243 adresów mapy |
| `surowe/crawl/podsumowanie.tsv`, `crawl/nagl/*` | 87 adresów z listy GSC pobranych z UA Googlebot smartphone |
| Git źródeł `budowa/e-kancelaria` (128 commitów, 02.09–08.09) | data wejścia strefy przepisów (`b3c76ab`) |
| `serwis/releases`, `/srv/_e-kancelaria-stare-20260907/releases` | zawartość wydań `live` i `prev` z 29.07.2026 (trasy, segmenty mapy) |
| `konfiguracja-dok/*` | historia GSC i rekomendacje już wdrożone (żeby ich nie powtarzać) |
| pomiary jednostkowe 10.09 | certyfikat TLS (1 połączenie), próba PageSpeed Insights API (odrzucona limitem 429) |

Wszystkie godziny z dzienników są w UTC (`+0000`). Search Console podaje daty w czasie pacyficznym
(PT; we wrześniu UTC−7).

## Ograniczenia

1. **Brak dostępu do GSC.** Nie ma API ani eksportów, są tylko wnioski ze zrzutów opisane w pakiecie.
   Z tego powodu nie znam: liczby stron zaindeksowanych dziś, raportu Mapy witryn, raportu Statystyki
   indeksowania (90 dni), raportu Linki, raportu Skuteczność ani raportu CWV. Metodę pozyskania opisuje § 7.
2. **Dzienniki nginx sięgają tylko 01.09 23:44 UTC** (retencja 7 dni plus jeden plik starszy). Dnia 29.08
   nie da się zobaczyć w dzienniku serwera. Pliki `.7.gz` i nowsze są nieczytelne dla tej sesji (grupa `adm`),
   ale ich treść dla Googlebota jest w `googlebot-zweryfikowany.log`.
3. **Core Web Vitals:** PageSpeed Insights API odpowiedziało 10.09 kodem 429 (wyczerpany dzienny limit
   anonimowego projektu), więc danych terenowych CrUX nie mam. Nie podaję żadnych wartości LCP, INP ani CLS.
4. **Profil linków zewnętrznych:** brak danych. Nie podaję liczby domen linkujących ani metryk autorytetu.
5. **Zrzuty GSC są niespójne co do daty.** Pakiet opisuje je jako „stan 04.09”, a zawierają zdarzenie
   z 05.09 (zakończenie weryfikacji) i z 07.09 (start drugiej weryfikacji). Zrzuty pochodzą więc z co
   najmniej dwóch dni. Każdą liczbę GSC traktuję jako odczyt Operatora, nie jako eksport.

---

## 1. Odpowiedzi wprost

### 1.1. Dlaczego witryna nie osiągnęła pełnej indeksacji?

Nie ma blokady technicznej. Przyczyna leży w **popycie na indeksowanie**, a w drugim kroku w **jakości
treści**. Rozkład jest następujący:

| Grupa | Adresy | Stan w GSC | Co pokazuje dziennik (03–10.09) | Istota problemu |
|---|---|---|---|---|
| Strefa `/przepisy` (hub, 6 kodeksów, 66 artykułów) | 73 | wykryta – niezindeksowana | mapę `sitemap/4.xml` pobrano 3 razy, a stron: **tylko hub `/przepisy`** (07.09, 10.09) | Google zna adresy, ale nie widzi powodu, żeby je pobrać. Jest dopiero 7 dni od wykrycia, a sygnały ważności są słabe |
| `/dla-mediow`, `/miasta/gdansk` | 2 | wykryta – niezindeksowana (od 06.2026) | **obie pobrane 07.09** (06:01 i 06:25 UTC) | stan w GSC jest nieaktualny; zmiana wyjdzie przy następnej aktualizacji raportu |
| 7 stron usług i porad | 7 | zeskanowana – niezindeksowana | pobrana tylko `/rozwod/katowice` (07.09 06:19) | Google pobrał je w maju–lipcu, na treści z czasów Vercela, i odrzucił jakościowo. Poprawek po 01.09 jeszcze nie widział |

Wykluczyłem pomiarem: odpowiedzi 5xx i 429 (0 dla Googlebota), blokady robots dla stron z mapy (0),
`noindex` i złe canonical (0 na 243), wolny serwer (mediana 4 ms, p95 22 ms), błędy TLS i przekierowań.

### 1.2. Przyczyny techniczne (według wagi)

1. **Znikomy przydział obchodu stron HTML.** W 8 dni Googlebot pobrał **36 stron HTML (22 unikalne)**,
   czyli około 4,5 dziennie, przy 243 adresach w mapie (G-05).
2. **Słaba pozycja strefy przepisów w grafie linków.** 66 artykułów ma medianę **1** linku wchodzącego,
   45 z 73 adresów leży na głębokości 3, a artykuły nie linkują do siebie nawzajem ani do porad (G-07).
3. **Treść artykułów bez wartości dodanej.** Mediana 128 słów w `<main>`, z czego około 50 to szablon.
   To tekst ustawy obecny w ISAP i setkach serwisów (G-10). Po pobraniu grozi im przeniesienie do
   „zeskanowana – niezindeksowana”.
4. **Szablonowość 105 stron miasto×temat** (podobieństwo 74% w obrębie tematu) i brak koncentratorów
   tematów (404). To są przyczyny 7 odrzuceń (G-04, G-09).
5. **Sygnały pomocnicze bez wartości:** stały `<lastmod>` 2026-09-04 na wszystkich 243 adresach (G-06).
6. **Młoda domena i brak danych o linkach zewnętrznych.** To ograniczenie pomiaru, a nie ustalenie
   (§ 7, eksport „Linki”).

### 1.3. Konsekwencje biznesowe

- **30% mapy witryny (73 z 243 adresów) nie ma dziś żadnej szansy na ruch organiczny.** Cały nurt D
  („baza prawa LEX na witrynie”) nie działa jako kanał pozyskania.
- **Główna powierzchnia SEO (105 stron miasto×temat) jest zagrożona.** Wszystkie 5 odrzuconych stron
  usług pochodzi z tego szablonu. Jeśli Google oceni tak cały wzorzec, kolejne strony będą wypadać.
- **Ruch organiczny jest znikomy** (najlepsze zapytanie za 3 miesiące to 17 kliknięć, a zapytanie jest
  nietrafione — `prace-20260903.md` § 8). Sprzedaż zależy od kampanii płatnej, więc każdy tydzień
  bez indeksacji to wyższy koszt pozyskania klienta.
- **Ryzyko dla całej witryny:** duży udział cienkich, powielonych stron w serwisie YMYL może obniżać
  ocenę jakości całej domeny. To ryzyko, a nie zmierzony skutek (Google opisuje sygnały „helpful
  content” jako działające na poziomie witryny).
- **Bramka decyzyjna nurtu D mierzy niewłaściwą rzecz** (G-15). Etapy D-2…D-7 czekają na „2–3 tygodnie
  obserwacji segmentu 4 w Search Console”, a segment nie jest nawet pobierany. Po 3 tygodniach nie
  będzie czego oceniać.

### 1.4. Działania natychmiastowe — i czego NIE robić

**Robić (0–7 dni):**

1. Operator eksportuje dane z GSC według § 7. Najważniejsze są wykres dzienny powodu „wykryta” (to
   rozstrzyga datę 29.08), Statystyki indeksowania (90 dni) i Mapy witryn.
2. W Sprawdzaniu adresu URL przejrzeć 3 próbki: `/przepisy/kodeks-cywilny/art-118`,
   `/przepisy/kodeks-cywilny` i `/rozwod/katowice`. Odczytać pola „Wykryto przez” (mapa/strona odsyłająca),
   „Ostatnie skanowanie” i „Kanoniczny wybrany przez Google”. Uruchomić test aktywnego adresu URL
   ze zrzutem renderowania.
3. Podjąć decyzję produktową o strefie przepisów: które artykuły dostają wartość dodaną (komentarz,
   powiązane porady, orzecznictwo z LEX, linki art↔art), a które schodzą z mapy i dostają `noindex`
   do czasu wzbogacenia (G-10). W mapie zostawić hub, 6 kodeksów i artykuły wzbogacone.
4. Dodać linki kontekstowe z porad i stron usług do **konkretnych artykułów** (np. strony rozwodowe →
   artykuły KRO), nie tylko do koncentratorów kodeksów (G-07).
5. Wpisać do mapy prawdziwe `lastmod` dla każdego adresu (G-06).
6. Uporządkować diagnostykę: dopisać `$host` i `$scheme` do formatu dziennika, zbierać dobowy zrzut
   zweryfikowanego Googlebota z retencją 90 dni, a własne sondy wysyłać z odrębnym UA (G-14).

**NIE robić:**

| Czego nie robić | Dlaczego |
|---|---|
| Masowe „Poproś o zindeksowanie” dla 73 (lub 82) adresów | Limit dzienny jest mały i nieujawniony oficjalnie. Prośba nie tworzy popytu i nie zmienia oceny jakości. Zużywa limit potrzebny na kilka stron priorytetowych **po** ich wzbogaceniu. Przy cienkiej treści skutkiem jest co najwyżej przeniesienie do „zeskanowana – niezindeksowana” |
| Ponowne uruchamianie weryfikacji dla „wykryta” teraz | Weryfikacja nie przyspiesza obchodu (§ 3). Poprzednia trwała 98 dni (30.05 → 05.09). Uruchomić ją dopiero po zmianach treści i linków |
| Indexing API Google dla tych stron | Jest przeznaczone wyłącznie dla `JobPosting` i `BroadcastEvent`. Użycie go poza tym zakresem jest niezgodne z zasadami |
| „Ping” mapy lub ciągłe usuwanie i ponowne przesyłanie map | Google wyłączył punkt ping w 2023 r. Ponowne przesyłanie niczego nie przyspiesza |
| Sztuczne podbijanie `lastmod`/`DATA_STANU` przy każdym wydaniu | Google ignoruje `lastmod`, któremu nie może ufać, i oduczy się go dla całej domeny |
| Blokowanie `/_next/` w robots.txt | Zablokuje renderowanie (to już zapisane w `PRZEKAZANIE-SESJI.md` § 6.4 i nadal aktualne: 109 z 287 żądań to zasoby renderowania) |
| Zmiana adresów strefy przepisów lub przenosiny do podkatalogu | Wyzeruje to, co Google już wie. Brak jakiegokolwiek zysku |
| Masowe `noindex` dla stron miasto×temat bez decyzji redakcyjnej | Usunie jedyną powierzchnię SEO, a problem jakości zostanie |

---

## 2. Rozstrzygnięcie: skąd „75 od 29.08”, skoro strefa przepisów weszła 02.09?

### 2.1. Oś czasu z dowodami

| Chwila (UTC) | Zdarzenie | Dowód |
|---|---|---|
| 29.07.2026 05:43 | wydanie `live` (koniec ery Vercela, start własnego serwera) | `/srv/_e-kancelaria-stare-20260907/releases/live` |
| 29.07 → 02.09 | build produkcyjny **bez tras `przepisy`**. Indeks map ma 4 segmenty, `sitemap/4.xml.body` ma **0** `<loc>` | `find …/live/.next/server/app -iname '*przepis*'` → pusto; `grep -c '<loc>'` → 4 / 26 / 13 / 21 / 105 / **0** |
| 01.09 23:57 i 02.09 00:16 | `GET /sitemap/4.xml` → **404** (własna sonda) | `e-kancelaria.access.log.8.gz` |
| 02.09 12:13 | Googlebot pobiera `sitemap-index.xml` (jeszcze bez strefy przepisów) | `googlebot-zweryfikowany.log` |
| **02.09 16:02:32** | **pierwsza odpowiedź 200 na `/przepisy`** i `/przepisy/kodeks-cywilny` (sonda `curl` z OVH) | `access.log.8.gz` |
| 02.09 16:10:38 | commit `b3c76ab` „Strefa przepisow /przepisy …” (hub, akty, artykuły, segment 4) | `git show b3c76ab` |
| **03.09 11:38:05 → 11:40:05** | zweryfikowany Googlebot: `sitemap-index.xml`, a potem **pierwszy raz `/sitemap/4.xml` → 200** | `googlebot-zweryfikowany.log` |
| 04.09 10:28, 06.09 14:45 | kolejne pobrania `/sitemap/4.xml` | jw. |
| 05.09 | weryfikacja „wykryta” zakończona bez błędów | zrzut GSC |
| 07.09 06:25, 10.09 03:17 | pobrany jedyny adres strefy — hub `/przepisy` | jw. |

**Wniosek pewny:** 73 adresy strefy przepisów nie mogły zostać wykryte przed 02.09 16:02 UTC, bo przed
tą chwilą nie istniały ani na stronach, ani w mapie. Pierwszy moment, w którym Googlebot mógł poznać
je wszystkie naraz, to **03.09 11:40 UTC** (03.09 04:40 PT). Skład „75” = cały segment 4 (73) + 2 stare
adresy — co do sztuki pokrywa się z listą mapy, co wskazuje na mapę jako źródło wykrycia.

### 2.2. Hipotezy dla daty „29.08” z wagami

| # | Hipoteza | Waga | Za | Przeciw |
|---|---|---|---|---|
| H1 | **Artefakt wykresu GSC po przerwie w danych.** Wykres ma lukę „brak danych” od 04.07 do 28.08. Raport Indeksowanie stron jest przeliczany partiami z kilkudniowym opóźnieniem. Po wznowieniu serii pierwszy punkt po luce (29.08) i następne mogły zostać wypełnione stanem z przeliczenia wykonanego po 03.09 | 45% | luka w danych bezpośrednio przed skokiem; skok jest „od razu do 75”, bez stopni pośrednich, choć strefa rosła w jednym kroku dopiero 03.09 | brak oficjalnego opisu takiego zachowania. To wniosek z kształtu danych |
| H2 | **Odczyt ze zrzutu, nie z wartości dziennych.** Etykiety osi w GSC są rozstawione co kilka dni; odczyt „od 29.08” mógł wziąć najbliższą etykietę przed skokiem. Zrzuty pochodzą z kilku dni (ograniczenie 5) | 35% | niespójność dat w samych zrzutach; brak eksportu z wartościami dziennymi | Operator podał konkretną datę |
| H3 | Wykrycie z innego źródła przed 02.09 (linki zewnętrzne, stara mapa, danaco-lex.pl) | 5% | — | build z 29.07 nie ma tras ani segmentu 4; `grep` w źródłach danaco-lex.pl nie znalazł żadnego odnośnika do `e-kancelaria.app/przepisy`; zbiór 73 = lista mapy co do adresu |
| H4 | Strefa czasowa (PT vs UTC vs CEST) | ≈0% | — | różnica wynosi najwyżej 9 h, czyli co najwyżej jedna doba, a potrzeba 4–5 dni |
| H5 | Inne / nieznane (np. korekta danych GSC) | 15% | — | — |

**Jak rozstrzygnąć:** Operator eksportuje szczegóły powodu „Strona wykryta – obecnie niezindeksowana”
(przycisk „Eksportuj” → arkusz „Wykres”, wartości dzienne z datą). Wartość 2 w dniach 29.08–02.09 i
75 od 03/04.09 potwierdza H1/H2. Dodatkowo Sprawdzanie adresu URL dla jednego artykułu pokaże w
„Wykryto przez” mapę `https://e-kancelaria.app/sitemap/4.xml` (potwierdzenie źródła wykrycia).

**Znaczenie praktyczne:** niezależnie od hipotezy strefa przepisów jest w kolejce Google **od 7 dni,
a nie od 13**. Stan „wykryta, niepobrana” po tygodniu jest przy tak małym popycie typowy, a nie awaryjny.
Problemem jest to, co pokazują statystyki obchodu (G-05) i treść (G-10), a nie sama data.

---

## 3. „Weryfikacja: zakończona bez błędów” przy 75 adresach — co to znaczy

1. **Weryfikacja dotyczy zestawu adresów, który istniał w chwili jej rozpoczęcia.** Tu start był
   30.05.2026, kiedy powód „wykryta” miał około 4 adresów (wykres: 4 w dniu 12.06). Według pomocy Search Console
   stan „Zakończona” (Passed) oznacza, że adresy z kolejki weryfikacji sprawdzono i już nie mają
   tego problemu.
2. **Nowe adresy wykryte zwykłym obchodem po starcie weryfikacji są „kolejnymi wystąpieniami” problemu,
   ale nie należą do starej kolejki.** 73 adresy przepisów doszły 03.09, więc weryfikacja z 30.05
   ich nie obejmowała. Zakończyła się 05.09 wynikiem dla starego zestawu.
3. **„Wykryta – obecnie niezindeksowana” nie jest błędem**, tylko stanem kolejki: Google zna adres, ale
   go nie pobrał. „Naprawa” w sensie weryfikacji to wyłącznie pobranie adresu przez Googlebota —
   niezależnie od tego, czy potem trafi do indeksu.
4. **Wyjątek do sprawdzenia:** `/dla-mediow` i `/miasta/gdansk` są w tym powodzie od czerwca.
   Jeśli należały do zestawu z 30.05, a zostały pobrane dopiero 07.09 (dziennik), to 05.09 nie mogły
   „przejść”. To oznacza, że zestaw z 30.05 był inny (np. 4 adresy z 12.06, które później
   zaindeksowano albo przeniesiono), a te dwa są „nowymi wystąpieniami”. Rozstrzyga to karta
   „Szczegóły weryfikacji” (lista adresów z datą i stanem). Operator powinien ją wyeksportować.

**Wniosek:** ten stan nic nie mówi o 75 bieżących adresach. Nie wolno go czytać jako „problem
rozwiązany”. Nowej weryfikacji nie uruchamiać przed zmianami opisanymi w § 1.4 (poprzednia trwała
98 dni i nie przyspieszyła obchodu).

Źródła: [Validation details — Search Console Help](https://support.google.com/webmasters/answer/9216203?hl=en),
[Page indexing report — Search Console Help](https://support.google.com/webmasters/answer/7440203?hl=en).

---

## 4. Ustalenia

### G-01. Strefa przepisów: 73 adresy wykryte, żaden kodeks ani artykuł niepobrany

- **Dowód:** `googlebot-zweryfikowany.log`. Pobrania `/sitemap/4.xml` → 200 w dniach 03.09 11:40:05, 04.09 10:28:53
  i 06.09 14:45:57. Z adresów strefy pobrano tylko `/przepisy` (07.09 06:25:12, 10.09 03:17:50 ×2) oraz
  4 ładunki `/przepisy?_rsc=` (03.09 16:43, renderowanie strony głównej). **0 pobrań** z 72 adresów
  `/przepisy/<kodeks>` i `/przepisy/<kodeks>/art-*`. GSC: „Ostatnie skanowanie: Nie dotyczy” dla wszystkich 75.
  Wszystkie 73 → 200, `index, follow`, canonical własny (`strony.json`).
- **Przyczyna:** niski popyt na indeksowanie domeny (G-05) połączony ze słabą pozycją strefy w linkach
  wewnętrznych (G-07). Hub `/przepisy` jest pobierany, bo prowadzą do niego linki z całego serwisu
  (241 linków wchodzących). Artykuły mają po 1.
- **Wpływ SEO:** 30% mapy poza indeksem. Po pobraniu, przy obecnej treści (G-10), duża część
  prawdopodobnie przejdzie do „zeskanowana – niezindeksowana” (szacunek na podstawie 7 odrzuceń
  lepiej rozbudowanych stron usług).
- **Krytyczność:** wysoka.
- **Rozwiązanie:** § 1.4 pkt 3–4. Mierzyć tygodniowo liczbę unikalnych `/przepisy/*/art-*` pobranych
  przez zweryfikowanego Googlebota. To wskaźnik wyprzedzający raport GSC o 1–2 tygodnie.

### G-02. Data „75 od 29.08” jest niezgodna z datą powstania strefy (02.09)

- **Dowód:** § 2.1 — build z 29.07 bez tras i z pustym segmentem 4, pierwsze 200 na `/przepisy`
  02.09 16:02:32 UTC, commit `b3c76ab` 02.09 16:10:38 UTC, pierwsze pobranie `/sitemap/4.xml` przez
  Googlebota 03.09 11:40:05 UTC.
- **Przyczyna:** najpewniej artefakt wykresu GSC po przerwie w danych (H1, 45%) albo odczyt osi zrzutu
  (H2, 35%). Strefa czasowa jest wykluczona.
- **Wpływ SEO:** brak bezpośredniego. Pomyłka w dacie skróciłaby jednak wrażenie „ile to już trwa”
  i mogłaby popchnąć do zbędnych działań (masowe prośby o indeksację).
- **Krytyczność:** niska.
- **Rozwiązanie:** eksport wykresu dziennego z GSC (§ 7). Opisywać zrzuty datą wykonania.

### G-03. Stan „Weryfikacja zakończona bez błędów” nie dotyczy bieżących 75 adresów

- **Dowód:** start 30.05, koniec 05.09. Adresy przepisów wykryte 03.09, czyli po starcie. Pomoc GSC
  (Validation details).
- **Przyczyna:** mechanika weryfikacji (§ 3).
- **Wpływ SEO:** brak bezpośredniego. Ryzyko błędnej interpretacji przez zespół.
- **Krytyczność:** niska.
- **Rozwiązanie:** wyeksportować „Szczegóły weryfikacji”. Nową weryfikację uruchomić dopiero po
  wzbogaceniu treści i dodaniu linków.

### G-04. 7 stron „zeskanowana – niezindeksowana” oceniono na treści sprzed poprawek, a Google od lipca ich nie odwiedzał

- **Dowód:** ostatnie skanowania w GSC: 12.05–05.07.2026, czyli przed przenosinami z Vercela (29.07) i przed
  poprawkami z 01–04.09 (m.in. 103 błędy gramatyczne na 105 stronach → 0, własna treść dla 105 par —
  `PRZEKAZANIE-SESJI.md` § 3, git `a3dce6f`, `8e4f72a`, `9b149ba`). W dzienniku 02–10.09 pobrana tylko
  `/rozwod/katowice` (07.09 06:19:27, smartphone, 200, 27 108 B). Pozostałe 6: 0 pobrań. Strony mają
  1061–1793 słowa w `<main>` i 11–34 linki wchodzące z treści, więc to nie jest problem sieroctwa.
  Podobieństwo stron tego samego tematu między miastami wzrosło z 54% do 74%
  (`PROWADZENIE-ekancelaria.md` § 8).
- **Przyczyna:** decyzja jakościowa Google. Szablon 7 tematów × 15 miast, treść w dużej części wymienna
  między miastami, YMYL bez imiennego autora z uprawnieniami, blok 5 opinii „klientów” bez pokrycia
  (`src/data/social-proof.ts`), a strony nie mają rodzica w hierarchii (G-09).
- **Wpływ SEO:** to sygnał ostrzegawczy dla całego szablonu 105 stron, czyli głównej powierzchni SEO.
- **Krytyczność:** wysoka.
- **Rozwiązanie:** czekać na trwającą weryfikację (start 07.09) i jej nie restartować. Treść naprawdę
  unikalną dla pary temat×miasto (wydziały sądów, właściwość, lokalne terminy — dane wskazane w
  `PRZEKAZANIE-SESJI.md` § 5) wprowadzić najpierw na tych 7 stronach. Rozstrzygnąć sprawę opinii
  i autora (to decyzja Operatora z prawnikiem). Po zmianie użyć „Poproś o zindeksowanie” **pojedynczo**
  dla tych 7 adresów, bo to mieści się w limicie i ma sens po realnej zmianie.

### G-05. Popyt na indeksowanie jest wąskim gardłem, a serwer nie jest

- **Dowód:** 287 żądań zweryfikowanego Googlebota w ~8,5 doby. Z tego `/_next/*` 109 (38%), `robots.txt`
  53 (18%), mapy 16, ładunki `?_rsc=` 40 (jedna seria 03.09 16:43), zasoby graficzne ~30. **Strony HTML: 36
  pobrań, 22 unikalne adresy.** Dziennie: 1, 1, 1, 4, 5, 9, 0, 4, 11. Brak 429 i 5xx, mediana czasu 4 ms.
  UA: 164 Googlebot desktop/ogólny, 88 smartphone, 24 Image, 11 Googlebot „Chrome” (renderowanie).
  Dla porównania: 01–02.09 około 23 żądań/dobę przy 169 adresach (`PRZEKAZANIE-SESJI.md` § 1).
- **Przyczyna:** młoda domena `.app` po migracji z Vercela (29.07), mało sygnałów ważności (linki
  zewnętrzne nieznane, ograniczenie 4), duża część mapy to nowe lub szablonowe adresy.
- **Wpływ SEO:** przy ~4,5 strony HTML dziennie pełny przegląd 243 adresów trwałby co najmniej ~54 dni
  (szacunek: 243 / 4,5, bez uwzględnienia ponownych odwiedzin stron już zaindeksowanych — w praktyce dłużej).
- **Krytyczność:** wysoka.
- **Rozwiązanie:** zwiększyć popyt, a nie „oszczędzać budżet”. Linki kontekstowe do stron priorytetowych,
  mniejsza liczba adresów niskiej wartości w mapie, prawdziwy `lastmod`, pozyskanie wzmianek i linków
  zewnętrznych (zakres agenta off-page). Odchudzanie robots.txt nic tu nie da (zgodnie z
  `PRZEKAZANIE-SESJI.md` § 1).

### G-06. `<lastmod>` = 2026-09-04 na wszystkich 243 adresach i w indeksie map

- **Dowód:** `src/data/data-stanu.ts:11` `DATA_STANU = "2026-09-04T00:00:00.000Z"`, używana w
  `src/app/sitemap.ts` (`const now = DATA_STANU`) i `src/app/sitemap-index.xml/route.ts`. `crawl/mapa-4.xml`:
  każdy wpis ma `2026-09-04`. Artykuły są `force-dynamic`
  (`src/app/przepisy/[akt]/[artykul]/page.tsx:16`), a treść pochodzi z bazy LEX, więc data nie odpowiada
  żadnej realnej zmianie.
- **Przyczyna:** poprzednia rekomendacja (S-4, 01.09: „lastmod z czasu żądania”) została wdrożona jako
  jedna stała dla całej witryny. Pomiar pokazuje, że nowa postać też nie niesie sygnału.
- **Wpływ SEO:** Google pomija `lastmod`, któremu nie może ufać. Traci się jedyny tani sygnał „ta
  strona się zmieniła — pobierz ją ponownie”, akurat teraz, gdy 7 odrzuconych stron dostało nową treść.
  `changefreq` i `priority` Google ignoruje.
- **Krytyczność:** średnia.
- **Rozwiązanie:** `lastmod` dla każdego adresu z daty realnej zmiany treści: pole daty w danych
  (`cities`, `topics`, `porady`, `przepisy.ts`), a dla artykułów data stanu aktu z LEX. Indeks map
  z datą najnowszej zmiany w danym segmencie. Nie podbijać przy wydaniach bez zmiany treści.

### G-07. Strefa przepisów: 1 link wchodzący na artykuł, głębokość 3, brak linków w poprzek

- **Dowód:** `strony.json`: 66 artykułów — linki wchodzące min 1, mediana **1**, maks 16. 6 kodeksów —
  mediana 10,5. `analiza-struktury.txt`: segment 4 `{1: 1, 2: 27, 3: 45}`. Blok „Przepisy w tej
  sprawie” na 105 stronach miejskich (`prace-20260903.md` § 4) linkuje do kodeksów, a nie do artykułów
  (wniosek z rozkładu). Artykuł linkuje tylko okruszki i CTA `/zgloszenie`.
- **Przyczyna:** projekt nurtu D ograniczył powiązania do etapów D-5/D-6 „po bramce obserwacji”.
- **Wpływ SEO:** Google ocenia te adresy jako mało ważne w serwisie, co bezpośrednio obniża ich
  pozycję w kolejce obchodu.
- **Krytyczność:** wysoka.
- **Rozwiązanie:** linki kontekstowe z porad i stron usług do 2–5 właściwych artykułów. Na artykule
  „powiązane przepisy” (ten sam rozdział) i „porady, które powołują ten przepis”. Z koncentratora
  kodeksu — wszystkie artykuły. Szczegóły architektury — raport agenta struktury.

### G-08. `/dla-mediow` i `/miasta/gdansk` — Google pobrał je 07.09, stan w GSC jest nieaktualny

- **Dowód:** `googlebot-zweryfikowany.log`: 07.09 06:01:25 `/dla-mediow` 200 i 07.09 06:25:12 `/miasta/gdansk`
  200 (smartphone, z zasobami renderowania). `strony.json`: po 241 linków wchodzących, ale
  `/dla-mediow` ma tylko 1 link z treści `<main>` (reszta to stopka i nawigacja). Wcześniej robot nie
  odwiedzał ich od przełomu czerwca i lipca (`PRZEKAZANIE-SESJI.md` § 10).
- **Przyczyna:** zbieżność w czasie (07.09 06:01–06:25, a także `/rozwod/katowice`) ze startem weryfikacji
  „zeskanowana” 07.09 albo z ręczną prośbą o indeksację. Hipoteza — nie da się odróżnić bez historii
  działań Operatora.
- **Wpływ SEO:** przy następnej aktualizacji raportu oba adresy wyjdą z „wykryta”, trafiając do indeksu albo
  do „zeskanowana – niezindeksowana”.
- **Krytyczność:** średnia.
- **Rozwiązanie:** za 7–14 dni sprawdzić oba adresy w Sprawdzaniu adresu URL. Nie ponawiać prośby.

### G-09. Koncentratory tematów zwracają 404 — 105 stron usług nie ma rodzica

- **Dowód:** `crawl/podsumowanie.tsv`: `https://e-kancelaria.app/rozwod` → 404, `noindex`.
  `linki-spoza-mapy-status.txt`: `/rozwod` 404, `/spadki` 404. Brak `src/app/[topic]/page.tsx` (pakiet danych).
  Sprawa była opisana 04.09 w `00-SPIS.md` jako „do decyzji bez gotowej łaty” — pomiar 10.09 pokazuje,
  że nadal jest otwarta.
- **Przyczyna:** brak pliku trasy.
- **Wpływ SEO:** brak węzła, który skupiałby linki i sygnał tematyczny dla 15 stron każdego tematu.
  Strony miejskie konkurują ze sobą bez strony nadrzędnej, co wzmacnia wrażenie szablonu (G-04).
- **Krytyczność:** średnia.
- **Rozwiązanie:** strony `/rozwod`, `/spadki`, `/windykacja`, `/prawo-pracy` i pozostałe z własną
  treścią przeglądową, linkami do 15 miast, porad i przepisów. Dodać do mapy.

### G-10. Treść stron artykułów to tekst ustawy bez wartości dodanej

- **Dowód:** `analiza-struktury.txt` `SLOWA seg4` 68–286 (poza jednym wyjątkiem 1429), mediana 128 słów
  w `<main>` (`strony.json`), z czego około 50 to szablon. HTML ~84 kB i 17 skryptów na artykuł (`crawl/html/_przepisy_*`).
  Title według wzoru „Art. N Kodeksu … | e-kancelaria.app”, description szablonowe (pakiet danych).
- **Przyczyna:** strefa została zaprojektowana jako okno na bazę LEX (commit `b3c76ab`), a nie jako treść
  redakcyjna.
- **Wpływ SEO:** dla Google to duplikat treści dostępnej w ISAP i setkach serwisów. Nawet po pobraniu
  indeksacja jest mało prawdopodobna, a duży udział takich stron może obniżać ocenę jakości witryny
  YMYL (ryzyko, nie pomiar).
- **Krytyczność:** wysoka.
- **Rozwiązanie:** § 1.4 pkt 3: wzbogacić wybrane artykuły (wyjaśnienie prostym językiem, typowe sytuacje,
  terminy, orzecznictwo z LEX, powiązane porady i usługi, FAQ), a pozostałe czasowo zdjąć z mapy
  i dać im `noindex`. Decyzja Operatora — koordynacja z raportem agenta treści.

### G-11. Core Web Vitals — brak danych terenowych do oceny

- **Dowód:** PSI API 10.09 → 429 `RESOURCE_EXHAUSTED` (dzienny limit anonimowego projektu). Brak zrzutu raportu CWV
  z GSC w pakiecie. Ruch według `serwis/statystyki/dzienne.json`: 400–700 odsłon dziennie w 06–10.09 (licznik
  własny, z domieszką botów), więc dane CrUX dla pojedynczych adresów najpewniej nie istnieją; dla całej
  domeny mogą istnieć. Wiadomo z pomiarów: TTFB 4 ms (Googlebot), HTML mediana 149 kB, 17–20 skryptów,
  101 KiB nieużywanego JS i opóźnienie renderowania LCP (`prace-20260903.md` § 10).
- **Przyczyna:** ograniczenie pomiaru.
- **Wpływ SEO:** CWV nie tłumaczą problemu indeksacji (nie wpływają na decyzję o pobraniu). Liczą się
  jako słaby sygnał rankingowy dopiero dla stron w indeksie.
- **Krytyczność:** niska.
- **Rozwiązanie:** Operator eksportuje raport CWV (telefon i komputer). Dodatkowo CrUX API lub PSI z
  własnym kluczem API dla domeny i 5 wzorców adresów. Przy „Za mało danych” — pomiar laboratoryjny
  Lighthouse plus RUM z własnego `/track`.

### G-12. HTTPS — bez zastrzeżeń

- **Dowód:** certyfikat Let's Encrypt `YE2`, `CN=e-kancelaria.app`, SAN apex + www, ważny
  28.07.2026–26.10.2026 (pomiar `openssl s_client` 10.09). HSTS `max-age=63072000; includeSubDomains; preload`
  (`crawl/nagl/*`). HTTP → HTTPS 301 (vhost, blok `listen 80`), www → apex 301. Wszystkie 243 adresy mapy
  mają schemat https.
- **Przyczyna:** —
- **Wpływ SEO:** raport HTTPS w GSC powinien pokazywać 100% adresów HTTPS. Do potwierdzenia eksportem.
- **Krytyczność:** niska.
- **Rozwiązanie:** tylko pilnować odnowienia certyfikatu przed 26.10.2026 (sprawdzić timer certbota —
  brak dostępu z tej sesji).

### G-13. Mobile Usability i Page Experience — raporty wycofane, więc brak danych z GSC

- **Dowód:** Google wycofał raport „Obsługa na urządzeniach mobilnych”, test i API Mobile-Friendly
  z dniem 01.12.2023. Raport „Wrażenia na stronie” (Page Experience) usunięto w 2023 r. i zastąpiono
  stroną z odsyłaczami do CWV i HTTPS. Googlebot pobiera strony HTML głównie UA smartphone (indeksowanie
  mobile-first), np. wszystkie pobrania z 07.09.
- **Przyczyna:** zmiana po stronie Google.
- **Wpływ SEO:** brak. Obsługę mobilną ocenia się Lighthouse i zrzutem renderowania w Sprawdzaniu
  adresu URL.
- **Krytyczność:** niska.
- **Rozwiązanie:** test aktywnego adresu URL (zrzut smartfonowy) dla 3 wzorców stron. Znany z
  `PROWADZENIE-ekancelaria.md` § 8 poziomy przewijany pasek górny przy 1024–1265 px dotyczy desktopu/tabletu.
- **Źródła:** [Search Engine Land — Google officially drops Mobile Usability report](https://searchengineland.com/google-officially-drops-mobile-usability-report-mobile-friendly-test-tool-and-mobile-friendly-test-api-435377),
  [Search Engine Roundtable — Page Experience report deprecated](https://www.seroundtable.com/google-search-console-page-experience-report-mobile-friendly-deprecated-35259.html),
  [Google Search Central Blog, 04.2023](https://developers.google.com/search/blog/2023/04/page-experience-in-search).

### G-14. Diagnostyka indeksacji: 7 dni dziennika, brak hosta w zapisie, własne sondy udają Googlebota

- **Dowód:** retencja `/var/log/nginx/e-kancelaria.access.log*` = 01.09 23:44 → dziś, więc dnia 29.08 nie da się
  sprawdzić. `log_format ekancelaria` (`/etc/nginx/conf.d/e-kancelaria-wspolne.conf:10-13`) nie zapisuje
  `$host` ani `$scheme`, dlatego 3 odpowiedzi **301 na `/robots.txt`** dla zweryfikowanego Googlebota
  (07.09 23:08, 09.09 12:31, 10.09 03:37, 46 B, z czasem zaplecza) nie da się przypisać do hosta (najpewniej
  `www` albo `http`, co byłoby zachowaniem poprawnym). `googlebot-podsumowanie.txt`: 608 z 902 żądań
  z nagłówkiem „Googlebot” pochodzi z własnych adresów OVH (162.19.226.145, 2001:41d0:…).
- **Przyczyna:** domyślna rotacja i format dziennika bez hosta. Sondy audytowe z UA Googlebota (pułapka
  opisana w `PRZEKAZANIE-SESJI.md` § 6.3 nadal zaśmieca dane).
- **Wpływ SEO:** pośredni. Nie da się zestawić dziennika z opóźnionymi o 3–7 dni raportami GSC,
  a każda korelacja wymaga ręcznego odsiewu.
- **Krytyczność:** średnia.
- **Rozwiązanie:** dopisać `$host $scheme` do formatu. Dobowy zrzut zweryfikowanego Googlebota z retencją
  ≥90 dni (zbieżne z pkt 24 raportu Etapu 0). Własne sondy z UA `e-kancelaria-audyt/1.0` zamiast
  „Googlebot”. Obserwator indeksacji (danaco-data) rozszerzyć o licznik adresów segmentu 4.

### G-15. Bramka decyzyjna nurtu D („2–3 tygodnie obserwacji segmentu 4 w GSC”) niczego nie zmierzy

- **Dowód:** `stan-wykonania-20260902.md`: „Nurt D etapy 2–7 … po 2–3 tygodniach obserwacji segmentu 4
  w Search Console”. Pomiar: 0 z 72 adresów segmentu (poza hubem) pobranych w 7 dni od wykrycia.
- **Przyczyna:** założenie, że Google szybko pobierze i oceni nowy segment.
- **Wpływ SEO:** etapy, które mogłyby podnieść wartość strefy (powiązania, orzecznictwo — D-5/D-6),
  czekają na sygnał, który przy obecnym popycie nie nadejdzie. To błędne koło.
- **Krytyczność:** średnia.
- **Rozwiązanie:** zamienić bramkę na mierniki z dziennika (liczba pobranych artykułów w tygodniu,
  odsetek przejść do „zaindeksowana” vs „zeskanowana – niezindeksowana”). Powiązania (D-5) wykonać przed
  bramką, bo są warunkiem pobrania, a nie jego skutkiem.

### G-16. Mapy witryn: technicznie poprawne, stan w GSC nieznany, podwójna deklaracja w robots.txt

- **Dowód:** `crawl/robots.txt`: `Sitemap:` indeks + 5 segmentów. `sitemap-index.xml`: 5 segmentów,
  200. `/sitemap.xml` → 301 na indeks (vhost, blok `location = /sitemap.xml`). Segmenty 0/1/2/3/4 = 29/16/20/105/73
  adresów, wszystkie 200 i indeksowalne. Googlebot pobiera indeks raz dziennie (02–10.09), segmenty rzadko
  (4.xml 3 razy, 3.xml raz, 0.xml raz).
- **Przyczyna:** —
- **Wpływ SEO:** brak błędu. Podwójna deklaracja jest nieszkodliwa, ale w raporcie Mapy witryn może
  zdublować wpisy i utrudnić odczyt „Wykryte strony” dla segmentu.
- **Krytyczność:** niska.
- **Rozwiązanie:** w GSC zostawić przesłany wyłącznie `sitemap-index.xml` (usunąć ewentualne stare
  wpisy `/sitemap.xml` i adresy z czasów Vercela). Odczytać dla każdego segmentu stan, datę ostatniego odczytu
  i liczbę wykrytych stron, a potem przejść filtrem „mapa witryny: sitemap/4.xml” do raportu Indeksowanie stron.

### G-17. Wdrożone wcześniej rekomendacje — pomiar potwierdza działanie

| Rekomendacja (źródło) | Pomiar 10.09 | Wniosek |
|---|---|---|
| `Disallow: /*?_rsc=` (`20260904-robots-rsc.txt`, wdrożone 04.09) | ostatnie żądania `?_rsc=` Googlebota: 03.09 16:43; po 04.09 — 0 | działa |
| `?dpl=` → 410 (01–02.09) | Googlebot dostał 410 w dniach 03.09 i 08.09 | działa; adresy wypadną z raportu z czasem |
| Sieroty — linki do strefy przepisów i `/konsultacja` (03.09) | 0 adresów bez linku wchodzącego z treści (`strony.json`) | działa, ale siła linków do artykułów jest za mała (G-07) |
| `/przepisy` `burst=30` (04.09) | vhost: `location /przepisy { limit_req … burst=30 nodelay; }`; 0× 429 dla Googlebota | działa |
| `lastmod` nie z czasu żądania (S-4) | stała `DATA_STANU` | wdrożone, ale bez wartości — G-06 |
| `/zgloszenie` bez `noindex`, w mapie (03–04.09) | 200, `index, follow` | działa |

- **Krytyczność:** niska (informacyjne).

---

## 5. Tabela zbiorcza: Problem → Przyczyna → Wpływ → Priorytet → Rozwiązanie

| Id | Problem | Przyczyna | Wpływ | Priorytet | Rozwiązanie |
|---|---|---|---|---|---|
| G-01 | 73 adresy `/przepisy` wykryte, 0 kodeksów/artykułów pobranych | niski popyt + słabe linki wewnętrzne | 30% mapy bez szansy na ruch | **P1 wysoki** | wzbogacenie wybranych, linki kontekstowe, reszta poza mapą |
| G-10 | artykuły = tekst ustawy, mediana 128 słów | strefa jako okno na bazę, bez redakcji | po pobraniu najpewniej odrzucone; ryzyko jakości witryny | **P1 wysoki** | decyzja: wzbogacić lub `noindex` + zdjęcie z mapy |
| G-07 | artykuł: 1 link wchodzący, głębokość 3 | powiązania odłożone do D-5/D-6 | niska ważność w kolejce | **P1 wysoki** | linki z porad i usług do artykułów, linki art↔art |
| G-04 | 7 stron „zeskanowana – niezindeksowana” | szablon miasto×temat, YMYL bez eksperta, ocena na starej treści | zagrożone 105 stron głównej powierzchni SEO | **P1 wysoki** | unikalne dane lokalne na 7 stronach, autor, opinie; pojedyncze prośby po zmianie |
| G-05 | ~4,5 strony HTML/dobę | młoda domena, słabe sygnały ważności | pełny przegląd ≥54 dni (szacunek) | **P1 wysoki** | zwiększać popyt (linki, mniej adresów niskiej wartości), nie ciąć budżetu |
| G-09 | koncentratory tematów → 404 | brak trasy `[topic]` | brak węzła tematycznego | P2 średni | 7 stron tematów z treścią i linkami |
| G-06 | stały `lastmod` na 243 adresach | jedna stała `DATA_STANU` | brak sygnału ponownego pobrania | P2 średni | `lastmod` z daty realnej zmiany dla każdego adresu |
| G-15 | bramka D-4 mierzy GSC, a strefa nie jest pobierana | błędne założenie tempa | blokada etapów podnoszących wartość | P2 średni | mierniki z dziennika; D-5 przed bramką |
| G-14 | dziennik 7 dni, bez `$host`, sondy z UA Googlebota | domyślna konfiguracja | brak korelacji z GSC | P2 średni | format z hostem, zrzut 90 dni, własny UA sond |
| G-08 | `/dla-mediow`, `/miasta/gdansk` — stan GSC nieaktualny | pobrane 07.09, raport opóźniony | brak (oczekiwana zmiana stanu) | P3 niski | kontrola URL za 7–14 dni |
| G-02 | „75 od 29.08” vs wdrożenie 02.09 | artefakt wykresu / odczyt zrzutu | brak; ryzyko złych decyzji | P3 niski | eksport wykresu dziennego |
| G-03 | „weryfikacja zakończona” przy 75 adresach | weryfikacja obejmuje zestaw z 30.05 | brak; ryzyko złej interpretacji | P3 niski | eksport szczegółów weryfikacji; nowa po zmianach |
| G-11 | brak danych CWV | limit PSI, brak eksportu | nieznany (nie wpływa na indeksację) | P3 niski | eksport raportu CWV, CrUX API z kluczem |
| G-16 | stan map w GSC nieznany | brak eksportu | brak znanego | P3 niski | zostawić tylko indeks; odczyt per segment |
| G-12 | HTTPS | — | brak | P3 niski | pilnować odnowienia przed 26.10 |
| G-13 | Mobile Usability / Page Experience wycofane | decyzja Google 2023 | brak | P3 niski | Lighthouse, zrzut renderowania |
| G-17 | wdrożone rekomendacje | — | działają (poza G-06) | — | bez zmian |

---

## 6. Plan działań w czasie

| Kiedy | Działanie | Kto | Miara sukcesu |
|---|---|---|---|
| do 12.09 | eksporty z GSC (§ 7), 3× Sprawdzanie adresu URL | Operator | rozstrzygnięta data 29.08; znane „Wykryto przez” |
| do 14.09 | decyzja o zakresie indeksowalnym strefy przepisów | Operator + redakcja | lista artykułów „zostają / wzbogacić / noindex” |
| do 21.09 | linki kontekstowe do artykułów, koncentratory tematów, `lastmod` dla każdego adresu | zespół techniczny | ≥3 linki z treści na każdy artykuł w mapie; `lastmod` różne dla różnych adresów |
| do 21.09 | treść lokalna na 7 odrzuconych stronach; pojedyncze prośby o indeksację | redakcja, Operator | 7 próśb, nie więcej |
| od 21.09 co tydzień | pomiar z dziennika: pobrane artykuły, pobrane strony usług, udział smartphone | obserwator indeksacji | wzrost unikalnych stron HTML/tydzień ponad 30 (dziś ~22/8 dni) |
| po 2–4 tyg. od zmian | nowa weryfikacja powodów „wykryta” i „zeskanowana” | Operator | spadek licznika w wykresie dziennym |

---

## 7. Dane do wyeksportowania z GSC przez Operatora

Eksport: przycisk „Eksportuj” → Arkusze Google / Excel / CSV. Wszystkie eksporty z datą wykonania
w nazwie pliku.

| Raport (ścieżka w GSC) | Co wyeksportować | Po co |
|---|---|---|
| **Indeksowanie → Strony**, widok główny | eksport z filtrem „Wszystkie znane strony”, osobno „Wszystkie przesłane strony” i filtr mapy `sitemap/4.xml` | dzisiejsza liczba zaindeksowanych; porównanie z 156 z 28.08; stan samego segmentu 4 |
| jw. → powód „Strona wykryta – obecnie niezindeksowana” | eksport szczegółów: arkusz **Wykres (wartości dzienne)** i Tabela (do 1000 adresów) | **rozstrzyga datę 29.08** (G-02) |
| jw. → „Szczegóły weryfikacji” dla obu powodów | lista adresów z datą pierwszego wykrycia i stanem (Oczekująca / Zakończona / Niepowodzenie) | który zestaw „przeszedł” 05.09 (G-03); postęp weryfikacji z 07.09 |
| jw. → „Strona zeskanowana, ale jeszcze nie zindeksowana” | wykres dzienny i tabela z „Ostatnim skanowaniem” | czy 7 stron zostało ponownie pobranych po poprawkach |
| **Ustawienia → Statystyki indeksowania** (90 dni) | wykres dzienny: łączna liczba żądań, rozmiar pobrania, średni czas odpowiedzi; podział: **według odpowiedzi, typu pliku, celu (Odkrywanie / Odświeżanie), typu Googlebota**; stan hosta (robots.txt, DNS, połączenie); osobno dla hostów `e-kancelaria.app`, `www.`, `api.` | historia sprzed 01.09, której brak w dziennikach; odsetek „Odkrywania”; ewentualne problemy z dostępnością w sierpniu |
| **Mapy witryn** | lista przesłanych map: adres, typ, data przesłania, data ostatniego odczytu, stan, liczba wykrytych stron (dla każdego segmentu) | czy GSC odczytał segment 4 i ile adresów w nim widzi; wykrycie starych map |
| **Linki** | „Najczęściej linkowane strony” (zewnętrzne), „Najczęściej linkujące witryny”, „Najczęstsze teksty linków”, „Linki wewnętrzne — najczęściej linkowane strony”; przycisk „Eksportuj linki zewnętrzne → Najnowsze linki” (z datą pierwszego wykrycia) | profil linków (ograniczenie 4); czy do `/przepisy/*` prowadzi cokolwiek z zewnątrz (H3); jak Google widzi linki wewnętrzne do strefy |
| **Skuteczność → Wyniki wyszukiwania** | 16 miesięcy, typ „Internet”; wymiary: Zapytania, Strony, Kraje, Urządzenia, Daty; osobne eksporty z filtrem strony: zawiera `/przepisy`, `/porady/`, wzorzec miast (`/rozwod/`, `/spadki/`…) | wyjściowy stan widoczności; które strony w ogóle mają wyświetlenia; wpływ migracji 29.07 |
| **Podstawowe wskaźniki internetowe** | telefon i komputer: liczba adresów dobre / do poprawy / słabe albo komunikat „Za mało danych” | G-11 |
| **HTTPS** | liczba adresów HTTPS i nie-HTTPS, przyczyny | G-12 |
| **Sprawdzanie adresu URL** (zrzuty, nie eksport) | dla `/przepisy/kodeks-cywilny/art-118`, `/przepisy/kodeks-cywilny`, `/rozwod/katowice`, `/dla-mediow`: sekcja „Indeksowanie strony” (Wykryto przez, Strona odsyłająca, Ostatnie skanowanie, Robot, Kanoniczny wybrany przez Google) i zrzut z testu aktywnego adresu | źródło wykrycia, render mobilny |
| **Bezpieczeństwo i ręczne działania** | zrzut „Nie wykryto problemów” | wykluczenie kary ręcznej |

Po otrzymaniu eksportów należy dopisać do tego raportu aneks z rozstrzygnięciem G-02 i G-03 oraz
z bazą liczbową (zaindeksowane / przesłane) do pomiaru skutków działań.

---

## 8. Źródła zewnętrzne

- [Validation details — Search Console Help](https://support.google.com/webmasters/answer/9216203?hl=en)
- [Page indexing report — Search Console Help](https://support.google.com/webmasters/answer/7440203?hl=en)
- [Google Search Central Blog — The role of page experience in creating helpful content (04.2023)](https://developers.google.com/search/blog/2023/04/page-experience-in-search)
- [Search Engine Land — Google officially drops Mobile Usability report, Mobile-Friendly Test tool and API](https://searchengineland.com/google-officially-drops-mobile-usability-report-mobile-friendly-test-tool-and-mobile-friendly-test-api-435377)
- [Search Engine Roundtable — Search Console will drop Page Experience report, Mobile Usability report and Mobile-Friendly tests](https://www.seroundtable.com/google-search-console-page-experience-report-mobile-friendly-deprecated-35259.html)
- [Google Search Central Blog — Sitemaps ping endpoint is going away (06.2023)](https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping)

---

Danaco Core CRS / audyt SEO e-kancelaria.app, Etap 1 — Agent 2 / 10.09.2026
