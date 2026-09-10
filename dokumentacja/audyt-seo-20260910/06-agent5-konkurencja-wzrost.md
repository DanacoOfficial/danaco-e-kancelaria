# Konkurencja, widoczność i strategia wzrostu — e-kancelaria.app

| Pole | Wartość |
|---|---|
| Dokument | Agent 5 — konkurencja SEO, widoczność, klastry tematyczne, luki słów kluczowych, plan wzrostu |
| Data | 10.09.2026 |
| Witryna | https://e-kancelaria.app (Next.js 16, własny serwer za nginx) |
| Charakter | audyt wyłącznie odczytowy — żadnych zmian na produkcji ani w źródłach |
| Oznaczenia | **[Z]** zmierzone / zaobserwowane, **[O]** ocena ekspercka, **[S]** szacunek z uzasadnieniem |
| Identyfikatory | `K-01` … `K-12` |

---

## 1. Zakres

1. Konkurencja SEO na frazy kluczowe dla oferty: rozwód, alimenty, nakaz zapłaty, przedawnienie (art. 118 KC), prawo pracy, spadki, porada prawna online, frazy lokalne.
2. Konkurencja lokalna — kancelarie w miastach z `src/data/cities.ts` (15 miast: Warszawa, Kraków, Wrocław, Poznań, Gdańsk, Łódź, Katowice, Szczecin, Lublin, Bydgoszcz, Białystok, Częstochowa, Toruń, Gdynia, Radom).
3. Konkurencja branżowa — serwisy AI/online pomocy prawnej, bazy przepisów, generatory wzorów.
4. Udział w rynku organicznym (jakościowo), klastry tematyczne i architektura hub-and-spoke, luki słów kluczowych, potencjał ruchu.
5. Plan: quick wins (0–30 dni), działania średnioterminowe (1–3 mies.), długoterminowe (3–12 mies.).

Poza zakresem (inni agenci): szczegóły techniczne indeksacji (Agent 1, `T-xx`), profil linków i digital PR (Agent 4, `L-xx`). Tam, gdzie ustalenie konkurencyjne wynika z ich ustaleń, odsyłam do identyfikatora zamiast powtarzać.

## 2. Metoda

| Źródło | Co z niego wzięto |
|---|---|
| `01-pakiet-danych-audytu.md` | fakty bazowe: 243 adresy mapy, GSC (75 „wykryte”, 7 „zeskanowane”), Googlebot 287 żądań w 8 dni, ruch organiczny 82 wejścia / 57 IP w 9 dni |
| `surowe/pelny-crawl/strony.tsv`, `analiza-struktury.txt` | liczba słów w `<main>`, linki wchodzące, głębokość, tytuły — dla każdej strony |
| `surowe/ruch-organiczny-podsumowanie.txt`, `ruch-ads-podsumowanie.txt` | strony docelowe ruchu z wyszukiwarek i z Google Ads |
| `surowe/googlebot-zweryfikowany.log` | które strony poradników i miast Google w ogóle pobiera |
| `surowe/crawl/html/_przepisy_kodeks-cywilny_art-118.html` | linki i treść w `<main>` przykładowego artykułu |
| Źródła `/srv/danaco/e-kancelaria/budowa/e-kancelaria/src/` | `data/topics.ts` (7 tematów + listy fraz), `data/cities.ts` (15 miast), `data/porady.ts` (15 poradników), `data/przepisy.ts` (6 aktów, 66 artykułów), `data/przepisy-tematu.ts`, `app/sitemap.ts`, `app/porady/*/page.tsx`, `app/[topic]/[miasto]/page.tsx`, `components/seo/*` |
| `surowe/konfiguracja-dok/*` | co już wdrożono (żeby nie powtarzać): `prace-20260903.md`, `stan-wykonania-20260902.md`, `00-SPIS.md`, `PROWADZENIE-ekancelaria.md` |
| WebSearch (10.09.2026) | **20 zapytań**, 134 pozycje wyników zapisane w §4.1 — dosłownie te domeny, które narzędzie zwróciło |
| `05-agent4-off-page-autorytet.md` §4.5 | typologia źródeł linków konkurencji (nie powtarzam, uzupełniam o frazy) |

Nie wykonywano żadnych żądań do e-kancelaria.app poza danymi już zebranymi w pakiecie.

## 3. Ograniczenia (wprost)

| # | Ograniczenie | Skutek dla wniosków | Jak pozyskać dane |
|---|---|---|---|
| O-1 | **WebSearch to nie Google.pl.** Narzędzie działa z lokalizacji w USA, zwraca 5–10 wyników, bez personalizacji, bez gwarancji kolejności zgodnej z Google.pl. | Tabela w §4.1 pokazuje, **kto jest widoczny** na frazę, a nie pozycje. Nie podaję pozycji. | Ręczne sprawdzenie w Google.pl (okno incognito, lokalizacja PL) albo narzędzie do śledzenia pozycji; najlepiej GSC „Skuteczność” dla własnych fraz. |
| O-2 | **Brak wolumenów wyszukiwań.** Nie ma w pakiecie Google Keyword Planner, Senuto, Semrush, Ahrefs. | Nie podaję żadnych wolumenów. Popyt oceniam względnie (§6) na podstawie pośrednich wskaźników. | **Planer słów kluczowych Google Ads** — konto Ads istnieje (tag `AW-18428421445`, 379 kliknięć `gclid` 03–10.09), więc dostęp jest bezpłatny. Do tego Google Trends (porównanie względne) i raport „Wyszukiwane hasła” z kampanii. |
| O-3 | **Brak danych GSC „Skuteczność”** (zapytania, wyświetlenia, CTR, pozycja). Pakiet ma tylko zrzuty stanu indeksacji. | Nie wiadomo, na jakie zapytania witryna ma dziś wyświetlenia. | Eksport GSC → Skuteczność → Zapytania/Strony, 3 miesiące, CSV — przez Operatora, co tydzień. |
| O-4 | **Brak metryk autorytetu konkurentów** (DR/DA, liczba domen linkujących, ruch). | Siłę konkurencji oceniam jakościowo: typ serwisu, domena z dopasowaniem frazy, E-E-A-T. | Bezpłatne limity Ahrefs Webmaster Tools (tylko własna domena), Majestic/Semrush wersje próbne; pakiet płatny tylko po decyzji budżetowej. |
| O-5 | Oceny ruchu z wyszukiwarek pochodzą z dzienników nginx (referer), nie z analityki; część wyszukiwarek nie przekazuje refererów. | 82 wejścia / 9 dni to dolna granica. | Wystarczy do porównań przed/po, bo metoda pozostaje ta sama. |
| O-6 | Rynek AI-legaltech zmienia się szybko; lista konkurentów to stan z 10.09.2026. | Lista niekompletna. | Kwartalny przegląd: App Store/Google Play „prawnik AI”, katalogi legaltech (`L-12`). |

## 4. Stan zmierzony

### 4.1. Kto jest widoczny na frazy kluczowe [Z — WebSearch 10.09.2026]

Poniżej wszystkie domeny zwrócone przez narzędzie, w kolejności zwrotu. **e-kancelaria.app: 0 wystąpień w 134 pozycjach z 20 zapytań.**

| # | Zapytanie | Zwrócone domeny | Dominujący typ |
|---|---|---|---|
| 1 | pozew o rozwód | bydgoszcz.so.gov.pl (wzór .doc), slupinska.eu, kancelariasprawyrodzinne.pl, kreator-sadowy.pl, erozwod.pl | sąd (BIP), kancelarie z blogiem, generator wzorów, serwis tematyczny |
| 2 | alimenty jak uzyskać | kancelariasprawyrodzinne.pl, rozwod-i-podzial-majatku.pl, kancelaria-mohylak.pl, kamk.pl, behrendtiwspolnicy.pl, adwokat-i-alimenty.pl | wyłącznie kancelarie (w tym domeny z frazą w nazwie) |
| 3 | sprzeciw od nakazu zapłaty | bip.kielce.uw.gov.pl (PDF), um.warszawa.pl (rzecznik konsumentów), pl.kruk.eu, rescogitans.pl, antywindykacjakrakow.pl, adwokat-pelka.pl | urzędy, firma windykacyjna, kancelarie |
| 4 | art 118 kc | pwrz.pl (komentarz), arslege.pl, lexlege.pl, i-kancelaria.pl, kwartalnikradcaprawny.kirp.pl, kpr-restrukturyzacja.pl, solace.pl | bazy przepisów z komentarzem, samorząd radców, kancelarie |
| 5 | odwołanie od wypowiedzenia umowy o pracę | mikulski.krakow.pl, adwokat-wroclaw.biz.pl, gowork.pl, pckp.pl, kancelariaglod.pl, kancelariaslowik.pl | kancelarie, portal pracy |
| 6 | porada prawna online | facebook.com/prawnicyonline24, casum.pl, staniszewski-kancelaria.pl, adwokat-miechowska.pl, radcaprawny.info, lexnonstop.com, gov.pl/web/nieodplatna-pomoc, urbanlegal.pl, zapisy-np.ms.gov.pl, en.wikipedia.org | platformy z prawnikami, kancelarie, **państwowa nieodpłatna pomoc prawna** |
| 7 | rozwód katowice adwokat | oferteo.pl, rozwody.pirozek.pl, ggk-kancelaria.pl, chroscielewska-chroscielewski.com, adwokatjsosnowski.pl, adwokaci-reck.pl, adwokat-katowice.pl | agregator z opiniami + lokalne kancelarie z imiennym adwokatem |
| 8 | e-kancelaria.app (marka) | devcomm.pl, beone.pl, e-kancelaria.com (Axfina), jglegal.pl, kancelariaonline.app, naxiom.com | **inne produkty o nazwie „e-Kancelaria”** — żadnego wyniku własnego |
| 9 | pomoc prawna AI online pismo sądowe | apps.apple.com (Prawnicy.ai; AI Czyta Prawo), aipost.pl, kancelaria-szip.pl, lexai.pl, lextool.pl, aiprawnik.pro, lexalpha.pl | aplikacje i serwisy AI |
| 10 | prawnik AI Polska asystent prawny | apps.apple.com (Prawnicy.ai), wolterskluwer.com (LEX Expert AI), lextool.pl, virtualworkforce.ai, prawnicy.ai, prawnikonline.ai, lexai.pl, aiprawnik.pro | AI-legaltech, wydawca LEX |
| 11 | sprzeciw od nakazu zapłaty wzór | inewi.pl, bip.warszawa.so.gov.pl (.doc), eurolege.pl, antywindyk.pl, lexlegisgroup.pl | wzory, sąd (BIP) |
| 12 | pozew o alimenty Kraków | adwokatwieckowska.pl, kancelaria-actio.com, dkk-kancelaria.pl, adwokatstachura.pl, koszykasobczyk.pl, bhs-adwokaci.pl | wyłącznie lokalne kancelarie |
| 13 | wezwanie do zapłaty parking pod marketem czy płacić | portalspozywczy.pl, auto-swiat.pl, autobaza.pl, adwokatopoczno.pl, forum-konsumenta.pl, munipro.pl | **media i fora** — kancelarii mało |
| 14 | zachowek ile wynosi | zachowek.biz.pl, adwokat-wroclaw.biz.pl, youtube.com, slupinska.eu, kancelaria-klisz.pl, prawo-spadkowe-poznan.pl | kancelarie z domeną tematyczną, wideo |
| 15 | sprawa spadkowa Poznań | adwokaci-ks.pl, smadwokaci.pl, gajda-kubik.pl, ozminkowski.pl, adwokatzachowek.pl, sienkoipartnerzy.pl, adwokat-szerszen.pl | wyłącznie lokalne kancelarie |
| 16 | przedawnienie długu ile lat | poradnikprzedsiebiorcy.pl, totalmoney.pl, zachowek.biz.pl, kaczmarski.pl, i-kancelaria.pl, antywindyk.pl, rpms.pl, twojprawnik24.pl | media finansowe, windykacja, kancelarie |
| 17 | rozwód Radom adwokat | oferteo.pl, verba-lex.pl, adwokat-stolarek.pl, biura-prawne.com, topadwokat.com, adwokatchojak.pl, arasim-adwokatradom.pl | agregatory + lokalne kancelarie |
| 18 | odwołanie od wypowiedzenia wzór sąd pracy 21 dni | adwokat-wroclaw.biz.pl, gowork.pl, prawo-pracy.pl, sobotajachira.pl, wypowiedzenie-umowy-o-prace.pl (3 adresy), poradca.pl | **serwis jednotematyczny zajmuje 3 z 8 pozycji** |
| 19 | upadłość konsumencka krok po kroku | cno-legal.pl, asiw.pl, upadłośćkonsumencka.com.pl, upadlosckonsumenta24.pl, eurekarestrukturyzacje.pl, paulewicz.pl, restrukturyzacjekmr.com | kancelarie restrukturyzacyjne, domeny z frazą |
| 20 | art 52 kp zwolnienie dyscyplinarne | aplikuj.pl, pwrz.pl, adwokat-wroclaw.biz.pl, karolinaniedzielska.pl, monitorurzedowy.pl | portal pracy, komentarz, kancelarie |

Obserwacje przekrojowe [Z → O]:

- **Powtarzający się gracze ogólnopolscy:** `adwokat-wroclaw.biz.pl` (4 frazy: 5, 14, 18, 20), `slupinska.eu` (1, 14), `kancelariasprawyrodzinne.pl` (1, 2), `pwrz.pl` (4, 20), `i-kancelaria.pl` (4, 16), `zachowek.biz.pl` (14, 16), `oferteo.pl` (7, 17), `antywindyk.pl` (11, 16). To wzorzec „kancelaria z rozbudowanym blogiem tematycznym” — dokładnie ten segment, w który celują poradniki e-kancelaria.app.
- **Instytucje publiczne** (sądy BIP, urzędy, `gov.pl`, `zapisy-np.ms.gov.pl`) zajmują miejsca na frazy „wzór” i „porada”. Z nimi się nie wygrywa, ale można się do nich odwoływać (cytowanie źródła = sygnał wiarygodności).
- **Serwisy jednotematyczne z domeną z frazy** (`erozwod.pl`, `adwokat-i-alimenty.pl`, `zachowek.biz.pl`, `wypowiedzenie-umowy-o-prace.pl`, `prawo-spadkowe-poznan.pl`) — wskaźnik pośredni, że fraza ma wartość handlową, bo komuś opłaca się budować pod nią całą domenę.

### 4.2. Widoczność własna [Z]

| Miernik | Wartość | Źródło |
|---|---|---|
| Wystąpienia e-kancelaria.app w 134 wynikach WebSearch | **0** | §4.1 |
| Wejścia z wyszukiwarek na strony HTML, 02–10.09 | 82 (≈9/dobę), 57 unikalnych IP | `ruch-organiczny-podsumowanie.txt` |
| Strony docelowe tych wejść | `/` 22, `/porady/wezwanie-do-zaplaty-parking-market` 11, `/o-nas` 3, `/lexarena` 3, `/cennik` 3, pojedyncze strony usług (`/windykacja/lodz` 2, `/spadki/bydgoszcz` 2, `/spadki/warszawa` 1) i prawne | j.w. |
| Wejścia organiczne na `/przepisy/*` | 0 | j.w. |
| Zindeksowane (GSC, 28.08) | 156 | `PRZEKAZANIE-SESJI.md` |
| „Zeskanowane – niezindeksowane” | 7, w tym 5 stron miasto×temat i 2 poradniki z najsilniejszego klastra (`/porady/rozwod-krok-po-kroku`, `/porady/alimenty-jak-uzyskac`) | pakiet §GSC |
| Pobrania przez zweryfikowanego Googlebota 03–10.09: poradniki | `/porady` 1, `/porady/wezwanie-do-zaplaty-parking-market` 1, pozostałe 14 poradników — 0 | `googlebot-zweryfikowany.log` |
| j.w.: strony miasto×temat | 11 pobrań z 105 stron (`/spadki/lublin` 2, reszta po 1) | j.w. |

Wniosek [O]: ruch organiczny istnieje, ale idzie w ~27% na stronę główną (zapytania markowe albo nawigacyjne — bez GSC nie da się rozstrzygnąć) i w ~13% na jeden poradnik niszowy (parking pod marketem). Frazy „głowy” z tematów usługowych nie przynoszą ruchu.

### 4.3. Zasoby treści — inwentarz pod kątem klastrów [Z]

| Zasób | Liczba | Treść w `<main>` | Linki wchodzące (z treści) |
|---|---|---|---|
| Poradniki `/porady/*` | 15 | 797–3 748 słów | od 1 (`upadlosc-konsumencka`) do 41 (`sprzeciw-od-nakazu-zaplaty`) |
| Strony miast `/miasta/*` | 15 | 1 255–1 941 | 12–18 |
| Strony miasto×temat `/[topic]/[miasto]` | 105 | 874–1 268, szablon | 12–17 |
| **Huby tematów `/rozwod`, `/alimenty`, …** | **0 (404)** | — | — |
| Precedensy `/precedensy/*` | 4 + hub | 319–357 | **1** każdy |
| Przepisy `/przepisy/*` | hub + 6 kodeksów + 66 artykułów | artykuły 68–477 (mediana ≈120, z czego ≈50 szablon) | 21 artykułów po 16 (blok „Przepisy w tej sprawie” na stronach miejskich), **45 artykułów po 1** |
| Słownik `/slownik`, orzeczenia `/orzeczenia/[id]` | — | — | `noindex, nofollow` (`app/slownik/page.tsx:10`, `app/orzeczenia/[id]/page.tsx:13`) |

Połączenia między zasobami (kod źródłowy):

| Z → Do | Stan | Dowód |
|---|---|---|
| miasto×temat → przepisy | **jest** (1–3 artykuły na temat, wdrożone 03.09) | `app/[topic]/[miasto]/page.tsx:435–461`, `prace-20260903.md` §4 |
| miasto×temat → poradniki | **jest** | `components/seo/PoradnikKategorii.tsx:20` używany w `app/[topic]/[miasto]/page.tsx` |
| poradnik → miasto×temat | jest w 10 z 15 | `components/seo/PomocPrawnaWMiescie.tsx:33` (`href=/${topic}/${city}`), import w 10 plikach `app/porady/*/page.tsx` |
| **poradnik → przepisy** | **brak w 15 z 15** | `grep '/przepisy' app/porady/*/page.tsx` → 0 trafień |
| **poradnik → inny poradnik** | tylko 3 z 15 (drogowe 2+2, parking 3) | liczba `href="/porady/…"` w plikach |
| **artykuł przepisu → poradnik / usługa** | **brak** — `<main>` art. 118 KC linkuje wyłącznie `/`, `/przepisy`, `/przepisy/kodeks-cywilny`, `/zgloszenie` | `surowe/crawl/html/_przepisy_kodeks-cywilny_art-118.html` |
| hub `/porady` → huby tematów / miasta | brak | `app/porady/page.tsx` — 0 odsyłaczy do tematów |
| **cokolwiek → hub tematu** | niemożliwe — hub nie istnieje (404) | brak `src/app/[topic]/page.tsx` (pakiet; `00-SPIS.md` „Sprawy do decyzji BEZ gotowej łaty”) |

---

## 5. Ustalenia

### Tabela zbiorcza

| ID | Problem | Krytyczność |
|---|---|---|
| K-01 | Zerowa widoczność na frazy kluczowe; ruch organiczny szczątkowy i skupiony na stronie głównej | krytyczna |
| K-02 | Frazy informacyjne „głowy” zdominowane przez kancelarie z blogami, instytucje i serwisy tematyczne o silniejszym E-E-A-T | wysoka |
| K-03 | 105 stron miasto×temat konkuruje z lokalnymi kancelariami i agregatorami o frazy z intencją „adwokat w mieście” — niedopasowanie intencji | wysoka |
| K-04 | Brak hubów tematów (404) rozbija architekturę klastrów — nie ma strony, która mogłaby rankować na frazę ogólną tematu | wysoka |
| K-05 | Strefa `/przepisy` bez wartości dodanej wobec baz z komentarzem (pwrz.pl, lexlege.pl, arslege.pl) | wysoka |
| K-06 | Klastry nie są spięte: poradnik ↛ przepis, przepis ↛ poradnik, poradnik ↛ poradnik; 5 poradników bez klastra | wysoka |
| K-07 | Luki słów kluczowych: frazy zadeklarowane w `topics.ts` bez dedykowanej strony; konkurenci mają osobne strony na każdą intencję | wysoka |
| K-08 | Jedyny działający wektor organiczny — spory konsumenckie „codzienne” (parking) — nie jest rozwijany | średnia |
| K-09 | Konkurencja AI-legaltech w SERP-ach produktowych i kolizja nazwy marki | średnia |
| K-10 | Luka E-E-A-T wobec konkurentów rankujących na frazy YMYL | wysoka |
| K-11 | Okno aktualności: zmiana progu Funduszu Alimentacyjnego 01.10.2026, a poradnik podaje stan niepełny | wysoka |
| K-12 | Brak danych o zapytaniach i popycie — strategii nie da się mierzyć ani priorytetyzować liczbowo | średnia |

### K-01. Zerowa widoczność na frazy kluczowe — krytyczna

- **Problem:** witryna nie pojawia się w wynikach na żadną z 20 sprawdzonych fraz — ani ogólnych, ani lokalnych, ani markowych.
- **Dowód [Z]:** §4.1 — 0 z 134 pozycji. Ruch z wyszukiwarek 82 wejścia / 9 dni, 57 IP (`ruch-organiczny-podsumowanie.txt`); 22 z 82 na `/`; 0 na `/przepisy/*`. Googlebot pobrał w 8 dni 1 z 15 poradników i 11 ze 105 stron miasto×temat.
- **Przyczyna [O]:** połączenie trzech czynników: młoda domena (rejestracja 10.04.2026, `L-02`) bez linków (`L-01`); niski popyt na indeksowanie (≈36 żądań Googlebota na dobę, `T-01`); treść bez wyróżnika wobec konkurencji z §4.1 (K-02, K-05).
- **Wpływ SEO:** udział w rynku organicznym na frazy tematyczne praktycznie zerowy (§7). Każda nowa strona trafia do kolejki indeksacji o niskim priorytecie.
- **Rozwiązanie:** najpierw koncentracja (mniej, lepszych, lepiej spiętych stron — K-04, K-05, K-06), potem rozbudowa (K-07). Pomiar według K-12.

### K-02. Frazy „głowy” zdominowane przez podmioty z silniejszym E-E-A-T — wysoka

- **Problem:** na frazy „pozew o rozwód”, „alimenty jak uzyskać”, „sprzeciw od nakazu zapłaty”, „odwołanie od wypowiedzenia” widoczne są wyłącznie: kancelarie z imiennymi adwokatami i rozbudowanym blogiem, instytucje publiczne, generatory wzorów oraz serwisy jednotematyczne.
- **Dowód [Z]:** §4.1 wiersze 1, 2, 3, 5, 11, 18. Na „alimenty jak uzyskać” 6 z 6 wyników to kancelarie; na „odwołanie od wypowiedzenia … wzór” serwis `wypowiedzenie-umowy-o-prace.pl` ma 3 z 8 wyników.
- **Przyczyna [O]:** tematy YMYL — Google premiuje autorów z uprawnieniami i źródła instytucjonalne. Poradniki e-kancelaria.app są długie (1 600–1 800 słów w klastrze rodzinnym, `strony.tsv`), ale podpisane „Zespół e-kancelaria.app” (`app/porady/rozwod-krok-po-kroku/page.tsx`, pole `author`).
- **Wpływ SEO:** konkurowanie na frazę ogólną w krótkim terminie ma niską szansę. Realna droga to frazy długiego ogona z intencją „zrób to sam” (wzór, termin, krok, koszt), na których przewagą produktu jest wygenerowane pismo.
- **Rozwiązanie:** strategia „długi ogon → hub”: strony na konkretne pytanie i czynność (K-07), spięte hubem tematu (K-04), z recenzją merytoryczną osoby z uprawnieniami (K-10). Nie rywalizować o frazę jednowyrazową („rozwód”, „alimenty”) przed zbudowaniem klastra.

### K-03. Strony miasto×temat — niedopasowanie intencji lokalnej — wysoka

- **Problem:** 105 stron szablonowych celuje w frazy lokalne („Pozew o rozwód w Katowicach 2026”), a na frazy lokalne Google pokazuje lokalne kancelarie z adwokatem z imienia i nazwiska oraz agregatory z opiniami.
- **Dowód [Z]:** §4.1 wiersze 7, 12, 15, 17 — 27 pozycji, z czego 0 to serwisy online bez fizycznej kancelarii; `oferteo.pl` jako agregator na Katowice i Radom (w wynikach wyszukiwania podano średnie oceny 4,93/2 926 opinii i 4,92/2 206 opinii — dane z tamtej strony, nie weryfikowane). Pięć z siedmiu adresów „zeskanowane – niezindeksowane” w GSC to strony tego typu (`/rozwod/katowice`, `/prawo-pracy/warszawa`, `/spadki/poznan`, `/windykacja/gdynia`, `/rozwod/wroclaw`). Treść 874–1 268 słów przy wspólnym szablonie (`analiza-struktury.txt`).
- **Przyczyna [O]:** e-kancelaria.app nie ma adresu w tych miastach, więc nie ma profilu firmy w Google (mapy), opinii ani lokalnych linków — to trzy główne sygnały rankingu lokalnego. Zapytanie z nazwą miasta traktuje się jak zapytanie o usługodawcę na miejscu. Szablon z podmienionymi danymi sądu jest dla Google stroną o niskiej wartości odrębnej (stąd „zeskanowana, niezindeksowana”).
- **Wpływ SEO:** 43% adresów mapy (105/243) konsumuje skromny budżet indeksowania, a ich szansa na frazę „adwokat rozwód [miasto]” jest bliska zeru. Szansa istnieje na frazach proceduralnych z miastem („który sąd rozwód Katowice”, „sąd okręgowy Katowice wydział rodzinny adres”), gdzie liczy się informacja o sądzie, a nie obecność kancelarii.
- **Rozwiązanie:** (1) przestawić tytuł i treść na intencję proceduralno-informacyjną (sąd właściwy, adres, wydział, opłata, termin, wzór online), a nie usługodawcy; (2) bramka decyzyjna po 90 dniach od wdrożenia hubów: strony miasto×temat bez wyświetleń w GSC → scalenie do strony miasta albo `noindex`; (3) rozbudowa do nowych miast dopiero po przejściu bramki (K-12). Nie tworzyć profili firmy w miastach bez realnego adresu — to naruszenie wytycznych Google.

### K-04. Brak hubów tematów rozbija architekturę klastrów — wysoka

- **Problem:** siedem tematów ma po 15 stron miejskich, 1–4 poradniki i 3 przepisy, ale nie ma strony nadrzędnej. `/rozwod`, `/alimenty`, `/nakaz-zaplaty`, `/windykacja`, `/prawo-pracy`, `/spadki`, `/pisma-procesowe` zwracają 404.
- **Dowód [Z]:** pakiet §Kluczowe pomiary; brak `src/app/[topic]/page.tsx`; Googlebot próbował `/rozwod` 3×, `/spadki` 4×, `/nakaz-zaplaty` 3× (`googlebot-zweryfikowany-podsumowanie.txt`) — dostał 404. Sprawa zgłoszona 04.09 w `00-SPIS.md` jako „do decyzji”, **niewdrożona** — dlatego ją powtarzam (technicznie `T-03`, tu skutek strategiczny).
- **Przyczyna:** brak jednego pliku trasy; dane tematów (`topics.ts`, z listami fraz) już istnieją.
- **Wpływ SEO:** nie ma strony, która mogłaby zbierać sygnały tematu i rankować na frazę ogólną („pozew o rozwód”, „sprzeciw od nakazu zapłaty”); link equity z 105 stron miejskich rozlewa się poziomo zamiast spływać do jednego celu; Google nie widzi hierarchii tematu.
- **Rozwiązanie:** hub na każdy temat w istniejącym adresie, według wzorca z §8. Poszczególne huby mają być pełnymi przewodnikami (docelowo 1 500–2 500 słów, własne FAQ, własny title z frazą główną), a nie listą linków.

### K-05. Strefa `/przepisy` bez wartości dodanej — wysoka

- **Problem:** 66 stron artykułów z samym tekstem przepisu konkuruje z bazami, które mają komentarz (pwrz.pl), pełen tekst i historię wersji (lexlege.pl, arslege.pl), oraz z artykułami kancelarii i samorządu radców objaśniającymi przepis.
- **Dowód [Z]:** §4.1 wiersze 4 i 20 — na „art 118 kc” widoczne pwrz.pl (komentarz), arslege.pl, lexlege.pl, kwartalnikradcaprawny.kirp.pl, trzy kancelarie; na „art 52 kp” — pwrz.pl, aplikuj.pl, monitorurzedowy.pl, kancelarie. Strona `art-118`: 119 słów w `<main>`, linki tylko do `/`, `/przepisy`, `/przepisy/kodeks-cywilny`, `/zgloszenie`. GSC: cały segment 73 adresów „wykryta – niezindeksowana”; Googlebot 0 pobrań artykułów; ruch organiczny 0.
- **Przyczyna [O]:** tekst ustawy jest identyczny w setkach serwisów; brak wyróżnika. 45 z 66 artykułów ma tylko jeden link wchodzący.
- **Wpływ SEO:** niska ocena jakości strefy może obniżać postrzeganie całej domeny; 73 adresy oczekujące na indeksację konkurują o budżet z poradnikami.
- **Rozwiązanie:** koncentracja zamiast rozszerzenia. (1) 21 artykułów już spiętych z tematami (`PRZEPISY_TEMATU`) wzbogacić o objaśnienie praktyczne (300–600 słów: co znaczy dla czytelnika, typowe sytuacje, terminy, powiązane orzeczenie z bazy Danaco LEX, link do poradnika i huba). (2) Pozostałe 45 — zostawić w mapie tylko te, które zostaną wzbogacone; resztę tymczasowo wycofać z mapy lub oznaczyć `noindex` do czasu wzbogacenia (decyzja w zgodzie z bramką indeksacji opisaną w `src/data/przepisy.ts:1–3`). (3) Nie dodawać nowych artykułów przed przejściem bramki.

### K-06. Klastry nie są spięte — wysoka

- **Problem:** poradniki, przepisy, precedensy i strony miejskie tworzą osobne wyspy.
- **Dowód [Z]:** tabela w §4.3: poradnik → przepis 0/15; artykuł → poradnik 0; poradnik → poradnik 3/15; precedensy po 1 linku wchodzącym; hub `/porady` bez linków do tematów. Poradniki bez klastra (bez pola `kategoria` w `data/porady.ts:27–37`): `reklamacja-konsumenta` (4 linki wchodzące), `odszkodowanie-za-wypadek` (4), `mandat-za-przekroczenie-predkosci` (2), `kontrola-drogowa-prawa-kierowcy` (2), `upadlosc-konsumencka` (1).
- **Przyczyna:** linkowanie budowane jednokierunkowo ze stron miejskich (wdrożenie 03.09); brak odwrotnych map danych.
- **Wpływ SEO:** Google nie widzi pokrycia tematu jako całości (topical authority); strony głębokie dostają mało wagi; czytelnik poradnika nie trafia do brzmienia przepisu, a czytelnik przepisu do rozwiązania swojej sprawy.
- **Rozwiązanie:** dwukierunkowe linkowanie z istniejących danych: `PRZEPISY_TEMATU` + `PORADY.kategoria` pozwalają bez nowej treści dodać (a) na poradniku blok „Przepisy w tej sprawie”, (b) na artykule blok „Jak to wygląda w praktyce” (poradniki i hub tematu, przez odwrócenie mapy), (c) na poradniku „Powiązane poradniki” z tego samego klastra, (d) na hubie `/porady` sekcje według klastrów. Pięć poradników bez klastra przypiąć do nowych klastrów (§8: „Spory konsumenckie”, „Ruch drogowy”, „Zadłużenie”).

### K-07. Luki słów kluczowych — wysoka

- **Problem:** `topics.ts` deklaruje frazy, pod które nie ma żadnej dedykowanej strony, a konkurenci mają osobny adres na każdą intencję.
- **Dowód [Z]:** listy `keywords` w `src/data/topics.ts:104–395` zawierają m.in. „ile kosztuje rozwód”, „rozwód bez orzekania o winie”, „pozew alimentacyjny wzór”, „zmiana alimentów”, „nakaz zapłaty EPU”, „przedawnienie długu”, „mobbing”, „zaległe wynagrodzenie”, „zachowek”, „odrzucenie spadku”, „dział spadku”, „apelacja wzór” — żaden z 15 poradników nie jest im poświęcony (`data/porady.ts:22–38`). W §4.1 serwis `wypowiedzenie-umowy-o-prace.pl` ma osobne adresy dla „odwołanie wzór”, „instrukcja” i „sąd pracy (właściwość)”; `zachowek.biz.pl` ma osobne strony dla „ile wynosi zachowek” i „przedawnienie długów spadkowych”.
- **Przyczyna [O]:** treść planowana według usług (7 tematów × miasta), a nie według pytań użytkowników.
- **Wpływ SEO:** nie ma stron, które mogłyby złapać długi ogon — jedyny realny w krótkim terminie wektor dla młodej domeny (K-02).
- **Rozwiązanie:** plan treści z §9 (≈30 nowych poradników w 3 miesiące, priorytet według przewagi produktu: tam, gdzie wynikiem jest pismo — wzór, sprzeciw, odwołanie, pozew).

### K-08. Spory konsumenckie „codzienne” — niewykorzystany działający wektor — średnia (szansa)

- **Problem:** jedyny poradnik z wyraźnym ruchem organicznym to `/porady/wezwanie-do-zaplaty-parking-market` (11 z 82 wejść, ≈13%), a klaster, do którego należy, nie jest rozwijany.
- **Dowód [Z]:** `ruch-organiczny-podsumowanie.txt`; SERP na tę frazę (§4.1 wiersz 13) to media (portalspozywczy.pl, auto-swiat.pl), forum (forum-konsumenta.pl), jedna kancelaria — konkurencja o niższym E-E-A-T niż w tematach rodzinnych. Poradnik ma 1 006 słów i 16 linków wchodzących, poradniki drogowe po 2 (`strony.tsv`).
- **Przyczyna [O]:** tematy konsumenckie i drogowe nie mają huba ani stron miejskich; nie są ujęte w `topics.ts`.
- **Wpływ SEO:** w niszach, gdzie konkurują media, a nie kancelarie, bariera YMYL jest niższa, a wynikiem sprawy jest pismo (odwołanie, reklamacja, odpowiedź na wezwanie) — to zgodne z produktem.
- **Rozwiązanie:** klaster „Spory konsumenckie i codzienne” (§8) z pierwszymi 6–8 poradnikami (§9) i hubem; przenieść do niego parking, reklamację, mandat, kontrolę drogową.

### K-09. Konkurencja AI-legaltech i kolizja nazwy — średnia

- **Problem:** na frazy produktowe („prawnik AI”, „pomoc prawna AI pismo”) widoczne są Prawnicy.ai (strona i App Store), LEX AI (lexai.pl), AI Prawnik (aiprawnik.pro), Prawnik Online (prawnikonline.ai), LexAlpha, LexTool, LEX Expert AI (Wolters Kluwer). Na zapytanie o markę „e-kancelaria.app” — sześć innych produktów „e-Kancelaria”.
- **Dowód [Z]:** §4.1 wiersze 8, 9, 10.
- **Przyczyna [O]:** kategoria AI-prawnik jest zatłoczona od 2024–2025; nazwa „e-kancelaria” jest opisowa i używana przez systemy kancelaryjne/obiegu dokumentów (`L-03`).
- **Wpływ SEO:** frazy produktowe są konkurencyjne i wymagają stron porównawczych i opinii; zapytania markowe gubią się w homonimach.
- **Rozwiązanie:** (1) stały dopisek wyróżniający w tytule strony głównej i danych strukturalnych (np. „e-kancelaria.app — pisma sądowe z AI”) oraz `sameAs` (`L-04`); (2) strona „Jak działa e-kancelaria.app na tle innych narzędzi AI” — rzeczowe porównanie funkcji bez twierdzeń niepopartych (ryzyko prawne reklamy porównawczej: tylko fakty sprawdzalne); (3) wpisy w katalogach legaltech (`L-12`). Nie celować w „prawnik AI” jako frazę główną przed zbudowaniem marki.

### K-10. Luka E-E-A-T wobec rankujących konkurentów — wysoka

- **Problem:** w §4.1 na frazy YMYL rankują strony podpisane przez adwokatów z imienia (Słupińska, Klisz, Kuźmowicz, Chróścielewska, Stolarek, Arasim) albo instytucje. e-kancelaria.app: autor „Zespół e-kancelaria.app”, 5 opinii „klientów” z inicjałami bez pokrycia (`src/data/social-proof.ts`).
- **Dowód [Z]:** §4.1; pakiet §Treści handlowe; `05-agent4` `L-08`.
- **Przyczyna / rozwiązanie:** szczegóły w `L-08` (nie powtarzam). Z perspektywy konkurencji: **bez recenzenta z uprawnieniami żaden z planów w §9 nie przebije kancelarii na frazach rodzinnych i spadkowych**; klastry konsumenckie i proceduralne (K-08) są mniej wrażliwe i powinny iść pierwsze.

### K-11. Okno aktualności — zmiana progu Funduszu Alimentacyjnego 01.10.2026 — wysoka

- **Problem:** od 01.10.2026 próg dochodowy Funduszu Alimentacyjnego zmienia się z 1 209 zł na 1 665 zł; `/porady/alimenty-jak-uzyskac` podaje wyłącznie jeden próg jako obowiązujący.
- **Dowód [Z]:** `konfiguracja-dok/PROWADZENIE-ekancelaria.md:65`, `00-SPIS.md` (łata `20260904-prog-alimentacyjny.patch`, **niewdrożona**). Strona w GSC „zeskanowana – niezindeksowana” (ostatni skan 28.06).
- **Przyczyna:** łata czeka na decyzję.
- **Wpływ SEO [O]:** zmiany przepisów z datą wywołują krótkotrwały wzrost zapytań „fundusz alimentacyjny od 1 października 2026” — kto ma poprawną, datowaną treść, łapie ruch zanim konkurencja zaktualizuje. Błędna liczba na stronie YMYL to ryzyko jakościowe i prawne.
- **Rozwiązanie:** wdrożyć łatę przed 30.09 z sekcją „Co zmienia się od 1 października 2026” i widoczną datą aktualizacji; ponowne zgłoszenie adresu w GSC. Ogólnie: kalendarz zmian prawa (§10, D-5).

### K-12. Brak danych o zapytaniach i popycie — średnia

- **Problem:** strategii nie da się mierzyć: brak zapytań GSC, brak wolumenów, brak śledzenia pozycji.
- **Dowód [Z]:** pakiet („brak dostępu API do GSC — tylko zrzuty”); §3 O-1 do O-4.
- **Przyczyna:** brak eksportów i narzędzi.
- **Wpływ SEO:** priorytety w §9 są względne; nie da się odróżnić zapytań markowych od tematycznych w 22 wejściach na `/`.
- **Rozwiązanie:** §10, QW-5 — pomiar bez kosztów: eksport GSC, Planer słów kluczowych (istniejące konto Ads), raport wyszukiwanych haseł z kampanii (379 kliknięć `gclid` 03–10.09 — w raporcie Ads są prawdziwe zapytania), stała lista 40 fraz sprawdzana raz w miesiącu.

---

## 6. Popyt i luki słów kluczowych — ocena względna

Bez wolumenów (O-2). Popyt oceniam względnie z trzech wskaźników pośrednich [O]: (a) istnienie serwisów jednotematycznych z domeną zawierającą frazę, (b) obecność fraz w listach `topics.ts` (decyzja właściciela o wartości handlowej), (c) typ wyników (instytucje = zapytanie masowe). Kolumnę „wolumen” należy wypełnić z Planera słów kluczowych przed ustaleniem kolejności ostatecznej.

| Klaster | Fraza lub grupa | Strona dziś | Konkurencja w SERP (§4.1) | Popyt względny [S] | Szansa [O] | Wolumen (do uzupełnienia) |
|---|---|---|---|---|---|---|
| Nakaz zapłaty | sprzeciw od nakazu zapłaty / wzór / termin 14 dni | poradnik (1 012 słów) | urzędy, sąd BIP, windykacja, kancelarie | wysoki (domeny `antywindyk.pl`, `inewi.pl` z wzorami) | średnia — przewaga: gotowe pismo | — |
| Nakaz zapłaty | sprzeciw EPU / e-Sąd | poradnik (3 339) | — nie badano | średni | średnia | — |
| Zadłużenie | przedawnienie długu ile lat / zarzut przedawnienia wzór | brak (tylko art. 118 KC) | media finansowe, windykacja, kancelarie | wysoki (zachowek.biz.pl, antywindyk.pl piszą o nim) | średnia | — |
| Rozwód | pozew o rozwód / jak napisać / wzór | poradnik ogólny | sąd BIP, kancelarie, kreator-sadowy.pl, erozwod.pl | wysoki (domena `erozwod.pl`) | niska–średnia (YMYL) | — |
| Rozwód | ile kosztuje rozwód / rozwód bez orzekania o winie | brak | — nie badano | wysoki (w `topics.ts`) | średnia | — |
| Alimenty | pozew o alimenty wzór / podwyższenie / obniżenie | brak | kancelarie | wysoki (domena `adwokat-i-alimenty.pl`) | niska–średnia | — |
| Alimenty | fundusz alimentacyjny 2026 próg | sekcja w poradniku | — nie badano | skokowy wokół 01.10 | wysoka w oknie (K-11) | — |
| Prawo pracy | odwołanie od wypowiedzenia wzór / 21 dni / który sąd | poradnik ogólny | `wypowiedzenie-umowy-o-prace.pl` ×3, kancelarie, gowork | wysoki (serwis jednotematyczny) | średnia — przewaga: gotowe pismo | — |
| Prawo pracy | zwolnienie dyscyplinarne art. 52 KP / mobbing / świadectwo pracy | brak (tylko przepis) | portale pracy, komentarz, kancelarie | średni–wysoki | średnia | — |
| Spadki | zachowek ile wynosi / kalkulator | brak | kancelarie z domeną tematyczną, wideo | wysoki (`zachowek.biz.pl`, `adwokatzachowek.pl`) | średnia (kalkulator = przewaga) | — |
| Spadki | odrzucenie spadku / stwierdzenie nabycia / dział spadku | brak | — nie badano | wysoki (w `topics.ts`) | średnia | — |
| Konsumenckie | parking pod marketem / wezwanie | poradnik (ruch 11 wejść) | media, forum | średni | **wysoka** (K-08) | — |
| Konsumenckie | reklamacja, odstąpienie od umowy, zwrot | poradnik reklamacji (4 linki) | — nie badano | wysoki | średnia–wysoka | — |
| Drogowe | mandat, odmowa przyjęcia mandatu, fotoradar | 2 poradniki | — nie badano | wysoki | średnia | — |
| Upadłość | upadłość konsumencka krok po kroku | poradnik (3 209, 1 link) | kancelarie restrukturyzacyjne, domeny z frazą | wysoki | niska–średnia | — |
| Lokalne | adwokat rozwód [miasto] | 105 stron miasto×temat | lokalne kancelarie + oferteo.pl | wysoki | **bardzo niska** (K-03) | — |
| Lokalne-proceduralne | sąd okręgowy [miasto] wydział rodzinny / adres / który sąd | częściowo na stronach miasto×temat | — nie badano | średni | średnia | — |
| Przepisy | art. [n] [kodeks] | 66 stron | pwrz.pl, lexlege.pl, arslege.pl, kancelarie | wysoki łącznie, rozproszony | niska bez komentarza (K-05) | — |
| Produktowe | prawnik AI / pismo AI / porada prawna online | strona główna | AI-legaltech, platformy z prawnikami, gov.pl | średni | niska (K-09) | — |

## 7. Udział w rynku organicznym — ocena jakościowa

Nie da się policzyć udziału procentowego bez wolumenów i pozycji (O-1, O-2). Ocena według segmentów widocznych w §4.1 [O]:

| Segment | Udział w obserwowanych wynikach (liczba pozycji z 134; przydział do segmentu — klasyfikacja własna, stąd „≈”) | Siła [O] | e-kancelaria.app |
|---|---|---|---|
| Kancelarie z blogiem (ogólnopolskie i lokalne) | ≈ 70 | wysoka na frazach YMYL i lokalnych | 0 |
| Instytucje publiczne (sądy BIP, urzędy, gov.pl, KIRP) | 8 | bardzo wysoka, nie do przeskoczenia | 0 |
| Serwisy jednotematyczne z domeną z frazy | ≈ 10 | wysoka w swojej niszy | 0 |
| Bazy przepisów i komentarze | 6 | wysoka na „art. n” | 0 |
| Media, portale pracy/finansowe, fora | ≈ 14 | średnia; dominują w niszach konsumenckich | 0 |
| Wzory i generatory | 4 | średnia | 0 |
| Agregatory kancelarii | 4 | wysoka na lokalnych | 0 |
| AI-legaltech i wydawcy (strony, App Store) | ≈ 14 | średnia; frazy produktowe | 0 |
| Inne produkty „e-Kancelaria” (zapytanie markowe) | 6 | przejmują zapytanie o markę | 0 |

Rząd wielkości własnego ruchu [S]: 82 wejścia w 9 dni → ekstrapolacja liniowa ≈ 270 wejść organicznych miesięcznie (z czego ≈ 27% na stronę główną). Na tle segmentu, w którym pojedyncze kancelarie mają kilkadziesiąt–kilkaset rozbudowanych artykułów (obserwacja jakościowa z §4.1: `adwokat-wroclaw.biz.pl` na 4 różne frazy), **udział e-kancelaria.app należy uznać za pomijalny** — przy czym liczby ruchu konkurentów nie są znane.

## 8. Architektura hub-and-spoke — propozycja

Zasada: **hub tematu** (pełny przewodnik po sprawie, fraza ogólna) ← **szprychy** (poradniki na pytanie/czynność, fraza długiego ogona) ↔ **przepisy** (brzmienie + objaśnienie) ↔ **precedensy** (orzecznictwo) → **strony miasto×temat** (sąd właściwy). Każda szprycha linkuje do huba i do 2–4 sąsiednich szprych; hub linkuje do wszystkich szprych i 15 miast; przepis linkuje do huba i poradników, które go stosują.

```mermaid
flowchart TD
    G["Strona główna"] --> P["/porady — spis według klastrów"]
    G --> H1["/rozwod — hub"]
    P --> H1
    H1 --> S1["Poradnik: rozwód krok po kroku"]
    H1 --> S2["Poradnik: pozew o rozwód — wzór"]
    H1 --> S3["Poradnik: ile kosztuje rozwód"]
    H1 --> C1["/rozwod/katowice … (15 miast)"]
    H1 --> A1["/przepisy/…/art-56 KRO"]
    S1 <--> S2
    S2 <--> S3
    S1 --> A1
    A1 --> S1
    A1 --> H1
    C1 --> H1
    C1 --> A1
    H1 --> PR["Precedens: rozwód bez orzekania o winie"]
    PR --> H1
```

### 8.1. Mapa klastrów — istniejące zasoby i luki

| Klaster (hub) | Istniejące szprychy | Przepisy (`PRZEPISY_TEMATU` + inne z listy) | Precedensy | Brakujące szprychy (§9) |
|---|---|---|---|---|
| **Rozwód** `/rozwod` (dziś 404) | `rozwod-krok-po-kroku` | KRO 56, 58, 23, 27 | `rozwod-bez-orzekania-o-winie-linia-orzecznicza` | pozew o rozwód — jak napisać i wzór; ile kosztuje rozwód; rozwód bez orzekania o winie; podział majątku; władza rodzicielska i kontakty; separacja |
| **Alimenty** `/alimenty` (404) | `alimenty-jak-uzyskac` | KRO 133, 135, 138 | — | pozew o alimenty — wzór; podwyższenie/obniżenie alimentów; fundusz alimentacyjny 2026; alimenty na byłego małżonka; egzekucja alimentów |
| **Nakaz zapłaty** `/nakaz-zaplaty` (404) | `sprzeciw-od-nakazu-zaplaty`, `e-sad-elektroniczny-nakaz-zaplaty` | KPC 480, 505, 499, 491, 339 | — | sprzeciw — wzór i najczęstsze błędy; zarzuty od nakazu w postępowaniu nakazowym; sprzeciw po terminie / przywrócenie terminu; nakaz zapłaty od firmy windykacyjnej |
| **Zadłużenie i windykacja** `/windykacja` (404) | `windykacja-jak-sie-bronic`, `egzekucja-komornicza-w-pigulce`, `upadlosc-konsumencka` | KC 118, 123, 509; KPC 758, 777, 840 | `iii-czp-45-19-sn-bte-cesja-przedawnienie` | przedawnienie długu — ile lat; zarzut przedawnienia — wzór; kwota wolna od zajęcia; skarga na czynności komornika; sprzedaż długu (cesja) |
| **Prawo pracy** `/prawo-pracy` (404) | `wypowiedzenie-umowy-o-prace` | KP 30, 36, 52, 45, 55, 94, 151, 183a, 264 | — | odwołanie od wypowiedzenia — wzór i 21 dni; zwolnienie dyscyplinarne; mobbing; świadectwo pracy; zaległe wynagrodzenie |
| **Spadki** `/spadki` (404) | `sprawa-spadkowa-polsko-niemiecka-2026` | KC 922, 991, 888 | — | zachowek — ile wynosi (z kalkulatorem); odrzucenie spadku; stwierdzenie nabycia spadku (sąd a notariusz); dział spadku; długi spadkowe |
| **Pisma procesowe** `/pisma-procesowe` (404) | `analiza-umowy-online` | KPC 126, 187, 232 | `klauzule-abuzywne-umowy-kredytowe-linia-tsue-sn` | apelacja — wzór i terminy; pozew — elementy; wniosek o zwolnienie od kosztów sądowych; zażalenie |
| **Spory konsumenckie** (nowy hub, np. `/sprawy-konsumenckie`) | `wezwanie-do-zaplaty-parking-market`, `reklamacja-konsumenta` | KC 5, 385 (klauzule), 535, 471 | `klauzule-abuzywne…` | odstąpienie od umowy online; zwrot towaru; odmowa reklamacji; nieuczciwe klauzule |
| **Ruch drogowy** (nowy hub) | `mandat-za-przekroczenie-predkosci`, `kontrola-drogowa-prawa-kierowcy` | — (brak ustaw drogowych na liście) | — | odmowa przyjęcia mandatu; fotoradar — wskazanie kierowcy; zatrzymanie prawa jazdy |
| **Odszkodowania** (podklaster zadłużenia/konsumenckich albo osobny) | `odszkodowanie-za-wypadek` | KC 415, 405, 471 | — | odszkodowanie z OC sprawcy; zadośćuczynienie |

Uwagi wykonawcze [O]:
- Adresy hubów istniejących tematów są już „zarezerwowane” (Googlebot je odpytuje) — to najtańsze miejsce na stronę filarową.
- Nowe huby (konsumenckie, drogowe) — dopiero gdy mają ≥ 4 szprychy; wcześniej sekcja w `/porady`.
- Nie tworzyć stron miasto×temat dla nowych klastrów (K-03).

## 9. Plan treści — kolejność

Priorytet [O] = przewaga produktu (wynik = pismo) × niższa bariera YMYL × istniejące zasoby do spięcia. Liczby „nowych stron” to zakres pracy, nie prognoza ruchu.

| Fala | Okres | Treść | Liczba stron | Uzasadnienie |
|---|---|---|---|---|
| 1 | 0–30 dni | 7 hubów tematów; aktualizacja alimentów (K-11) | 7 + 1 | K-04, K-11; dane istnieją |
| 2 | 1–2 mies. | Szprychy „pismo”: sprzeciw — wzór; odwołanie od wypowiedzenia — wzór; zarzut przedawnienia — wzór; pozew o alimenty — wzór; pozew o rozwód — wzór; odpowiedź na wezwanie za parking; odstąpienie od umowy | 7 | intencja „zrób to sam” = produkt; SERP: wzory i sądy BIP (K-02) |
| 3 | 2–3 mies. | Szprychy „pytanie”: przedawnienie długu ile lat; ile kosztuje rozwód; zachowek ile wynosi (+ kalkulator); odrzucenie spadku; zwolnienie dyscyplinarne; kwota wolna od zajęcia; podwyższenie alimentów; mandat — odmowa | 8–10 | luki K-07 |
| 4 | 2–3 mies. | Wzbogacenie 21 artykułów przepisów spiętych z tematami | 21 | K-05 |
| 5 | 3–12 mies. | Uzupełnienie klastrów do 8–15 szprych każdy; nowe huby konsumenckie i drogowe; objaśnienia orzecznictwa z Danaco LEX | 40–60 | topical authority; wyróżnik wobec baz przepisów |

Wymagania dla każdej nowej szprychy: odpowiedź w pierwszym akapicie; termin/koszt/sąd jako fakty z przepisem (link do `/przepisy/...`, jeśli jest na liście, a jeśli nie — do ISAP); FAQ z `FAQPage` tylko dla pytań naprawdę na stronie; data aktualizacji; recenzent z uprawnieniami (K-10 / `L-08`); CTA do właściwego pisma.

## 10. Rekomendacje

Pominięte jako już wdrożone (`prace-20260903.md`, `stan-wykonania-20260902.md`): blok „Przepisy w tej sprawie” na 105 stronach miejskich, skrócenie tytułów, `og:image`, odsyłacze do `/przepisy` w stopce i nawigacji, zastrzeżenie YMYL na poradnikach, jedno źródło listy poradników (`data/porady.ts`). Pomiar nie pokazuje, by nie działały — po prostu nie wystarczają (0 pobrań artykułów, K-05).

### 10.1. Quick wins (0–30 dni)

| ID | Działanie | Uzasadnienie (ustalenie) | Spodziewany efekt [O] | Miernik |
|---|---|---|---|---|
| QW-1 | Huby 7 tematów w istniejących adresach `/rozwod` … `/pisma-procesowe` (plik `src/app/[topic]/page.tsx`, treść przewodnika + linki do szprych, 15 miast, przepisów), dopisanie do mapy | K-04 | Googlebot przestaje trafiać na 404 (10 prób w 8 dni); powstaje strona zdolna rankować na frazę tematu; waga z 105 stron miejskich spływa do huba | status 200 na 7 adresach; pobrania Googlebota; wyświetlenia GSC na frazy tematu po 4–8 tyg. |
| QW-2 | Linkowanie dwukierunkowe z istniejących danych: poradnik → przepisy (`PRZEPISY_TEMATU` po `kategoria`), artykuł → poradniki + hub (mapa odwrócona), poradnik → poradniki tego samego klastra | K-06, K-05 | 21 artykułów dostaje linki z treści poradników; poradniki zyskują kontekst; krótsza ścieżka do artykułów (dziś głębokość 3) | linki wchodzące z `<main>` w ponownym obchodzie; pobrania `/przepisy/*/art-*` przez Googlebota (dziś 0) |
| QW-3 | `/porady` jako spis według klastrów z linkami do hubów; przypięcie 5 poradników bez klastra | K-06, K-08 | `upadlosc-konsumencka` (1 link), drogowe (2) dostają wsparcie; czytelna hierarchia | linki wchodzące; indeksacja 5 poradników |
| QW-4 | Aktualizacja alimentów przed 30.09 (gotowa łata), sekcja „od 1 października 2026”, data aktualizacji, ponowne zgłoszenie w GSC | K-11 | usunięcie błędu YMYL; szansa na ruch z zapytań datowanych w oknie zmiany | stan adresu w GSC; wejścia organiczne na stronę |
| QW-5 | Pomiar bez kosztów: cotygodniowy eksport GSC „Skuteczność”; Planer słów kluczowych (konto Ads) dla ~120 fraz z §6 i `topics.ts`; raport „Wyszukiwane hasła” z kampanii 04–05.09; lista 40 fraz sprawdzana ręcznie w Google.pl raz w miesiącu | K-12 | zastąpienie ocen względnych liczbami; rozróżnienie zapytań markowych i tematycznych | uzupełniona kolumna „wolumen” w §6; pierwszy raport pozycji |
| QW-6 | Rozbudowa poradnika „parking pod marketem” (FAQ, wzór odpowiedzi na wezwanie, link do reklamacji i odstąpienia) i dwa nowe poradniki konsumenckie | K-08 | wzmacnia jedyną stronę z ruchem; test klastra o niższej barierze | wejścia organiczne (dziś 11/9 dni); wyświetlenia GSC |

### 10.2. Działania średnioterminowe (1–3 miesiące)

| ID | Działanie | Uzasadnienie | Spodziewany efekt [O] | Miernik |
|---|---|---|---|---|
| M-1 | Fale 2–3 z §9: ~15–17 szprych („pismo” i „pytanie”) spiętych z hubami | K-07, K-02 | pokrycie długiego ogona, gdzie konkurencja jest słabsza niż na frazach głównych | liczba zindeksowanych szprych; wyświetlenia na frazy z §6 |
| M-2 | Wzbogacenie 21 artykułów przepisów (objaśnienie, przykład, orzeczenie, linki); pozostałe 45 poza mapą/`noindex` do czasu wzbogacenia | K-05 | wyróżnik wobec lexlege/arslege; mniej adresów niskiej wartości w kolejce | przejście artykułów z „wykryta” do „zindeksowana”; wejścia organiczne na `/przepisy/*` |
| M-3 | Przestawienie stron miasto×temat na intencję proceduralną (sąd, adres, wydział, opłata, termin, pismo online); bramka po 90 dniach od QW-1 | K-03 | wyjście z „zeskanowane – niezindeksowane” dla części stron; decyzja o scaleniu na podstawie danych | liczba stron miasto×temat z wyświetleniami w GSC (próg decyzji: brak wyświetleń po 90 dniach → scalenie/`noindex`) |
| M-4 | Narzędzia linkowalne: kalkulator zachowku, kalkulator terminów (14 dni sprzeciw, 21 dni odwołanie, przedawnienie art. 118 KC — koniec roku kalendarzowego) | K-07; `L-09` | zasób, do którego linkują fora i blogi; przewaga nad tekstowymi poradnikami | linki zewnętrzne (GSC Linki); wejścia na narzędzia |
| M-5 | Recenzja merytoryczna z nazwiskiem i uprawnieniami na poradnikach rodzinnych i spadkowych; strona autora/recenzenta | K-10; `L-08` | warunek konieczny rankingu w YMYL | poradniki z recenzentem; zmiana pozycji w klastrach rodzinnych |
| M-6 | Wyróżnienie marki: tytuł strony głównej z opisem funkcji, `sameAs`, strona porównania z narzędziami AI (tylko fakty sprawdzalne), katalogi legaltech | K-09; `L-03`, `L-04`, `L-12` | zapytanie markowe zaczyna zwracać witrynę | wynik własny na zapytanie „e-kancelaria.app” w Google.pl |

### 10.3. Działania długoterminowe (3–12 miesięcy)

| ID | Działanie | Uzasadnienie | Spodziewany efekt [O] | Miernik |
|---|---|---|---|---|
| D-1 | Domknięcie klastrów do 8–15 szprych każdy; nowe huby konsumenckie i drogowe | K-07, K-08 | autorytet tematyczny porównywalny z blogami kancelarii w wybranych niszach | udział fraz klastra z pozycją ≤ 10 (z listy śledzonych) |
| D-2 | Orzecznictwo i objaśnienia z Danaco LEX jako treść unikalna: precedensy (dziś 4 strony po 1 linku, 319–357 słów) rozbudowane i spięte z przepisami i poradnikami | K-05, K-06 | wyróżnik, którego nie mają lexlege/arslege ani większość kancelarii | indeksacja i ruch precedensów |
| D-3 | Rozszerzenie strefy przepisów i miast wyłącznie po bramkach (M-2, M-3) | K-03, K-05 | wzrost bez rozcieńczania jakości domeny | stosunek zindeksowanych do zgłoszonych w mapie |
| D-4 | Digital PR na danych — po naprawie Legal Atlas (`L-05`) | `L-09` | linki redakcyjne do hubów i narzędzi | domeny linkujące (GSC Linki) |
| D-5 | Kalendarz zmian prawa (progi, opłaty, terminy) i coroczna aktualizacja szprych z datą | K-11 | powtarzalne okna ruchu, sygnał świeżości w YMYL | wejścia w oknach zmian |
| D-6 | Odpowiedzi w formie gotowej do cytowania (pierwszy akapit, tabela terminów) z myślą o podsumowaniach AI w wynikach | K-02 | widoczność w podsumowaniach AI dla fraz „ile / kiedy / jak” | ręczna kontrola listy fraz (brak narzędzia do pomiaru) |

### 10.4. Cele pomiarowe (nie prognozy)

| Miernik | Stan 10.09.2026 | Kontrola |
|---|---|---|
| Wejścia z wyszukiwarek na HTML (dzienniki nginx) | 82 / 9 dni, 57 IP | co 14 dni, ta sama metoda |
| Udział strony głównej w wejściach organicznych | ≈ 27% (22/82) | spadek = wzrost ruchu tematycznego |
| Huby tematów ze statusem 200 | 0 / 7 | po QW-1 |
| Artykuły przepisów pobrane przez Googlebota | 0 / 66 | co 7 dni |
| Poradniki pobrane przez Googlebota w 8 dni | 1 / 15 | co 7 dni |
| Frazy z listy śledzonej z wynikiem własnym (Google.pl) | 0 / 20 sprawdzonych (WebSearch) | co miesiąc, 40 fraz |

Szacunek potencjału [S]: bez wolumenów (O-2) nie podaję liczby wejść. Mechanizm: ruch = Σ (wolumen frazy × CTR pozycji). Najwięcej w horyzoncie 3–6 miesięcy da długi ogon klastrów o niższej barierze (konsumenckie, nakaz zapłaty, przedawnienie, prawo pracy — intencja „pismo”), bo tam w §4.1 obok kancelarii są media, fora i wzory. Frazy lokalne „adwokat [miasto]” i frazy „art. n” bez komentarza — potencjał bliski zeru niezależnie od liczby stron. Liczby wstawić po QW-5.

## 11. Źródła wyników wyszukiwania (WebSearch, 10.09.2026)

Adresy zwrócone przez narzędzie, przywołane w §4.1: bydgoszcz.so.gov.pl, slupinska.eu, kancelariasprawyrodzinne.pl, kreator-sadowy.pl, erozwod.pl, rozwod-i-podzial-majatku.pl, kancelaria-mohylak.pl, kamk.pl, behrendtiwspolnicy.pl, adwokat-i-alimenty.pl, bip.kielce.uw.gov.pl, um.warszawa.pl, pl.kruk.eu, rescogitans.pl, antywindykacjakrakow.pl, adwokat-pelka.pl, pwrz.pl, arslege.pl, lexlege.pl, i-kancelaria.pl, kwartalnikradcaprawny.kirp.pl, kpr-restrukturyzacja.pl, solace.pl, mikulski.krakow.pl, adwokat-wroclaw.biz.pl, gowork.pl, pckp.pl, kancelariaglod.pl, kancelariaslowik.pl, casum.pl, staniszewski-kancelaria.pl, adwokat-miechowska.pl, radcaprawny.info, lexnonstop.com, gov.pl/web/nieodplatna-pomoc, urbanlegal.pl, zapisy-np.ms.gov.pl, oferteo.pl, rozwody.pirozek.pl, ggk-kancelaria.pl, chroscielewska-chroscielewski.com, adwokatjsosnowski.pl, adwokaci-reck.pl, adwokat-katowice.pl, devcomm.pl, beone.pl, e-kancelaria.com, jglegal.pl, kancelariaonline.app, naxiom.com, apps.apple.com, aipost.pl, kancelaria-szip.pl, lexai.pl, lextool.pl, aiprawnik.pro, lexalpha.pl, wolterskluwer.com, virtualworkforce.ai, prawnicy.ai, prawnikonline.ai, inewi.pl, bip.warszawa.so.gov.pl, eurolege.pl, antywindyk.pl, lexlegisgroup.pl, adwokatwieckowska.pl, kancelaria-actio.com, dkk-kancelaria.pl, adwokatstachura.pl, koszykasobczyk.pl, bhs-adwokaci.pl, portalspozywczy.pl, auto-swiat.pl, autobaza.pl, adwokatopoczno.pl, forum-konsumenta.pl, munipro.pl, zachowek.biz.pl, youtube.com, kancelaria-klisz.pl, prawo-spadkowe-poznan.pl, adwokaci-ks.pl, smadwokaci.pl, gajda-kubik.pl, ozminkowski.pl, adwokatzachowek.pl, sienkoipartnerzy.pl, adwokat-szerszen.pl, poradnikprzedsiebiorcy.pl, totalmoney.pl, kaczmarski.pl, rpms.pl, twojprawnik24.pl, verba-lex.pl, adwokat-stolarek.pl, biura-prawne.com, topadwokat.com, adwokatchojak.pl, arasim-adwokatradom.pl, prawo-pracy.pl, sobotajachira.pl, wypowiedzenie-umowy-o-prace.pl, poradca.pl, cno-legal.pl, asiw.pl, upadłośćkonsumencka.com.pl, upadlosckonsumenta24.pl, eurekarestrukturyzacje.pl, paulewicz.pl, restrukturyzacjekmr.com, aplikuj.pl, karolinaniedzielska.pl, monitorurzedowy.pl.
