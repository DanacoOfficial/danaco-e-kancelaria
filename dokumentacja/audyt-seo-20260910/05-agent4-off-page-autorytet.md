---
name: ekancelaria-audyt-seo-agent4-off-page-20260910
description: >-
  Audyt SEO e-kancelaria.app, Etap 1, Agent 4 — SEO off-page i autorytet domeny: profil linków,
  wzmianki, encja marki, konkurencja linkowa, ryzyka, plan pozyskiwania linków na 12 miesięcy
  i działania digital PR.
product: Danaco Core CRS
version: v1.0.0
date: 10.09.2026
status: raport audytowy — wyłącznie odczyt, żadnych zmian na produkcji ani w źródłach
---

# SEO off-page i autorytet domeny e-kancelaria.app (10.09.2026)

## 1. Zakres

- Profil linków zewnętrznych (domeny odsyłające, jakość, anchory) — w granicach danych publicznych.
- Obecność domeny w publicznych indeksach sieci (Common Crawl, Wayback Machine), wiek i historia domeny (RDAP).
- Encja marki: wzmianki, katalogi branżowe, dane strukturalne `Organization`, kolizje nazwy.
- Gotowość witryny do pozyskiwania linków: `/dla-mediow`, `/legal-atlas`, `/pro-bono`, `/o-nas`, treści „linkowalne”.
- Konkurencja linkowa (typy źródeł linków) i luki.
- Ryzyka (brak linków, sztuczny profil, YMYL), plan 12 miesięcy, działania digital PR.

Poza zakresem: SEO techniczne, on-page i treść (inni agenci) — przywołane tylko tam, gdzie wpływają na off-page.

## 2. Metoda

| Źródło | Co zrobiono | Wynik |
|---|---|---|
| RDAP (`rdap.org/domain/e-kancelaria.app`) | 1 zapytanie | data rejestracji, rejestrator, NS |
| Common Crawl Index API | zapytania `url=e-kancelaria.app/*` do 4 najnowszych kolekcji: CC-MAIN-2026-34, -30, -25, -21 | we wszystkich: `No Captures found` |
| Wayback Machine CDX | `url=e-kancelaria.app*` i `url=e-kancelaria.app` (JSON) | pierwsza próba: pusta tablica `[]`; kolejne: 429, potem 503 „Temporarily Offline” |
| WebSearch (wyszukiwarka narzędzia, **nie Google**) | 11 zapytań: wzmianki `"e-kancelaria.app"`, marka, spółka, konkurencja, katalogi legaltech | zestawienie w rozdz. 4 |
| WebFetch `legaltechmap.pl` | sprawdzenie obecności w katalogu | brak wpisu |
| Źródła aplikacji (odczyt) | `src/app/layout.tsx`, `src/app/dla-mediow/page.tsx`, `src/data/legal-atlas.ts`, `src/app/pro-bono/page.tsx`, `src/app/o-nas/page.tsx`, `src/data/social-proof.ts`, `src/app/api/kontakt-mediow/route.ts`, `public/` | cytaty ścieżka:linia w ustaleniach |
| Pakiet surowy | `crawl/html/*.html` (linki zewnętrzne, JSON-LD), `googlebot-zweryfikowany*`, `konfiguracja-dok/*` | — |
| Dzienniki / statystyki | `/var/log/nginx/e-kancelaria.access.log`, `serwis/statystyki/dzienne.json` | dziennik: `Permission denied` (plik `www-data:adm 640`); statystyki bez pola odsyłacza |
| Witryna siostrzana | `curl https://danaco-lex.pl/o-nas` (1 żądanie) + grep źródeł `/srv/danaco/danaco-lex-pl` | 1 odnośnik do e-kancelaria.app |

Do e-kancelaria.app nie wysłano w tym etapie ani jednego żądania — wszystkie dane o witrynie pochodzą z pakietu `surowe/`.

Oznaczenia w raporcie: **[Z]** — zmierzone (z podanym dowodem), **[O]** — ocena ekspercka, **[S]** — szacunek z uzasadnieniem.

## 3. Ograniczenia (wprost)

1. **Nie zmierzono liczby domen odsyłających ani linków.** Brak Ahrefs, Majestic, Semrush i eksportu „Linki” z GSC. Common Crawl i Wayback nie mają zapisów domeny, więc nie dają nawet przybliżenia. Liczba 0–kilka domen w raporcie to wniosek z braku śladów, nie pomiar.
2. **Brak metryk autorytetu (DR/DA/TF/CF).** Nie podaję ich — nie da się ich zmierzyć bez płatnych narzędzi.
3. **Wayback Machine był niedostępny.** W czasie pomiaru zwrócił najpierw pustą odpowiedź, potem 429 i 503. Wynik „brak przechwyceń” jest więc prawdopodobny, ale niepewny.
4. **Wyszukiwarka narzędzia WebSearch to nie Google** (działa z USA). Obecność stron w jej wynikach nie świadczy o indeksie Google. Zapytań `site:` w Google nie da się wiarygodnie wykonać z tego środowiska.
5. **Refererów nie odczytano.** Format dziennika zawiera `$http_referer` (`/etc/nginx/conf.d/e-kancelaria-wspolne.conf:12`), ale plik jest nieczytelny dla użytkownika `ubuntu`, a zrzut w `surowe/` obejmuje tylko Googlebota (pole odsyłacza „-”).
6. **Dane GSC to tylko zrzuty ekranu z 04.09.2026** i nie zawierają raportu „Linki”.

Jak pozyskać brakujące dane — w tabeli 7.1.

## 4. Stan zmierzony

### 4.1. Domena i historia [Z]

| Pozycja | Wartość | Źródło |
|---|---|---|
| Rejestracja domeny | **10.04.2026** (wiek w dniu audytu: 5 miesięcy) | RDAP `events.registration` |
| Wygaśnięcie | 10.04.2027 | RDAP |
| Rejestrator / DNS | Cloudflare, Inc.; `dave.ns.cloudflare.com`, `melany.ns.cloudflare.com` | RDAP |
| Hosting | Vercel (adresy `?dpl=`) → własny serwer od 29.07.2026 | pakiet 01, PRZEKAZANIE-SESJI.md |
| Common Crawl (4 kolekcje 2026) | 0 przechwyceń | Index API |
| Wayback Machine | 0 przechwyceń w pierwszej odpowiedzi; potem usługa niedostępna | CDX API |
| Popyt Googlebota | 287 żądań w 8 dni (≈36/dobę); 0 pobrań stron kodeksów i artykułów `/przepisy` | `googlebot-zweryfikowany-podsumowanie.txt` |
| GSC | 75 adresów „wykryta – obecnie niezindeksowana”, 7 „zeskanowana – niezindeksowana” | pakiet 01 (zrzuty 04.09) |

### 4.2. Znane linki i wzmianki [Z]

| Źródło | Typ | Adres docelowy | Uwagi |
|---|---|---|---|
| `danaco-lex.pl/o-nas` | witryna siostrzana (ten sam właściciel) | `https://e-kancelaria.app` | żywy odnośnik, pomiar 10.09.2026; źródło `/srv/danaco/danaco-lex-pl/budowa/witryna/src/app/o-nas/page.tsx:81` |
| `aleo.com` (wpis KRS spółki) | rejestr firm | — | wpis o Danaco Holding Group sp. z o.o. (Cieszyn); linku do e-kancelaria.app nie weryfikowano |
| Wyszukiwanie `"e-kancelaria.app"` | — | — | **0 zewnętrznych wzmianek**; wyniki to wyłącznie cudze produkty o nazwie „e-kancelaria” |
| Wyszukiwanie ograniczone do domeny | — | — | wyszukiwarka narzędzia zwraca m.in. `/spadki/szczecin`, `/rozwod/bydgoszcz`, `/miasta/katowice`, `/porady/sprzeciw-od-nakazu-zaplaty` — indeks zewnętrzny zna witrynę, ale nie ma jej w treściach innych serwisów |
| legaltechmap.pl (Mapa LegalTech Polska 2026) | katalog branżowy | — | brak wpisu; kategoria „Dla obywateli” ma 6 narzędzi (Porady24, Judykatura.pl, SpecPrawnik, Ultima Ratio, Umownik, Weź Prawnika); katalog ma formularz „Zgłoś narzędzie” |

Wniosek [O]: faktyczny profil linków to prawdopodobnie **od 0 do kilku domen**, w tym jedna siostrzana. Jest to stan typowy dla 5-miesięcznej domeny bez działań off-page — i jedno z wyjaśnień niskiego popytu na indeksowanie (rozdz. 5, L-02).

### 4.3. Linki wychodzące i encja [Z]

- Strona główna i `/dla-mediow` mają **zero zewnętrznych linków w treści**. W HTML są tylko `fonts.gstatic.com` i `googletagmanager.com/gtag/js?id=AW-18428421445` (tag Google Ads). W stopce (99 odnośników) poza domeną jest jedynie `mailto:support@…` (`crawl/html/_.html`).
- JSON-LD `Organization` (`src/app/layout.tsx:104–106`) zawiera `legalName`, NIP, VAT, KRS 0000882447, REGON i adres w Cieszynie. **Brakuje `sameAs`** — nie istnieje żaden profil zewnętrzny, który można by wskazać.
- Wyszukiwanie `"Danaco Holding Group"` zwraca głównie Danaco Group LLC (Dallas, ubezpieczenia) na Crunchbase, ZoomInfo, Yelp i Glassdoor. Polska spółka występuje tylko we wpisie aleo.com. **Encja firmy jest zdominowana przez homonim.**

### 4.4. Zasoby „dla mediów” — deklaracje a stan faktyczny [Z]

| Deklaracja na witrynie | Stan faktyczny | Dowód |
|---|---|---|
| „Dane z Legal Atlas … Gotowe do cytowania z atrybucją” | dane to **„realistic placeholder”** i „szacunki … a nie pomiar rzeczywistych spraw”; ostatnia aktualizacja 22.04.2026 | `src/app/dla-mediow/page.tsx:78`; `src/data/legal-atlas.ts:5`, `:12`, `:151`, `:158` |
| „Press kit: logo, zdjęcia zespołu, fact sheet, zrzuty ekranu” | w `public/` są tylko logo (`logo-512.png`, `logo-poziomy.svg`), ikony i tła; brak zdjęć zespołu, PDF i fact sheetu do pobrania | `src/app/dla-mediow/page.tsx:83`; `ls public/` |
| „White papers: Stan windykacji w Polsce 2026, AI w sądach…, Jak Polacy korzystają…” | brak takich plików i stron w źródłach | `src/app/dla-mediow/page.tsx:88`; brak trasy i pliku |
| „Wywiad: Założyciel, zespół prawny, CTO” | na witrynie nie ma żadnej osoby z imienia i nazwiska; autor treści YMYL: „Zespół e-kancelaria.app” | `dla-mediow/page.tsx:73`; pakiet 01 |
| Temat: „Dlaczego 76% Polaków nie korzysta z pomocy prawnej” | liczba bez źródła; w `/lexarena` pada inna teza z tą samą liczbą („76% Polaków idzie na rozprawę bez przygotowania”) | `dla-mediow/page.tsx:107`; `lexarena/page.tsx:519` |
| „3,1 mln orzeczeń w bazie prawa” | liczba zgodna z komentarzem w kodzie wyszukiwarki (`api/przepisy/szukaj/route.ts:21`); baza realna, ale treść orzeczeń jest za kontem | `o-nas/page.tsx:78`; `api/przepisy/orzeczenie/route.ts:29` |
| Fact sheet „Ceny: od 149 zł” | strony usług w indeksie mają „od 249 zł”, a opisy w wyszukiwarce „od 99 zł” | `dla-mediow` (tekst main); wyniki WebSearch |
| Formularz prasowy | **działa** — bez klucza Resend wysyła mostem pocztowym (naprawione 03.09). Komunikat błędu wskazuje `media@e-kancelaria.app`, a strona `support@…` | `api/kontakt-mediow/route.ts:172–193`, `:189` |
| Pro Bono „ruszy w II kwartale 2026” | 10.09.2026 — termin minął, „aplikacje nie są jeszcze przyjmowane” | `src/app/pro-bono/page.tsx:139` |
| „Pierwszy model 1-for-1 w polskim legaltechu” | twierdzenie przewagi bez dowodu | `pro-bono/page.tsx:112` |
| Opinie klientów z inicjałami | nadal w źródle (5 pozycji) | `src/data/social-proof.ts:5,11,17,23,29` |

### 4.5. Konkurencja linkowa — typy źródeł [O na podstawie wyników wyszukiwania]

Metryk konkurentów (liczba domen, DR) nie mierzono — brak narzędzi. Tabela opisuje **typy źródeł** widoczne w publicznych wynikach.

| Segment | Przykłady (z wyników 10.09.2026) | Z czego zwykle mają linki / wzmianki | Co z tego wynika dla e-kancelaria.app |
|---|---|---|---|
| Bazy przepisów | lexlege.pl, arslege.pl, sip.lex.pl, przepisy.gofin.pl, pwrz.pl (komentarz) | wieloletnie linki z kancelarii, blogów prawniczych, forów i uczelni cytujących konkretny artykuł; linki głębokie do przepisów | 73 strony `/przepisy` z gołym tekstem przepisu nie mają przewagi, dla której ktoś zlinkowałby je zamiast ISAP czy LexLege — luka nie do zamknięcia linkami, tylko wartością dodaną (komentarz, orzecznictwo z bazy) |
| Legaltech AI dla prawników i konsumentów | lexai.pl, lextool.pl, prawnicy.ai, lexedit.ai, leolex.ai | publikacje w mediach prawniczych (gazetaprawna.pl — tekst o LexTool), **serie artykułów sponsorowanych w serwisach ogólnych** (teleporady.pl, um.pl, zawody.pl, nw.com.pl, fashionweek.pl — ten sam produkt, podobne tytuły), aplikacja w App Store, meetupy Legaltech Polska | wzorzec „sieci artykułów sponsorowanych” to profil z ryzykiem — nie naśladować (L-13); wzorzec mediów branżowych i wydarzeń — naśladować |
| Porady prawne online z prawnikami | e-prawnik.pl, porady-prawne.info.pl, prawnicy-online.pl, darmoweporady.pl, poradca.pl | długi staż domen, katalogi, fora, wypowiedzi prawników w mediach, strony „darmowa pomoc prawna” | przewaga E-E-A-T: imienni prawnicy — tego e-kancelaria.app nie ma (L-08) |
| Kancelarie z treściami | makarska-kancelaria.pl, factolex.pl, adwokatmdp.pl, kpr-restrukturyzacja.pl | lokalne katalogi, izby, GBP, media lokalne | konkurują o te same frazy co 105 stron miasto×temat; linków lokalnych e-kancelaria.app nie ma |
| Katalogi i mapy legaltech | legaltechmap.pl, legaltechpolska.pl (katalog, mapa), legaltech.treesk.pl, lexhub.tech (Wolters Kluwer), legaltechatlas.com | wpisy produktowe | **łatwa luka**: brak wpisów, formularze zgłoszeń istnieją |
| Media prawnicze / legaltech | prawo.pl (dział LegalTech, konkurs LegalTech Day), edgp.gazetaprawna.pl (Index Kancelarii i Prawników Przyszłości), mambiznes.pl, mamstartup.pl | wywiady, konkursy, rankingi | cel digital PR — pod warunkiem naprawy wiarygodności (L-05–L-08) |

## 5. Ustalenia

| ID | Problem | Krytyczność |
|---|---|---|
| L-01 | Brak mierzalnego profilu linków i śladów domeny w publicznych indeksach | krytyczna |
| L-02 | Młoda domena bez sygnałów zewnętrznych ogranicza popyt na indeksowanie | wysoka |
| L-03 | Kolizja nazwy „e-kancelaria” z wieloma produktami | wysoka |
| L-04 | Encja marki i firmy niepowiązana: brak `sameAs`, homonim „Danaco Group” | wysoka |
| L-05 | Legal Atlas: szacunki („placeholder”) oferowane mediom jako dane do cytowania | krytyczna |
| L-06 | `/dla-mediow` obiecuje nieistniejące zasoby i osoby | wysoka |
| L-07 | Pro Bono z przeterminowaną datą startu i niepopartym „pierwszy” | średnia |
| L-08 | Bariery E-E-A-T/YMYL blokujące linki redakcyjne i uczelniane | wysoka |
| L-09 | Brak treści i narzędzi, do których naturalnie się linkuje | wysoka |
| L-10 | Brak danych o refererach i linkach — nie da się mierzyć efektów | średnia |
| L-11 | Niespójne fakty w materiałach (ceny, adres prasowy) | niska |
| L-12 | Luka katalogowa legaltech i profili firmowych | średnia |
| L-13 | Ryzyko sztucznego profilu (artykuły sponsorowane, sieć siostrzana) | średnia |

### L-01. Brak mierzalnego profilu linków i śladów domeny w publicznych indeksach — krytyczna

- **Dowód [Z]:** Common Crawl — 0 przechwyceń w 4 kolekcjach 2026. Wayback — pusta odpowiedź CDX (dalsze próby 429/503). WebSearch `"e-kancelaria.app"` — 0 wzmianek zewnętrznych. Jedyny potwierdzony odnośnik to `danaco-lex.pl/o-nas` (witryna siostrzana). Strona główna nie linkuje na zewnątrz, więc nie buduje też relacji z innymi serwisami.
- **Przyczyna:** domena z 04.2026 i żadne działania off-page do dziś. Dokumenty z 01–04.09 (`konfiguracja-dok/*`) dotyczą wyłącznie techniki, treści i linkowania wewnętrznego — **nie ma w nich żadnej wcześniejszej rekomendacji off-page**.
- **Wpływ SEO [O]:** Google nie ma zewnętrznych sygnałów ważności. W tematyce YMYL (prawo) zaufanie do witryny to warunek wejścia na frazy komercyjne („rozwód Katowice”, „sprzeciw od nakazu zapłaty”), na których konkurują domeny z wieloletnim profilem.
- **Rozwiązanie:** (1) pozyskać pomiar: eksport GSC „Linki”, Bing Webmaster Tools, Ahrefs Webmaster Tools — patrz 7.1; (2) wdrożyć plan 12-miesięczny (rozdz. 8), zaczynając od usunięcia blokad L-05–L-08 — **przed** kontaktem z mediami.

### L-02. Młoda domena bez sygnałów zewnętrznych ogranicza popyt na indeksowanie — wysoka

- **Dowód [Z]:** rejestracja 10.04.2026. Googlebot: ≈36 żądań na dobę, z czego 18% to `robots.txt`; 0 pobrań 72 stron kodeksów i artykułów. GSC: 75 adresów „wykryta – niezindeksowana” (od 29.08), „Ostatnie zindeksowanie: Nie dotyczy”. Mediana czasu odpowiedzi 4 ms, brak 5xx — serwer nie jest ograniczeniem.
- **Przyczyna [O]:** stan „wykryta – niezindeksowana” przy sprawnym serwerze oznacza, że Google nie widzi powodu, by pobierać te adresy. Popyt na indeksowanie zależy od sygnałów ważności strony, w tym linków zewnętrznych, oraz od oceny jakości podobnych adresów. Tu brakuje obu: linków do strefy `/przepisy` nie ma, a treść to kopia przepisu (pakiet 01). Jest to zbieżne z tezą „ograniczeniem jest popyt, nie budżet” (`PRZEKAZANIE-SESJI.md:58`).
- **Wpływ SEO:** segment przepisów (73 adresy) i część stron usług pozostają poza indeksem, niezależnie od poprawek technicznych.
- **Rozwiązanie:** linki zewnętrzne kierować **głęboko** — do stron z wartością dodaną (raporty danych, narzędzia, porady), nie tylko na stronę główną. Strefy przepisów nie promować zewnętrznie, dopóki nie ma wartości dodanej (to decyzja agenta treści) — linki do cienkich stron nie zmienią oceny jakości.

### L-03. Kolizja nazwy „e-kancelaria” z wieloma produktami — wysoka

- **Dowód [Z]:** zapytanie `"e-kancelaria.app"` zwraca: devcomm.pl (e-kancelaria), beone.pl/e-kancelaria, jglegal.pl/e-kancelaria, e-kancelaria.com („zmienia się w Axfina Polska”), kancelariaonline.app, naxiom.com (e-Kancelaria low-code). Żaden wynik nie dotyczy tej witryny.
- **Przyczyna:** marka to rzeczownik opisowy, używany jako nazwa systemów obiegu dokumentów w urzędach i usług kancelarii.
- **Wpływ SEO [O]:** (1) wzmianki bez linku trudno przypisać marce; (2) anchory markowe „e-kancelaria” są dwuznaczne; (3) zapytania nawigacyjne trafiają do konkurentów; (4) dziennikarz szukający „e-kancelaria” może trafić gdzie indziej.
- **Rozwiązanie:** konsekwentnie używać pełnej formy **„e-kancelaria.app”** (z końcówką) w podpisach, atrybucjach, press kicie i profilach, a w atrybucji danych — frazy „Źródło: e-kancelaria.app (Danaco Holding Group)”. Rozważyć (decyzja marketingowa) wyróżnik w nazwach produktów danych, np. „Legal Atlas e-kancelaria.app”. Monitorować zarówno wzmianki marki, jak i nazwę spółki.

### L-04. Encja marki i firmy niepowiązana: brak `sameAs`, homonim „Danaco Group” — wysoka

- **Dowód [Z]:** `src/app/layout.tsx:104–106` — `Organization` bez `sameAs`. Stopka bez profili zewnętrznych. Wyszukiwanie `"Danaco Holding Group"` zdominowane przez Danaco Group LLC (Dallas) na Crunchbase, ZoomInfo, Yelp i Glassdoor.
- **Przyczyna:** marka nie ma profili zewnętrznych, a spółka-matka nie ma własnej witryny wskazanej w danych.
- **Wpływ SEO [O]:** Google nie potrafi połączyć witryny z podmiotem (KRS/NIP) ani z osobami. W YMYL to słabszy sygnał wiarygodności i ryzyko pomylenia z amerykańskim homonimem.
- **Rozwiązanie:** założyć i uzupełnić spójne profile — LinkedIn (strona firmy), profil na legaltechmap.pl i w katalogu legaltechpolska.pl, Crunchbase (osobny rekord polskiej spółki z KRS), ewentualnie GitHub/YouTube, jeśli powstaną materiały — i dodać je w `sameAs`. Na `/o-nas` dodać odnośnik do wpisu KRS w publicznym rejestrze. **Google Business Profile tylko wtedy, gdy spółka faktycznie obsługuje klientów pod adresem w Cieszynie** — dla platformy wyłącznie online wpis mógłby naruszać wytyczne GBP.

### L-05. Legal Atlas: szacunki („placeholder”) oferowane mediom jako dane do cytowania — krytyczna

- **Dowód [Z]:** `src/data/legal-atlas.ts:5` — „Obecnie (beta): realistic placeholder”. `:151` — „szacunki na podstawie danych publicznych”. `:158` — „To są szacunki … a nie pomiar rzeczywistych spraw”. Tymczasem `src/app/dla-mediow/page.tsx:78`: „Publiczne statystyki: nakazy zapłaty per województwo, consumer loss rate top 10 sądów … **Gotowe do cytowania z atrybucją**” oraz zasada „Dane z Legal Atlas można cytować bez zgody”. Przykładowe liczby na sądach: `SR dla Wrocławia-Śródmieścia consumerLossRate: 71.4` (`legal-atlas.ts:73`). Strona `/legal-atlas` sama pokazuje zastrzeżenie (`legal-atlas/page.tsx:156`, `:497`), ale oferta prasowa go pomija.
- **Przyczyna:** strona prasowa powstała przed zmianą statusu danych na „szacunki” i nie została uzgodniona z tym statusem.
- **Wpływ SEO [O]:** to najpoważniejsze ryzyko off-page. Jeśli redakcja przytoczy „wskaźnik przegranych konsumentów w SR Wrocław 71,4%” jako statystykę, a sąd lub dziennikarz to sprawdzi, skutkiem są korekta, negatywne wzmianki i utrata zaufania wydawcy. W YMYL zaufanie redakcji jest jedynym trwałym źródłem linków — raz spalone, wraca latami. Grozi też odpowiedzialność za wprowadzające w błąd twierdzenia o konkretnych sądach.
- **Rozwiązanie:** natychmiast usunąć z `/dla-mediow` sformułowania „gotowe do cytowania” i „publiczne statystyki” w odniesieniu do Legal Atlas. Do mediów nie wysyłać żadnych danych Atlasu, dopóki nie zostaną przeliczone z faktycznych źródeł (sprawozdania MS, GUS BDL) z opisem metody i datą. Kandydat na pierwszy prawdziwy produkt danych: wyliczenia z własnej bazy orzeczeń (rozdz. 9).

### L-06. `/dla-mediow` obiecuje nieistniejące zasoby i osoby — wysoka

- **Dowód [Z]:** tabela 4.4 — white papers (`dla-mediow/page.tsx:88`) nie istnieją; „zdjęcia zespołu” i fact sheet (`:83`) — brak w `public/`; wywiady z „Założycielem, zespołem prawnym, CTO” (`:73`) — brak imiennych osób na witrynie; „76% Polaków” (`:107`) bez źródła. GSC: `/dla-mediow` w stanie „wykryta – niezindeksowana”, Googlebot pobrał ją 1× w 8 dni.
- **Przyczyna:** strona prasowa napisana jako szablon „docelowy”, nie jako opis stanu.
- **Wpływ SEO [O]:** dziennikarz, który poprosi o white paper lub zdjęcie założyciela i nie dostanie go w 24 h (obietnica z tej samej strony), nie wróci. Strona nie jest też zasobem, który ktoś zalinkuje.
- **Rozwiązanie:** przebudować `/dla-mediow` na stan faktyczny:
  - fact sheet zgodny z `/cennik` i `/o-nas`,
  - press kit do pobrania (logo, zrzuty ekranu),
  - co najmniej jedna **imienna osoba kontaktowa**, a przy tematach prawnych — imienny ekspert z uprawnieniami (radca/adwokat współpracujący),
  - lista **opublikowanych** raportów z datą i metodą — na razie pusta, albo sekcję ukryć,
  - usunięcie „76%” bez źródła.

  Formularz działa (`api/kontakt-mediow/route.ts:172–193`) — zostawić, poprawić tylko adres w komunikacie błędu (L-11).

### L-07. Pro Bono z przeterminowaną datą startu i niepopartym „pierwszy” — średnia

- **Dowód [Z]:** `src/app/pro-bono/page.tsx:139` — „Program Pro Bono ruszy w II kwartale 2026 roku”; stan na 10.09.2026: „Aplikacje nie są jeszcze przyjmowane”. `:112` — „Pierwszy model 1-for-1 w polskim legaltechu”.
- **Przyczyna:** tekst sprzed wdrożenia, niezaktualizowany (w Legal Atlas ten sam problem rozwiązano, usuwając datę — `legal-atlas.ts:159–162`).
- **Wpływ SEO [O]:** pro bono to najsilniejszy argument do współpracy z NGO, klinikami prawa i uczelniami (linki `.org.pl`, `.edu.pl`). Przeterminowana obietnica i niesprawdzalne „pierwszy” odbierają mu wiarygodność.
- **Rozwiązanie:** zastąpić datę stanem („w przygotowaniu, zapisy partnerów otwarte”) albo uruchomić program z jednym partnerem. Usunąć „pierwszy”, jeśli nie ma dowodu. Po starcie — publiczny licznik przyznanych analiz; to temat dla mediów i powód linku ze strony partnera.

### L-08. Bariery E-E-A-T/YMYL blokujące linki redakcyjne i uczelniane — wysoka

- **Dowód [Z]:** `src/data/social-proof.ts:5–29` — 5 opinii z inicjałami („M.K., Katowice” itd.), opisanych wcześniej jako sprawy, których nie było (`PROWADZENIE-ekancelaria.md:172`; sprawa otwarta w pakiecie 01). Autor treści YMYL: „Zespół e-kancelaria.app”, bez osoby z uprawnieniami.
- **Przyczyna:** decyzja produktowa wciąż nie zapadła. Rekomendacja jest znana, a **pomiar pokazuje, że nie została wdrożona**, stąd ponowne zgłoszenie z perspektywy off-page.
- **Wpływ SEO [O]:** redakcje prawnicze, uczelnie i NGO sprawdzają podmiot przed linkiem. Fikcyjne opinie na platformie prawnej grożą negatywnym materiałem (nieuczciwe praktyki rynkowe — ryzyko zgłoszenia do UOKiK) zamiast linku. Brak imiennego eksperta uniemożliwia komentarz ekspercki — główne źródło linków w tej branży.
- **Rozwiązanie:** usunąć opinie albo zastąpić je weryfikowalnymi (po realnych płatnościach, za zgodą). Pozyskać 1–2 imiennych ekspertów z uprawnieniami (współpraca, recenzja treści). Ich biogramy z numerem wpisu na listę izby umieścić na `/o-nas` i przy poradach. To warunek wstępny miesiąca 1 planu.

### L-09. Brak treści i narzędzi, do których naturalnie się linkuje — wysoka

- **Dowód [Z]:** w `src/app/` nie ma trasy narzędziowej (kalkulatora). Strefa `/przepisy` (73 adresy) to tekst przepisu dostępny w ISAP, Lex, LexLege i Arslege (pakiet 01). Wyniki wyszukiwarki bazy orzeczeń i treść orzeczeń są za kontem (`api/przepisy/orzeczenie/route.ts:29`: „Odczyt orzeczenia wymaga konta”). Jedyny zasób danych (Legal Atlas) to szacunki (L-05).
- **Przyczyna:** treści powstawały pod frazy transakcyjne (miasto × temat), a nie jako zasoby referencyjne.
- **Wpływ SEO [O]:** w branży prawnej linki zdobywa się głównie dzięki narzędziom (kalkulatory terminów i opłat), danym (statystyki, raporty) i komentarzom ekspertów. Witryna nie ma żadnego z tych trzech.
- **Rozwiązanie:** rozdz. 9 — narzędzia na otwartych stronach bez konta, raporty z własnej bazy 3,1 mln orzeczeń z publikowaną metodą, publiczne karty wybranych orzeczeń i linii orzeczniczych (do decyzji agenta treści i właściciela danych).

### L-10. Brak danych o refererach i linkach — nie da się mierzyć efektów — średnia

- **Dowód [Z]:** `/var/log/nginx/e-kancelaria.access.log` — `Permission denied` dla `ubuntu` (plik `www-data:adm 640`), mimo że format zawiera `$http_referer` (`e-kancelaria-wspolne.conf:12`). `serwis/statystyki/dzienne.json` zawiera odsłony, gości, boty i lejek, ale **nie ma pola źródła ruchu**. GSC tylko jako zrzuty ekranu, brak raportu „Linki”. Jedyny tag zewnętrzny to Google Ads (`AW-18428421445`) — brak narzędzia analityki ruchu z podziałem na źródła.
- **Przyczyna:** zbieracz statystyk projektowano pod lejek sprzedaży, a nie pod źródła ruchu.
- **Wpływ SEO:** nie da się zmierzyć, czy działania PR przynoszą linki i ruch — ani wykryć niechcianych linków.
- **Rozwiązanie:** patrz 7.1. Zmiany w zbieraczu i uprawnieniach wymagają decyzji Operatora (audyt niczego nie zmienia).

### L-11. Niespójne fakty w materiałach (ceny, adres prasowy) — niska

- **Dowód [Z]:** fact sheet na `/dla-mediow` — „Ceny: od 149 zł (konsument)”. Tytuły stron usług w indeksie wyszukiwarki — „od 249 zł”. Opisy w wyszukiwarce — „od 99 zł za dokument”. `api/kontakt-mediow/route.ts:189` wskazuje `media@e-kancelaria.app`, a strona — `support@e-kancelaria.app` (nie weryfikowano, czy skrzynka `media@` istnieje).
- **Wpływ SEO [O]:** niespójność w materiałach cytowanych przez media wraca w tekstach jako błąd i obniża wiarygodność.
- **Rozwiązanie:** jedno źródło prawdy dla faktów (np. moduł danych firmy w kodzie), z którego korzystają fact sheet, `/o-nas`, `/cennik` i opisy. Jeden adres prasowy.

### L-12. Luka katalogowa legaltech i profili firmowych — średnia

- **Dowód [Z]:** brak wpisu na legaltechmap.pl (6 narzędzi „Dla obywateli”, jest formularz „Zgłoś narzędzie”). Katalogi legaltechpolska.pl (Katalog LegalTech Polska, Mapa LegalTech) i legaltech.treesk.pl — wpisów nie weryfikowano, ale brak ich w wynikach wyszukiwania marki.
- **Wpływ SEO [O]:** pojedynczy wpis katalogowy ma niewielką wartość rankingową (często `nofollow`). Katalogi branżowe dają jednak tematyczne sygnały encji, ruch od prawników i dziennikarzy szukających narzędzi oraz źródła dla `sameAs`.
- **Rozwiązanie:** miesiąc 1–2 planu — 5–8 wpisów w katalogach **branżowych**, żadnych ogólnych katalogów SEO.

### L-13. Ryzyko sztucznego profilu (artykuły sponsorowane, sieć siostrzana) — średnia

- **Dowód [Z/O]:** formularz prasowy przewiduje temat „Publikacja sponsorowana / artykuł native” (tekst `/dla-mediow`), co wskazuje na gotowość do kupowania publikacji. Konkurent (LexTool) ma serię podobnych artykułów w niezwiązanych serwisach ogólnych (teleporady.pl, um.pl, zawody.pl, nw.com.pl, fashionweek.pl). Właściciel ma co najmniej jedną witrynę siostrzaną z linkiem (danaco-lex.pl), której źródła wzorowano na e-kancelaria.app (`danaco-lex-pl/budowa/witryna/src/components/layout/Naglowek.tsx:10`).
- **Wpływ SEO [O]:** przy zerowym profilu naturalnym już kilkanaście płatnych linków z serwisów-zapleczy stanowiłoby **większość profilu** — łatwy do wykrycia wzorzec schematu linków (wytyczne Google o spamie). W YMYL grozi to trwałym brakiem zaufania. Rozbudowa sieci witryn Danaco linkujących się nawzajem kotwicami usługowymi przypominałaby sieć zapleczową.
- **Rozwiązanie:** zasady w 8.3 — artykuły sponsorowane wyłącznie z `rel="sponsored"` i tylko w mediach, które czytają odbiorcy (dla rozpoznawalności, nie dla linku). Między witrynami Danaco tylko linki markowe z uzasadnieniem (np. „operator”, „produkt siostrzany”), bez kotwic usługowych, bez linków w stopkach wszystkich stron.

## 6. Analiza ryzyka

| Ryzyko | Prawdopodobieństwo [O] | Skutek | Ustalenie | Ograniczenie |
|---|---|---|---|---|
| Brak linków utrwala brak indeksacji segmentów | wysokie | 73 adresy `/przepisy` i część usług poza indeksem | L-01, L-02 | linki głębokie do zasobów z wartością; treść (inni agenci) |
| Media cytują szacunki Atlasu jako statystyki | średnie (dziś niskie, bo brak kontaktów; rośnie z PR) | korekty, negatywne wzmianki, spalone relacje | L-05 | usunięcie oferty cytowania przed PR |
| Negatywny rozgłos z fikcyjnych opinii | średnie | wzmianki negatywne zamiast linków; ryzyko regulacyjne | L-08 | decyzja produktowa przed PR |
| Sztuczny profil przez zakup linków | średnie (presja na szybkie wyniki) | utrata zaufania algorytmu, działanie ręczne | L-13 | zasady 8.3, `rel="sponsored"` |
| Rozmycie marki przez homonimy | wysokie | wzmianki bez przypisania, słabsza encja | L-03, L-04 | pełna forma „e-kancelaria.app”, `sameAs` |
| Brak pomiaru | pewne (stan obecny) | nie da się ocenić efektów ani wykryć spamu | L-10 | GSC Linki, Bing WMT, AWT, referery |
| Spamerskie linki przychodzące (typowe dla nowych domen prawniczych) | nieznane — brak danych | szum w profilu | L-10 | przegląd kwartalny w GSC; plik disavow **tylko** przy dowodzie schematu, nie profilaktycznie |

## 7. Rekomendacje — pomiar

### 7.1. Jak pozyskać brakujące dane

| Dane | Metoda | Kto | Częstotliwość |
|---|---|---|---|
| Linki zewnętrzne wg Google | GSC → Linki → „Eksportuj linki zewnętrzne” (najczęściej linkujące witryny, strony, teksty) | Operator | co miesiąc; wynik do `dokumentacja/` |
| Drugie źródło linków | **Bing Webmaster Tools** (bezpłatny raport „Backlinks”; import weryfikacji z GSC) | Operator | co miesiąc |
| Trzecie źródło z metrykami | **Ahrefs Webmaster Tools** (bezpłatny dla zweryfikowanej własnej witryny: domeny odsyłające, anchory, DR) | Operator | co miesiąc |
| Referery z ruchu | zrzut dobowy odsyłaczy spoza domeny z dziennika nginx do `logi/` (analogicznie do zrzutu Googlebota z planu Etapu 0) albo odczyt dla grupy projektu; w `zbieraj.py` pole `zrodla` (domena odsyłacza bez ścieżek, RODO) | Operator (uprawnienia) | dobowo |
| Wzmianki marki | alerty Google Alerts na `"e-kancelaria.app"` i `"Danaco Holding Group"` | Operator | ciągle |
| Obecność w archiwach | ponowne zapytanie CDX Wayback i Common Crawl (następna kolekcja) | agent SEO | kwartalnie |

### 7.2. Wskaźniki (KPI) — cele, nie obietnice

| KPI | Stan [Z] | Cel 12 mies. [S] | Uzasadnienie szacunku |
|---|---|---|---|
| Domeny odsyłające (GSC/AWT, bez siostrzanych) | nieznany, prawdopodobnie 0–3 | 40–70 | suma celów miesięcznych z 8.1; większość to katalogi, profile i partnerzy, redakcyjnych 10–20 |
| Domeny redakcyjne i instytucjonalne (media, `.edu.pl`, `.org.pl`, izby) | 0 znanych | 10–20 | 3–4 raporty danych × 2–5 publikacji + 3–5 partnerów pro bono/uczelni |
| Udział anchorów markowych i URL | nieznany | ≥ 60% | wytyczna ostrożnościowa dla młodej domeny YMYL, nie norma Google |
| Anchory dokładnie usługowe („rozwód Katowice”) | nieznany | ≤ 5% | j.w. |
| Strony docelowe linków | — | ≥ 50% linków na zasoby (raporty, narzędzia, porady), a nie na stronę główną | L-02 |
| Adresy „wykryta – niezindeksowana” | 75 (04.09) | spadek — wskaźnik pośredni, zależy też od treści | L-02 |

## 8. Plan pozyskiwania linków — 12 miesięcy (X.2026–IX.2027)

### 8.1. Plan miesięczny

Liczby domen to **cele robocze [S]**, nie obietnice. Wynik zależy od odbioru przez redakcje i partnerów. Koszt pracy w roboczogodzinach (rbh): SEO/PR (S), ekspert prawny z uprawnieniami (P), programista (D).

| Mies. | Główne działania | Typy linków | Cel domen [S] | Koszt pracy |
|---|---|---|---|---|
| **1 · X.2026** | **Warunki wstępne:** L-05 (oferta Atlasu), L-06 (`/dla-mediow` wg stanu faktycznego), L-07 (data pro bono), L-08 (opinie, imienny ekspert), L-11 (fakty). Profile encji + `sameAs` (L-04). Pomiar 7.1 | profile firmowe (LinkedIn, Crunchbase), link z danaco-lex.pl już jest | 2–4 | S 16 · P 8 · D 8 |
| **2 · XI.2026** | Zgłoszenia do katalogów legaltech (legaltechmap.pl, katalog i mapa legaltechpolska.pl, legaltech.treesk.pl, lexhub.tech, legaltechatlas.com). Przygotowanie raportu danych #1 z bazy orzeczeń — metoda, weryfikacja przez eksperta P | katalogi branżowe | 4–6 | S 16 · P 8 · D 16 |
| **3 · XII.2026** | Publikacja raportu #1 na witrynie (strona otwarta, metoda, dane do pobrania CSV) + informacja prasowa do mediów prawniczych i legaltech (prawo.pl, gazetaprawna.pl, mambiznes.pl, mamstartup.pl) — wysyłka imienna, bez list masowych | redakcyjne, wzmianki | 3–6 | S 24 · P 8 · D 8 |
| **4 · I.2027** | Narzędzie #1: kalkulator terminu przedawnienia (art. 118 KC i przepisy szczególne) lub kalkulator terminu na sprzeciw (14 dni, doręczenie zastępcze) — bez konta, z opisem podstawy prawnej i recenzją eksperta | naturalne z blogów, forów, kancelarii | 2–4 | S 12 · P 8 · D 32 |
| **5 · II.2027** | Outreach narzędzia: blogi prawnicze, poradniki konsumenckie, rzecznicy konsumentów, portale finansowe (sekcje „długi”, „windykacja”); widżet do osadzenia z linkiem atrybucyjnym (markowym) | redakcyjne, zasobowe | 3–6 | S 24 · D 8 |
| **6 · III.2027** | Uczelnie: kliniki prawa (sieć studenckich poradni prawnych), koła naukowe legaltech — bezpłatny dostęp do bazy dla klinik, wykład gościnny, dane do prac dyplomowych z atrybucją | `.edu.pl`, strony kół i klinik | 2–4 | S 16 · P 8 |
| **7 · IV.2027** | Raport #2 (np. czas trwania spraw określonego typu wg sądów — tylko jeśli baza pozwala to rzetelnie policzyć). Komentarze eksperckie P do bieżących zmian w prawie (reakcja na zapytania dziennikarzy) | redakcyjne, cytowania eksperta | 4–7 | S 24 · P 12 · D 8 |
| **8 · V.2027** | Pro bono: uruchomienie z 1–2 NGO lub klinikami, publiczny licznik, strona partnerstwa | `.org.pl`, strony partnerów | 2–4 | S 16 · P 8 · D 8 |
| **9 · VI.2027** | Wydarzenia: prelekcja lub demo na meetupie Legaltech Polska, zgłoszenie do konkursów legaltech (np. konkurs startupów na LegalTech Day prawo.pl), podcasty prawnicze | strony wydarzeń, relacje | 3–5 | S 20 · P 4 |
| **10 · VII.2027** | Narzędzie #2: kalkulator opłaty sądowej od pozwu lub kalkulator odsetek ustawowych za opóźnienie (stawki z datami obowiązywania). Odzyskiwanie wzmianek bez linku (prośba o dodanie odnośnika) | zasobowe, odzyskane | 3–5 | S 16 · P 4 · D 32 |
| **11 · VIII.2027** | Raport #3 lub aktualizacja #1 (dane roczne). Artykuły eksperckie P w mediach branżowych — autorskie, bez płatności za link | redakcyjne, autorskie | 4–7 | S 24 · P 16 |
| **12 · IX.2027** | Przegląd profilu (GSC/AWT/Bing): anchory, strony docelowe, niechciane linki; raport roczny; plan na rok 2 | — | 2–4 | S 16 |
| **Razem** | | | **34–62** (+ profile) → cel łączny 40–70 | S ≈ 224 · P ≈ 84 · D ≈ 120 rbh |

Kosztów pieniężnych nie szacowano (brak stawek w danych). Nakład godzinowy to szacunek [S] na podstawie typowego zakresu każdej czynności.

### 8.2. Zasady doboru źródeł [O]

1. **Najpierw tematyczność, potem autorytet.** Liczy się link z bloga radcy prawnego o windykacji, a nie z serwisu modowego.
2. **Linki głębokie.** Kierować na raporty, narzędzia i porady, nie na stronę główną ani strony `/przepisy` bez wartości dodanej.
3. **Tempo naturalne.** Kilka domen miesięcznie, bez skoków o dziesiątki z jednego typu źródła.
4. **Każdy materiał dla mediów przechodzi przez eksperta P** — to prawo, YMYL.

### 8.3. Czego nie robić

- Nie kupować linków ani artykułów z linkiem `dofollow` (także „pakietów publikacji” w serwisach ogólnych).
- Bez wymiany linków, sieci zapleczy i linków ze stopek wielu witryn Danaco.
- Bez masowych katalogów SEO, spamu w komentarzach i profili-wydmuszek.
- Nie wysyłać do mediów danych Legal Atlas w obecnej postaci (L-05).
- Nie publikować liczb bez źródła („76%”, „pierwszy w Polsce”).
- Publikacje sponsorowane tylko z `rel="sponsored"` i oznaczeniem „materiał partnera”.

## 9. Działania digital PR

| # | Działanie | Warunek wstępny | Typ efektu | Priorytet |
|---|---|---|---|---|
| PR-1 | **Raporty z bazy 3,1 mln orzeczeń.** Tylko wyliczenia sprawdzalne z metodą: np. najczęściej powoływane przepisy w orzeczeniach danego rodzaju, rozkład lat orzeczeń w danej dziedzinie, częstość rozstrzygnięć w wybranej kategorii — **jeśli** struktura danych to umożliwia (do potwierdzenia z właścicielem bazy na danaco-data). Strona raportu otwarta, CSV do pobrania, licencja z atrybucją, ekspert P jako autor komentarza | L-05, L-08; weryfikacja danych | redakcyjne linki, cytowania | wysoki |
| PR-2 | **Przebudowa `/dla-mediow`** na zasób: fact sheet zgodny z faktami, press kit do pobrania, imienny kontakt, lista opublikowanych raportów, biogramy ekspertów | L-06, L-11 | konwersja kontaktu w publikację | wysoki |
| PR-3 | **Narzędzia i kalkulatory** (przedawnienie, termin sprzeciwu, opłata sądowa, odsetki) — otwarte, bez konta, z podstawą prawną i datą aktualizacji; widżet do osadzenia z linkiem markowym | recenzja P | naturalne linki zasobowe (długoterminowe) | wysoki |
| PR-4 | **Legal Atlas 2.0** — przeliczenie z faktycznych sprawozdań MS i GUS BDL, metoda i data; do tego czasu brak w ofercie prasowej | przeliczenie danych | cytowania w mediach regionalnych (dane per województwo) | średni (po PR-1) |
| PR-5 | **Pro bono z partnerami** (NGO, kliniki prawa) — publiczny licznik, raport kwartalny „ile osób otrzymało analizę” | L-07, program działający | `.org.pl`, `.edu.pl`, media społeczne | średni |
| PR-6 | **Współpraca z uczelniami** — dostęp do bazy dla klinik i kół, dane do prac z atrybucją, wykłady gościnne o AI w prawie (z uczciwym omówieniem ograniczeń AI) | imienny ekspert | `.edu.pl`, wydarzenia | średni |
| PR-7 | **Komentarz ekspercki** — szybkie odpowiedzi na zapytania dziennikarzy przy zmianach w prawie (kalendarz wejść w życie ustaw) | imienny ekspert P | cytowania z linkiem lub bez (wzmianka → prośba o link) | średni |
| PR-8 | **Społeczność legaltech** — meetupy, konkursy, katalogi, podcasty; temat „AI w pomocy prawnej: co działa, czego nie wolno” (AI Act, granica z czynnościami zastrzeżonymi dla adwokatów i radców) | stanowisko prawne P | wzmianki branżowe, katalogi | średni |
| PR-9 | **Odzyskiwanie wzmianek** — monitoring alertów, prośba o link przy wzmiankach bez odnośnika | alerty z 7.1 | linki odzyskane | niski (ciągły) |

## 10. Podsumowanie — co jest zmierzone, a co jest oceną

- **Zmierzone:**
  - wiek domeny (rejestracja 10.04.2026),
  - brak domeny w Common Crawl (4 kolekcje),
  - pusta pierwsza odpowiedź Wayback,
  - 0 wzmianek zewnętrznych w wyszukiwarce narzędzia,
  - 1 link z witryny siostrzanej,
  - brak `sameAs`, zero linków wychodzących w treści,
  - brak wpisu w legaltechmap.pl,
  - status danych Legal Atlas („placeholder”, szacunki) wobec oferty „gotowe do cytowania”,
  - nieistniejące zasoby prasowe,
  - przeterminowana data pro bono,
  - opinie z inicjałami nadal w kodzie,
  - brak dostępu do refererów,
  - popyt Googlebota i stany GSC (z pakietu).
- **Ocena:** wpływ braku linków na indeksację, typy źródeł linków konkurentów, ryzyka i ich prawdopodobieństwo, docelowy rozkład anchorów.
- **Szacunek:** cele liczby domen i nakład godzinowy planu.
- **Niezmierzone (wymaga danych z 7.1):** liczba i jakość domen odsyłających, anchory, metryki autorytetu własne i konkurencji, ewentualne linki spamerskie.

---

Danaco Core CRS v1.0.0 / © Danaco Holding Group
