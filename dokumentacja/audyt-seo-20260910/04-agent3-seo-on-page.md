# Audyt SEO on-page e-kancelaria.app — Agent 3

| Pole | Wartość |
|---|---|
| Data | 10.09.2026 |
| Witryna | https://e-kancelaria.app (Next.js 16, własny serwer za nginx) |
| Zakres | title, meta description, nagłówki H1–H6, treść (głębia, unikalność, wartość dodana), keyword mapping, kanibalizacja, linkowanie wewnętrzne i anchory, struktura kategorii i hubów, E-E-A-T (YMYL — prawo), semantyka, featured snippets, FAQ, dane strukturalne treści; wszystkie 82 adresy z raportów GSC (+5 adresów kontrolnych z `adresy.txt`) oraz każdy typ strony |
| Identyfikatory ustaleń | O-01 … O-19 |
| Tryb | wyłącznie odczyt; w produkcji i źródłach niczego nie zmieniano |

## Spis treści

1. Streszczenie
2. Metoda
3. Ograniczenia
4. Co zostało już wdrożone (i czego nie powtarzam)
5. Ustalenia O-01 – O-19
6. Typy stron: błędy, utracony potencjał, rekomendacja
7. Adresy z listy GSC — ocena indywidualna i grupowa
8. Keyword mapping
9. Kanibalizacja
10. Linkowanie wewnętrzne i anchory
11. E-E-A-T w kontekście YMYL
12. Wzorzec docelowy: strona artykułu przepisu
13. Wzorzec docelowy: strona miasto×temat
14. Kolejność wdrożenia
15. Jak pozyskać brakujące dane

---

## 1. Streszczenie

Warstwa techniczna on-page jest poprawna. Każdy z 243 adresów mapy ma jeden H1, własny canonical, unikalny title i unikalny description. Problemem jest **wartość treści i sygnały zaufania**, a nie znaczniki.

- **Strefa `/przepisy` (73 adresy, 75 z 82 pozycji GSC „wykryta — niezindeksowana”)** to 66 stron z samym tekstem ustawy: mediana tekstu przepisu to **58 słów**, 15 stron ma poniżej 30 słów, a **dwie strony (art. 480 i 491 KPC) mają jedno słowo — „Uchylony”**. Na art. 480 KPC prowadzi 15 odsyłaczy ze stron `/nakaz-zaplaty/*` z anchorem „sprzeciw od nakazu zapłaty”. W sprawie YMYL to błąd merytoryczny. Title i H1 nie mówią, czego przepis dotyczy („Art. 118”, choć baza zna temat „Terminy przedawnienia roszczeń”). Strony nie mają komentarza, orzecznictwa, FAQ ani odsyłaczy do porad i usług. Z punktu widzenia Google to duplikat ISAP bez wartości dodanej, więc brak popytu na indeksowanie jest zachowaniem przewidywalnym.
- **105 stron miasto×temat.** Po zastąpieniu nazw miast jednym znacznikiem mediana podobieństwa (Jaccard, shingle 5-wyrazowe, tekst `<main>`) między stronami tego samego tematu wynosi **0,45–0,50**. **53–58% shingli każdej strony występuje identycznie na wszystkich 15 stronach tematu**, a tylko 26–33% (≈280–350 słów) jest własne. Treść lokalna pochodzi z `cityProfiles.ts` (86 par), które wciąż czekają na weryfikację prawnika. Hubów tematów nie ma (404), a widoczne okruszki są niespójne z okruszkami w JSON-LD.
- **E-E-A-T (YMYL):** autorem wszystkich treści prawnych jest „Zespół e-kancelaria.app” (Organization) — bez osoby z uprawnieniami, bez `reviewedBy` i bez strony autora. `/o-nas` deklaruje „zespół prawników i inżynierów” oraz „Cytujemy źródła — zawsze”, a poradniki mają **0 odsyłaczy zewnętrznych**. Strona główna pokazuje **5 opinii „klientów” z 5 gwiazdkami** pod nagłówkiem „Sprawy, które pomogliśmy wygrać”, choć żadna płatność produkcyjna nie przeszła. `/porady/alimenty-jak-uzyskac` podaje próg 1665 zł jako obowiązujący „na 2026 r.”, a do 30.09 obowiązuje 1209 zł.
- **Kanibalizacja** występuje na poziomie intencji i tytułów, nie treści. Poradnik i 15 stron miejskich celują w tę samą frazę główną („Sprzeciw od nakazu zapłaty 2026” wobec „Sprzeciw od nakazu zapłaty w X 2026”). Pokrycie treści poradnik↔strony miejskie jest znikome (Jaccard 0,005–0,014). Rozstrzygnięcie wymaga danych zapytanie→strona z GSC.

Najważniejsze działania, w kolejności: (1) wycofać z indeksu i z linkowania art. 480 i 491 KPC, poprawić progi alimentacyjne i zdjąć opinie bez pokrycia; (2) przebudować szablon strony przepisu (tytuł z tematem, sekcje objaśnienia, powiązania, FAQ, schema) i **do czasu przebudowy ograniczyć indeks do stron, które dostaną treść własną**; (3) zbudować 7 hubów tematów i przepisać szablon miasto×temat wg wzorca z § 13; (4) wprowadzić autora lub recenzenta z uprawnieniami oraz cytowanie źródeł.

---

## 2. Metoda

| Źródło | Użycie |
|---|---|
| `surowe/pelny-crawl/strony.json` (243 adresy) | title, description, H1/H2, słowa w `<main>`, typy JSON-LD, graf linków (`linki_wewn_main`, `linki_wchodzace`, `linki_wchodzace_z_tresci`) |
| `surowe/crawl/html/*.html` (86 adresów GSC, UA Googlebot smartphone) | treść stron przepisów, poradników, `/miasta/gdansk`, `/dla-mediow`, strony głównej; JSON-LD; anchory |
| **Pomiar dodatkowy 10.09.2026:** pobranie 141 adresów segmentów 1–3 mapy (105 miasto×temat, 15 `/miasta/*`, 16 poradników, precedensy), 1 żądanie / 1,1 s, UA `DanacoAudytSEO/1.0`; kopia robocza w katalogu roboczym sesji (poza repozytorium) | podobieństwo treści (shingle), anchory |
| Źródła `/srv/danaco/e-kancelaria/budowa/e-kancelaria/` (commit `b1c4369`) | przyczyny w kodzie (ścieżka:linia) |
| `surowe/konfiguracja-dok/*` | stan wdrożeń i decyzji, żeby nie powtarzać rekomendacji |
| `surowe/googlebot-zweryfikowany-podsumowanie.txt` | które strony Googlebot faktycznie pobrał |

**Podobieństwo treści.** Tekst `<main>` (bez `<script>`/`<style>`) sprowadzono do małych liter, podzielono na wyrazy i złożono w shingle 5-wyrazowe. Liczono:

- Jaccard dla par stron tego samego typu i tematu;
- udział shingli obecnych na **wszystkich** stronach grupy, czyli czysty szablon;
- udział shingli obecnych na **≥50%** stron grupy;
- udział shingli występujących **tylko na tej stronie**.

Dla stron miasto×temat obliczenie powtórzono po **normalizacji nazw miast** (każda forma nazwy miasta, także w nazwach sądów, zamieniona na znacznik `MIASTO`). Sama podmiana nazwy miasta nie tworzy treści unikalnej, a bez normalizacji zawyża unikalność o ok. 10–13 pkt proc.

---

## 3. Ograniczenia

| Czego nie da się zmierzyć | Skutek dla raportu | Metoda pozyskania (§ 15) |
|---|---|---|
| Zapytania, wyświetlenia, CTR i pozycje z GSC (brak API, są tylko zrzuty stanu indeksowania z 04.09) | kanibalizację i keyword mapping oceniam po celowaniu stron (title/H1/URL), nie po danych o zapytaniach; **nie podaję wolumenów ani pozycji** | eksport „Skuteczność → Zapytania × Strony” z GSC (16 mies.), Planer słów kluczowych Google Ads |
| Podobieństwo stron przepisów do ISAP/Lex/LexLege | tekst ustawy jest z definicji identyczny z Dz.U., więc duplikację zewnętrzną stwierdzam z natury treści, nie z pomiaru | nie wymaga pomiaru; opcjonalnie próbka 10 artykułów względem ISAP |
| Profil linków i autorytet domeny | poza zakresem on-page; nie podaję metryk autorytetu | eksport „Linki” z GSC, Bing Webmaster Tools (bezpłatny) |
| Poprawność merytoryczna twierdzeń prawnych | wskazuję miejsca sprzeczne z dokumentacją projektu albo z bieżącym stanem prawnym, ale nie zastępuję weryfikacji prawnika | recenzja radcy lub adwokata (§ 11) |
| Zachowanie użytkowników (czas na stronie, przewinięcia) | nie oceniam zaangażowania | punkt `/track` → `funnel_events` (istnieje), PostHog w `AnalyticsGate.tsx` |

---

## 4. Co zostało już wdrożone (i czego nie powtarzam)

Na podstawie `konfiguracja-dok/*` (stan 02–04.09.2026), zweryfikowane pomiarem 10.09:

| Wdrożone | Potwierdzenie pomiarem |
|---|---|
| Tytuły >65 znaków 143 → 0 | 0 tytułów >66; 20 tytułów 61–65 znaków (ustalenie niskiej wagi) |
| Brak duplikatów title/description, 1×H1, canonical | `analiza-struktury.txt`: DUP title [], DUP description [], H1≠1 [] |
| Blok „Przepisy w tej sprawie” na 105 stronach miejskich (`6834c06`) | działa: 21 artykułów ma po 16 linków wchodzących; **treść bloku zawiera jednak błąd (art. 480 KPC, O-02)** |
| Autor zbiorowy „Zespół e-kancelaria.app” na stronach YMYL | działa — **i jest właśnie ograniczeniem E-E-A-T (O-09)** |
| Zastrzeżenie YMYL na 15/15 poradnikach | potwierdzone („Artykuł ma charakter informacyjny i nie stanowi porady prawnej…”) |
| Widoczne FAQ zamiast samego FAQPage; HowTo zdjęte | potwierdzone |
| Zdjęte liczby bez pokrycia (5000+, 4.9★, 94%) | potwierdzone; **opinie z `social-proof.ts` nadal widoczne (O-10)** |
| Uniwersalny profil miasta filtrowany po temacie; opis miasta zawsze obecny | potwierdzone: 104/105 stron ma sekcję typowych spraw, 97/105 pytania mieszkańców |

Rekomendacje, które były już zgłoszone, ale **niewdrożone**, powtarzam tylko wtedy, gdy pomiar pokazuje, że problem trwa: huby tematów (`00-SPIS.md`), poprawka progu alimentacyjnego (`20260904-prog-alimentacyjny.patch`), opinie klientów, zdanie „Cytujemy źródła — zawsze”.

---

## 5. Ustalenia

### O-01. Strony artykułów przepisów: treść cienka i bez wartości dodanej wobec ISAP — **krytyczna**

- **Adresy:** 66 stron `/przepisy/<kodeks>/art-*` (wszystkie w GSC jako „wykryta — obecnie niezindeksowana”).
- **Dowód:**
  - słowa w `<main>` od 68 do 1429, mediana ≈120 (`strony.json`);
  - **tekst samego przepisu: mediana 58 słów**; 15 stron poniżej 30 słów (np. art. 415 KC — 12, art. 6 KC — 13, art. 138 KRO — 13, art. 758 KPC — 13, art. 455 KPC — 10);
  - resztę stanowi szablon: okruszki, metryka, CTA, zastrzeżenie. Shingle szablonu (obecne na ≥50% stron) to mediana **29%** treści strony, maksimum 63%;
  - strona składa się wyłącznie z: H1 „Art. N”, tytułu z bazy, tekstu, metryki „Kodeks … — obowiązujący, w mocy od 1965-01-01”, CTA „Zamów analizę — od 149 zł” i zdania zastrzeżenia (`src/app/przepisy/[akt]/[artykul]/page.tsx:73–114`);
  - brak H2, objaśnienia, orzecznictwa, FAQ i powiązań;
  - Googlebot nie pobrał żadnej strony artykułu w 8 dniach dziennika.
- **Przyczyna:** szablon renderuje tylko rekord z bazy LEX (`pobierzArtykul`). Wartość dodana (komentarz, linie orzecznicze — baza ma 3,1 mln orzeczeń i zbiór `/komentarze`) nie jest podpięta do strony publicznej.
- **Wpływ SEO:** strona z tekstem ustawy konkuruje z ISAP (źródło urzędowe) i z serwisami, które do tego samego tekstu dodają komentarz (LexLege, Arslege, Lex). Google nie ma powodu indeksować 67. kopii, co tłumaczy stan „wykryta — niezindeksowana” dla całego segmentu. Brak jakości na 73 adresach obniża też ocenę całej młodej domeny.
- **Rozwiązanie:** (a) szablon docelowy z § 12 (objaśnienie 250–500 słów, „w praktyce”, terminy, orzecznictwo z sygnaturami z bazy, FAQ 3–5, powiązane przepisy, porady i usługi); (b) **do czasu przebudowy** zostawić w indeksie tylko artykuły, które dostały treść własną, a pozostałe oznaczyć `noindex, follow` (bramka `czyArtykulIndeksowany`, `src/data/przepisy.ts:56`) i usunąć z segmentu 4 mapy. Pierwsza partia to 21 artykułów już linkowanych z usług (IN=16); (c) rozszerzać listę dopiero po indeksacji partii.

### O-02. Uchylone art. 480 i 491 KPC jako strony indeksowane; art. 480 linkowany jako „sprzeciw od nakazu zapłaty” — **krytyczna**

- **Adresy:** `/przepisy/kodeks-postepowania-cywilnego/art-480`, `/art-491`; 15 stron `/nakaz-zaplaty/*`.
- **Dowód:**
  - `<main>` obu stron: „Art. 480 Uchylony (uchylony) Kodeks postępowania cywilnego — obowiązujący, w mocy od 1965-01-01” — 1 słowo przepisu;
  - obie strony są na liście indeksu (`src/data/przepisy.ts:28`) i w mapie;
  - anchor „Art. 480 — Kodeks postępowania cywilnego **sprzeciw od nakazu zapłaty**” występuje 15× (`src/data/przepisy-tematu.ts:32`);
  - title „Art. 480 Kodeksu postępowania cywilnego | e-kancelaria.app” nie zdradza, że przepis nie obowiązuje.
- **Przyczyna:** ręczna lista artykułów bez kontroli statusu jednostki w bazie. Szablon nie rozróżnia jednostki uchylonej.
- **Wpływ SEO:** soft-404 w indeksie; sprzeczność merytoryczna na stronach YMYL (użytkownik z nakazem zapłaty trafia na pusty przepis), czyli bezpośredni negatywny sygnał jakości i zaufania.
- **Rozwiązanie:** usunąć 480 i 491 z `AKTY_PRZEPISOW`. Jednostka uchylona ma renderować `noindex` z informacją, co ją zastąpiło. W `przepisy-tematu.ts` podmienić odsyłacz na przepis faktycznie regulujący sprzeciw (według dokumentacji projektu termin sprzeciwu to art. 480² § 2 KPC, a sprzeciw w postępowaniu upominawczym reguluje art. 503 KPC — **dobór potwierdzić z prawnikiem**). Do tego test w czasie budowy: każdy artykuł z listy musi mieć w bazie niepusty tekst i status „obowiązuje”.

### O-03. Title, H1 i description stron przepisów bez przedmiotu przepisu — **wysoka**

- **Adresy:** 66 artykułów, 6 hubów kodeksów.
- **Dowód:**
  - H1 = „Art. 118” (sam numer), temat „Terminy przedawnienia roszczeń” stoi w `<p>` pod H1 (`[artykul]/page.tsx:77–81`);
  - title „Art. 118 Kodeksu cywilnego | e-kancelaria.app” (45 znaków);
  - dopisek „— treść przepisu” pojawia się tylko wtedy, gdy mieści się w 60 znakach (`:29–36`), stąd KC ma tytuły bez dopisku, a KK i KP z dopiskiem;
  - description z szablonu, 74–101 znaków: „Pełne brzmienie art. 118 Kodeksu cywilnego (KC). Stan prawny z bazy Danaco LEX.” (`:38`);
  - na hubie kodeksu anchory „Art. 118 — Kodeks cywilny” bez tematu (`[akt]/page.tsx:87`);
  - tytuły KPA: 64–66 znaków.
- **Przyczyna:** metadane budowane z numeru i nazwy aktu, pole `art.tytul` pominięte.
- **Wpływ SEO:** strona nie odpowiada na zapytania tematyczne (np. „przedawnienie roszczeń art 118”, „art 207 kk znęcanie”) ani na skróty („art 118 kc”), bo skrótu nie ma w title ani H1. Niski CTR — wynik nie mówi, czym strona różni się od ISAP.
- **Rozwiązanie:** title „Art. 118 KC — terminy przedawnienia roszczeń (objaśnienie)”, bez dopisku marki, gdy tytuł przekracza 60 znaków. H1 „Art. 118 Kodeksu cywilnego — terminy przedawnienia roszczeń”. Description 140–155 znaków z „w skrócie” i obietnicą (objaśnienie, przykłady, orzecznictwo). Anchory na hubie: „Art. 118 KC — terminy przedawnienia”.

### O-04. Błędy identyfikacji i brzmienia przepisów — **wysoka**

- **Dowód:**
  - `/przepisy/kodeks-pracy/art-183a`: title „Art. 183a Kodeksu pracy — treść przepisu”, okruszek „Art. 183a”, a H1 „Art. 18³ᵃ”. Przepis to art. 18³ᵃ KP (zakaz dyskryminacji), a „art. 183a KP” nie istnieje;
  - art. 922 KC — temat z bazy z literówką „Elemety i zakres spadku”;
  - spłaszczone indeksy górne w tekście przepisów: art. 151 KP „art. 1511 § 1” (= 151¹), art. 36 KP „art. 231” (= 23¹), art. 45 KP „art. 411” (= 41¹), art. 94 KP „art. 291” (= 29¹). W innych aktach indeks jest zachowany („art. 480¹”, „art. 720¹”), więc dane są niespójne;
  - metryka „w mocy od 1965-01-01” i `legislationDate` = data wejścia w życie aktu, nie wersji artykułu (np. art. 118 KC był nowelizowany) — sugeruje nieaktualny stan.
- **Przyczyna:** `jednostkaZSegmentu("art-183a")` daje „183a”, a title używa tej postaci. Tekst z bazy nie jest normalizowany. Brak pola „stan prawny na dzień”.
- **Wpływ SEO:** błąd w identyfikatorze przepisu na stronie YMYL (sygnał niskiej rzetelności), zapytania o „art 18 3a kp” trafiają w niewłaściwy tytuł. Użytkownik czyta „art. 1511” jako nieistniejący przepis.
- **Rozwiązanie:** adres `art-18-3a` (kanoniczny segment z `segmentJednostki`) z 301 ze starego, title z postaci kanonicznej; słownik poprawek tematów; normalizacja indeksów górnych w tekście (baza ma `numer_kanon`); pole „Stan prawny: tekst jednolity Dz.U. … , wg bazy na dd.mm.rrrr”.

### O-05. Strefa przepisów: linkowanie jednokierunkowe i huby bez treści — **wysoka**

- **Dowód:**
  - 45 z 73 adresów ma dokładnie 1 link wchodzący z treści (`strony.json`: rozkład IN z treści: 1 → 45 stron, 16 → 21 stron);
  - artykuł ma w `<main>` 4 linki: okruszki (Start, Przepisy, kodeks) i CTA `/zgloszenie`. Nie linkuje do porad, usług ani innych przepisów;
  - odesłania w tekście ustawy („art. 480¹”, „art. 156”) nie są odsyłaczami;
  - poradniki cytują przepisy (np. art. 56 KRO w `/porady/rozwod-krok-po-kroku`), ale **nie linkują do strefy `/przepisy`** — w `<main>` obu poradników z listy GSC jest 0 linków do `/przepisy/*`;
  - huby kodeksów mają 103–196 słów, listę numerów bez tematów i wstęp z `przepisy.ts`;
  - `/przepisy` linkuje w treści do 6 zbiorów `noindex, nofollow` (`/komentarze`, `/linie`, `/klauzule`, `/zagadnienia`, `/repozytorium/*`; `przepisy/page.tsx:62–69`, status w `linki-spoza-mapy-status.txt`);
  - description `/przepisy` obiecuje „… z metryką aktu i orzecznictwem” — orzecznictwa na stronach artykułów nie ma.
- **Przyczyna:** strefa dołączona 02.09 jako osobny moduł. Linkowanie dodano tylko w kierunku usługa → przepis (`6834c06`).
- **Wpływ SEO:** niski PageRank wewnętrzny dla 45 stron; brak kontekstu tematycznego — Google nie widzi przepisu jako części klastra „rozwód”, „nakaz zapłaty”; niespełniona obietnica w description.
- **Rozwiązanie:** na stronie artykułu bloki „Powiązane przepisy” (3–6, z tego samego rozdziału i z odesłań w tekście), „Poradniki” i „Usługa w Twoim mieście”, a odesłania w tekście jako linki. Poradniki mają linkować do przepisów, które cytują. Hub kodeksu: wstęp 300–500 słów, spis wg działów, anchory z tematem, `ItemList`. Z `/przepisy` usunąć odsyłacze do zbiorów noindex albo zdjąć z nich noindex, jeśli mają być publiczne. Description poprawić.

### O-06. Strony miasto×temat: 53–58% treści identyczne na 15 stronach tematu — **wysoka**

- **Adresy:** 105 stron `/{rozwod|nakaz-zaplaty|alimenty|windykacja|prawo-pracy|spadki|pisma-procesowe}/{miasto}`; w GSC „zeskanowana — niezindeksowana”: `/rozwod/katowice`, `/rozwod/wroclaw`, `/prawo-pracy/warszawa`, `/spadki/poznan`, `/windykacja/gdynia`.
- **Dowód** (pomiar 10.09, nazwy miast znormalizowane):

| Temat | Jaccard par (min/med/max) | Shingle na wszystkich 15 stronach (mediana) | Na ≥50% stron (mediana) | Tylko na tej stronie (min/med/max) | ≈ słów własnych (mediana) |
|---|---|---|---|---|---|
| rozwod | 0,37 / 0,48 / 0,56 | 55% | 65% | 21 / 30 / 40% | 338 |
| nakaz-zaplaty | 0,35 / 0,45 / 0,56 | 54% | 63% | 23 / 32 / 41% | 347 |
| alimenty | 0,38 / 0,48 / 0,59 | 53% | 64% | 20 / 30 / 41% | 322 |
| windykacja | 0,36 / 0,48 / 0,65 | 54% | 63% | 15 / 30 / 39% | 322 |
| prawo-pracy | 0,42 / 0,50 / 0,62 | 58% | 68% | 20 / 28 / 38% | 276 |
| spadki | 0,37 / 0,46 / 0,52 | 53% | 63% | 25 / 33 / 41% | 344 |
| pisma-procesowe | 0,38 / 0,49 / 0,57 | 54% | 65% | 21 / 26 / 36% | 291 |

  Bez normalizacji (surowy tekst) mediana Jaccard wynosi 0,34–0,39; różnicę tworzy wyłącznie podmiana nazwy miasta. Dla porównania `/miasta/*`: Jaccard mediana 0,05, unikalne 81% — te strony są naprawdę różne. Najmniej unikalne: `/windykacja/czestochowa` 15%, `/windykacja/torun` 19%, `/alimenty/czestochowa`, `/prawo-pracy/katowice`, `/prawo-pracy/torun` po 20%.

  - identyczne w całości: intro, 6 kroków, tabela kosztów, akapit „Koszty są stałe dla całej Polski … zapłacisz tyle samo co w Warszawie” (`[topic]/[miasto]/page.tsx:372–377`), 3 FAQ ogólne, CTA, blok „Inne sprawy”;
  - komentarz w `src/data/topics.ts:21–25` wprost zakłada, że unikalność daje wstawienie nazwy i adresu sądu;
  - treść lokalna (`cityProfiles.ts`, 86 par) czeka na weryfikację prawnika (`twierdzenia-prawne-tresci-miejskich-20260904.md`, § 3: 9 pozycji do szczególnej uwagi).
- **Przyczyna:** model programmatic SEO „szablon + dane miasta”; jedynym zróżnicowaniem merytorycznym jest profil miasta i sąd.
- **Wpływ SEO:** ryzyko oceny jako doorway pages / scaled content. Już teraz 5 z 7 stron GSC „zeskanowanych, niezindeksowanych” to strony tego typu, co wskazuje, że Google pobrał je i ocenił jako niewarte indeksu. Strony konkurują ze sobą o wspólne frazy ogólne („pozew o rozwód”).
- **Rozwiązanie:** wzorzec z § 13. Treść wspólna idzie na hub tematu (O-07), a strona miejska zawiera tylko to, co różni się lokalnie: właściwość i wydziały sądów z adresami i godzinami biura podawczego, sposób złożenia (e-Biuro Podawcze, EPU), lokalne instytucje (OPS, komornicy, mediatorzy, PCPR), realne pytania mieszkańców i przykłady spraw po recenzji prawnika. Cel: **≥60% treści własnej** (≥600 słów po normalizacji). Strony, które tego nie osiągną (np. `/windykacja/czestochowa`), do czasu rozbudowy dostają `noindex, follow` albo są scalane z hubem.

### O-07. Brak hubów tematów; niespójne okruszki na stronach miasto×temat — **wysoka**

- **Adresy:** `/rozwod` (z listy kontrolnej GSC), `/spadki`, `/windykacja`, `/prawo-pracy`, `/alimenty`, `/nakaz-zaplaty`, `/pisma-procesowe` → 404 (`linki-spoza-mapy-status.txt`: `/rozwod 404`, `/spadki 404`); brak `src/app/[topic]/page.tsx`.
- **Dowód (okruszki):**
  - widoczne: „Start › Rozwód (href `/rozwod/katowice` — link do samej siebie) › Katowice” (`[topic]/[miasto]/page.tsx:253–257`);
  - JSON-LD: „Start › Katowice (`/miasta/katowice`) › Rozwód” (`:193–197`), czyli dwie różne hierarchie na jednej stronie;
  - Googlebot 3× pytał o `/rozwod`, 4× o `/spadki` (sekcje w `googlebot-zweryfikowany-podsumowanie.txt`).
- **Przyczyna:** dotąd zbudowano tylko poziom liścia.
- **Wpływ SEO:** brak strony pod frazy ogólne bez miasta („pozew o rozwód”, „sprawa spadkowa”); strony miejskie nie mają rodzica; sprzeczne sygnały hierarchii; link do samej siebie w okruszku marnuje pozycję okruszka.
- **Rozwiązanie:** 7 hubów `/[topic]`. Hub przejmuje treść wspólną (procedura, koszty, terminy, FAQ ogólne — dziś powielone 15×), zawiera mapę 15 miast, przepisy, poradniki i orzecznictwo. Okruszki widoczne i w JSON-LD: Start › Rozwód (`/rozwod`) › Rozwód w Katowicach. `/miasta/*` zostaje hubem lokalnym z linkami do 7 tematów.

### O-08. Kanibalizacja intencji: poradnik, 15 stron miejskich i strona główna celują w tę samą frazę główną — **wysoka**

- **Dowód:** tabela w § 9, np. poradnik „Sprzeciw od nakazu zapłaty 2026” wobec 15× „Sprzeciw od nakazu zapłaty w X 2026”; poradnik z H1 „Windykacja — jak się bronić skutecznie” wobec 15× „Windykacja w X — jak się bronić”. Pokrycie treści poradnik↔strona miejska: Jaccard mediana 0,005–0,011, czyli konflikt dotyczy celowania, nie tekstu.
- **Przyczyna:** brak jawnej mapy fraz; tytuły stron miejskich zawierają frazę główną bez miasta na początku.
- **Wpływ SEO:** Google wybiera stronę rotacyjnie albo żadną; rozproszenie sygnałów linków (poradnik `/porady/sprzeciw-od-nakazu-zaplaty` ma 41 linków z treści, strony miejskie po 9–22).
- **Rozwiązanie:** mapa fraz z § 8: hub tematu = fraza ogólna i transakcyjna bez miasta; poradnik = informacyjna długa („jak napisać sprzeciw krok po kroku, wzór, termin”); strona miejska = fraza z miastem i sądem. Title poradników przebudować pod intencję informacyjną, a title stron miejskich zaczynać od frazy lokalnej. **Weryfikacja:** eksport GSC zapytanie×strona (§ 15). Kanibalizację uznaje się za potwierdzoną, gdy jedno zapytanie ma wyświetlenia na ≥2 adresach z rotacją pozycji.

### O-09. E-E-A-T: brak autora i recenzenta z uprawnieniami, deklaracje bez pokrycia, brak cytowania źródeł — **wysoka**

- **Dowód:**
  - `author: Organization "Zespół e-kancelaria.app"` domyślnie w `src/lib/schema.ts:57–60` i jawnie w 15 poradnikach (np. `porady/rozwod-krok-po-kroku/page.tsx:79–82`);
  - brak `Person`, `reviewedBy`, strony autora i widocznego podpisu;
  - `/o-nas` description: „zespół prawników i inżynierów” (`o-nas/page.tsx:23`) — bez żadnej osoby; tymczasem prompt asystenta ma „jawny zakaz mówienia, że sprawą zajmie się specjalista albo zespół” (`audyt-witryny-20260903.md` § 3);
  - „Cytujemy źródła — zawsze” (`o-nas/page.tsx:58`) wobec **0 odsyłaczy zewnętrznych** w `<main>` `/porady/rozwod-krok-po-kroku` i `/porady/alimenty-jak-uzyskac` (pomiar 10.09);
  - `/dla-mediow`: „20+ miast z dedykowanymi stronami” — jest 15; „serwery w UE” — deklaracja otwarta od W-5 (01.09);
  - `/miasta/gdansk`: „Przegrane konsumenta — SR Gdańsk-Śródmieście 56.3%”, „6840 spraw windykacyjnych rocznie”, źródło „GUS BDL, sprawozdania MS, agregacja Danaco Core LexAI (Q1 2026)” — bez odsyłacza do danych;
  - daty: poradniki pokazują „Kwiecień 2026”, a `dateModified` = 04.09.2026 (`DATA_STANU`, wspólne dla wszystkich).
- **Przyczyna:** decyzja o autorze zbiorowym (02.09); brak recenzenta prawnego w procesie treści.
- **Wpływ SEO:** w YMYL (prawo) wytyczne jakości Google stawiają doświadczenie i kompetencje autora oraz wiarygodność witryny na pierwszym miejscu. Treść bez osoby odpowiedzialnej, z deklaracjami bez pokrycia, przegrywa z serwisami kancelarii i wydawnictw prawniczych.
- **Rozwiązanie:** § 11 — recenzent z uprawnieniami (radca lub adwokat), strona `/autorzy/<osoba>` z numerem wpisu, `reviewedBy` i `lastReviewed`, widoczny blok „Sprawdził / stan prawny na”, cytowanie ISAP (ELI) i orzeczeń z sygnaturą. Zdania bez pokrycia usunąć albo osłabić („20+ miast”, „zespół prawników”, „Cytujemy źródła — zawsze”), a statystyki opatrzyć odsyłaczem do danych albo zdjąć.

### O-10. Opinie „klientów” bez pokrycia na stronie głównej — **krytyczna**

- **Adres:** `/` (blok „Zaufanie użytkowników”, H2 „Sprawy, które pomogliśmy wygrać”).
- **Dowód:** `src/data/social-proof.ts:3–33` — 5 wpisów „M.K., Katowice — Nakaz zapłaty · 18 000 zł … Sąd oddalił powództwo”, `stars: 5`; renderowane przez `src/components/landing/SocialProof.tsx:20–60`; widoczne w HTML strony głównej 10.09. W bazie nie ma żadnej opłaconej sprawy produkcyjnej (`audyt-witryny-20260903.md` § 10.1, `prace-20260903.md` § 9.1). Strona nie ma schematu `Review`/`AggregateRating`, więc problem dotyczy treści, nie danych strukturalnych.
- **Przyczyna:** decyzja produktowa odłożona.
- **Wpływ SEO i prawny:** fikcyjne opinie na stronie YMYL to sygnał braku wiarygodności (wytyczne jakości). Według przepisów konsumenckich po nowelizacji Omnibus zamieszczanie nieprawdziwych opinii konsumentów jest praktyką zakazaną (ustawa o przeciwdziałaniu nieuczciwym praktykom rynkowym, art. 7 — **kwalifikację potwierdzić z prawnikiem**). Przy prowadzonej kampanii to ryzyko regulacyjne.
- **Rozwiązanie:** usunąć blok albo zastąpić go faktami sprawdzalnymi (przykład analizy `/przyklad-analizy`, zanonimizowany wynik rzeczywistej sprawy za zgodą klienta). Opinie wprowadzać dopiero z mechanizmem weryfikacji zakupu i informacją o sposobie weryfikacji.

### O-11. Błąd merytoryczny na poradniku alimentacyjnym (próg Funduszu Alimentacyjnego) — **wysoka**

- **Adres:** `/porady/alimenty-jak-uzyskac` (GSC: zeskanowana, niezindeksowana).
- **Dowód:** treść 10.09: „kryterium dochodowe (na 2026 r. 1665 zł netto na osobę w rodzinie …)”. `PROWADZENIE-ekancelaria.md` § 2: „01.10.2026 — próg zmienia się z 1209 na 1665 zł”. Łatka `20260904-prog-alimentacyjny.patch` jest niewdrożona (`00-SPIS.md`).
- **Wpływ SEO:** nieaktualna kwota na stronie YMYL; do 30.09 strona wprowadza w błąd.
- **Rozwiązanie:** wdrożyć łatkę z datą obowiązywania obu progów („do 30.09.2026: 1209 zł; od 01.10.2026: 1665 zł”) i pole „stan prawny na”. Po 01.10 zaktualizować treść i datę.

### O-12. Daty i świeżość: sztuczna data „Ostatnia aktualizacja”, stała `dateModified` — **średnia**

- **Dowód:**
  - strony miasto×temat pokazują „Ostatnia aktualizacja: 7 września 2026” — `new Date()` w chwili renderowania (`[topic]/[miasto]/page.tsx:229`, wyświetlane `:554`);
  - w JSON-LD `datePublished` jest stałe „2026-04-12” dla wszystkich 105 stron (`:215`), a `dateModified` = `DATA_STANU` 2026-09-04 (`:216`);
  - na tej samej stronie widnieją więc dwie różne daty modyfikacji;
  - poradniki: widoczne „Kwiecień 2026”, a `dateModified` 04.09;
  - strony przepisów nie mają daty stanu prawnego (O-04);
  - `<lastmod>` = 2026-09-04 dla 243 adresów (pakiet danych).
- **Wpływ SEO:** Google ignoruje daty, które zmieniają się bez zmiany treści, i traci zaufanie do `dateModified` całej witryny; w YMYL data aktualności jest czynnikiem decyzji użytkownika.
- **Rozwiązanie:** data modyfikacji per strona z historii treści (np. data ostatniego zapisu w gicie pliku treści albo pole `aktualizacja` w danych), ta sama w widoku, JSON-LD i `<lastmod>`; osobno „stan prawny na” i „sprawdzone przez … dnia”.

### O-13. Title i H1: niewykorzystane lub niespójne z intencją — **średnia**

- **Dowód (`strony.json`):**
  - krótkie tytuły stron o potencjale: `/porady/rozwod-krok-po-kroku` 39 znaków („Rozwód krok po kroku”), `/porady/kontrola-drogowa-prawa-kierowcy` 35, `/porady/upadlosc-konsumencka` 39, `/dla-firm` 27, `/kontakt` 26, `/uslugi` 32;
  - rozjazd title↔H1↔URL: `/prawo-pracy/*` title „Odwołanie od wypowiedzenia w X 2026”, H1 „Prawo pracy w X — zwolnienie, mobbing, zaległe wynagrodzenie”; `/porady/windykacja-jak-sie-bronic` title „Wezwanie do zapłaty — czy trzeba płacić”, H1 „Windykacja — jak się bronić skutecznie” (część zmiany jest świadoma, pod zapytania z GSC — `prace-20260903.md` § 8);
  - 20 tytułów 61–65 znaków (`/nakaz-zaplaty/*`, `/prawo-pracy/*`), `/instytucje` 73;
  - H1 strony głównej ma ≈130 znaków; H1 `/dla-mediow` „Kontakt prasowy, dane rynkowe, wypowiedzi eksperckie.” (bez podmiotu); `/miasta` „Wybierz swoje miasto”; `/o-nas` „Prawo dostępne dla każdego”;
  - `/jakie-sprawy` „12 kategorii spraw” wobec `/uslugi` „15 miast, 7 typów spraw” — dwie strony przeglądowe o podobnej roli.
- **Rozwiązanie:** tytuły poradników pod intencję informacyjną (np. „Rozwód krok po kroku 2026 — pozew, opłata 600 zł, czas trwania”); `/prawo-pracy/*` — H1 i title o tej samej frazie („Odwołanie od wypowiedzenia i prawo pracy w X”); H1 strony głównej ≤70 znaków z frazą główną; H1 `/dla-mediow` „e-kancelaria.app dla mediów — kontakt prasowy i dane”; rozstrzygnąć role `/uslugi` i `/jakie-sprawy` (jedna jako hub usług, druga scalona albo `noindex`).

### O-14. Dane strukturalne treści: niepełne i częściowo sprzeczne — **średnia**

- **Dowód:**
  - artykuły: tylko `Legislation` {identifier, name, jurisdiction, legislationDate = data aktu, isPartOf}; brak `url`, `legislationLegalForce` (uchylone art. 480/491 wyglądają jak obowiązujące), `legislationDateVersion`, `BreadcrumbList` (okruszki widoczne są) oraz `WebPage` z `about`/`reviewedBy`;
  - huby `/przepisy` i kodeksów: bez `BreadcrumbList` i `ItemList`;
  - miasto×temat: dwa różne byty `Service` („e-kancelaria.app — Rozwód w Katowicach” oraz „Rozwód w Katowicach — gotowe pismo procesowe”), `Article` na stronie sprzedażowej, `AggregateOffer` 399–1000 PLN, okruszki sprzeczne z widokiem (O-07);
  - poradniki: `Article` z autorem Organization; `FAQPage` obecne i zgodne z widokiem.
- **Wpływ SEO:** brak wyników rozszerzonych, na które strona ma szansę (okruszki), niejednoznaczne encje; `FAQPage` od 2023 r. daje wyniki rozszerzone praktycznie tylko serwisom rządowym i medycznym, więc jego brak na stronach miejskich nie jest stratą.
- **Rozwiązanie:** schematy z § 12 i § 13; jeden `Service` na stronę z `@id`; `BreadcrumbList` zgodny z widokiem; na stronach usług zamiast `Article` użyć `WebPage` + `Service`.

### O-15. Anchory i odsyłacze marnujące wagę; poradniki bez klastra — **średnia**

- **Dowód (anchory z `<main>` 219 stron):**
  - 105× „w wyszukiwarce Danaco LEX” → `/przepisy/szukaj` (Disallow w robots.txt, wymaga konta, noindex);
  - na `/rozwod/*` anchor „Rozwód” bez miasta 16×, na `/nakaz-zaplaty/*` 15× „Sprzeciw od nakazu zapłaty” (okruszki linkujące do samej strony);
  - poradniki bez kategorii są prawie sierotami: `/porady/upadlosc-konsumencka` IN=1, `/porady/kontrola-drogowa-prawa-kierowcy` 2, `/porady/mandat-za-przekroczenie-predkosci` 2, `/porady/reklamacja-konsumenta` 4, `/porady/odszkodowanie-za-wypadek` 4;
  - „Powiązane porady” to lista stała niezależna od tematu (z poradnika o rozwodzie: „Wypowiedzenie umowy o pracę”, „Jak napisać sprzeciw od nakazu zapłaty”);
  - poradnik rozwodowy linkuje do 6 z 15 stron `/rozwod/*` (bez Katowic — strony z listy GSC);
  - `/o-nas` i `/dla-mediow` mają po 1 linku z treści.
- **Rozwiązanie:** zmienić anchor „w wyszukiwarce” na zwykły tekst albo wskazać publiczny hub; okruszki bez linku do samej strony; powiązania poradników tematyczne (ten sam klaster + przepisy + hub); poradnik → hub tematu → wszystkie miasta (zamiast 6 wybranych); poradniki bez tematu dołączyć do nowych klastrów (konsument, ruch drogowy, zadłużenie) albo do hubów `/jakie-sprawy`.

### O-16. Luki w mapie fraz: brak stron pod ważne intencje — **średnia**

- **Dowód:** mapa stron (§ 8). Nie ma stron pod intencje ogólne i transakcyjne bez miasta (huby, O-07), pod warianty „wzór” (sprzeciw, pozew o rozwód, pozew o alimenty, odwołanie od wypowiedzenia), pod sprawy karne (10 artykułów KK, IN=1, brak usługi i poradnika; nawigacja prowadzi „Sprawa karna” tylko do formularza) ani pod KPA (6 artykułów, brak usługi i poradnika o odwołaniu od decyzji).
- **Ograniczenie:** bez danych o wolumenie nie wskazuję priorytetów liczbowo.
- **Rozwiązanie:** zebrać frazy metodą z § 15 i uzupełnić mapę; pierwszeństwo dla klastrów, które mają już usługę (nakaz zapłaty, rozwód, alimenty, prawo pracy, spadki, windykacja).

### O-17. Brak bloków odpowiedzi pod featured snippets i „Podobne pytania” — **średnia**

- **Dowód:** strony przepisów mają 0 H2 i nie mają zdania-definicji ani „w skrócie”; strony miejskie mają FAQ, ale odpowiedzi ogólne są identyczne na 15 stronach (pozycja kanoniczna dla snippetu jest więc niejasna); poradniki mają tabele i listy — to dobry wzorzec.
- **Rozwiązanie:** na przepisie — akapit „W skrócie” (40–60 słów, odpowiedź wprost), lista „kiedy stosuje się”, tabela terminów lub kwot; pytania FAQ ogólne tylko na hubie, a na stronie miejskiej pytania lokalne.

### O-18. Strona `/miasta/gdansk` i `/dla-mediow` — ustalenia indywidualne — **niska**

- `/miasta/gdansk` (GSC „wykryta”, 1941 słów, unikalność wśród `/miasta/*` wysoka — Jaccard mediana 0,05): treść dobra, ale z tezami liczbowymi bez odsyłacza (O-09) i bez linków do 7 stron tematycznych w Gdańsku z treści (w `<main>` tylko `/rozwod/gdansk` i `/alimenty/gdansk`). Rekomendacja: sekcja „Sprawy w Gdańsku” z 7 odsyłaczami, źródła danych jako odsyłacze.
- `/dla-mediow` (GSC „wykryta”, 650 słów, 1 link z treści): strona pomocnicza dla PR z niskim potencjałem organicznym. Rekomendacja: poprawić H1 i fakty („15 miast”), dodać osoby kontaktowe z nazwiskiem (E-E-A-T), nie zabiegać o indeksację priorytetowo.

### O-19. Huby kodeksów i `/przepisy`: cienkie strony z listą numerów — **niska**

- **Dowód:** `/przepisy` 285 słów, huby kodeksów 103–196 słów (`strony.json`), jedna H2 „Wybrane artykuły”, lista „Art. N — Kodeks …”.
- **Rozwiązanie:** zob. O-05 i § 12 (hub kodeksu).

---

## 6. Typy stron: błędy, utracony potencjał, rekomendacja

| Typ (liczba) | Najważniejsze błędy | Utracony potencjał | Rekomendacja rozwoju |
|---|---|---|---|
| Strona główna (1) | H1 ≈130 znaków; fikcyjne opinie (O-10); 38 nagłówków H2/H3 | zaufanie YMYL; fraza główna „pomoc prawna online” rozmyta w H1 | H1 ≤70 znaków, zdjęcie opinii, blok „Kto sprawdza treści” z osobą |
| Hub `/przepisy` (1) | description obiecuje orzecznictwo; linki do 6 zbiorów noindex | ruch „baza przepisów / kodeksy online” | uczciwy opis, spis kodeksów z opisem, wejście do tematów |
| Hub kodeksu (6) | 103–196 słów, anchory bez tematów, brak ItemList/Breadcrumb | zapytania „kodeks pracy art. …” jako wejście do artykułów | § 12 (hub kodeksu) |
| Artykuł przepisu (66) | O-01 – O-05, O-14, O-17 | zapytania o konkretny artykuł z objaśnieniem („art 286 kk oszustwo”, „art 52 kp”) — dziś w ogóle poza indeksem | szablon § 12, indeks partiami |
| Miasto×temat (105) | O-06, O-07, O-12, O-14; tytuły >60 (20) | frazy lokalne „rozwód Katowice”, „sprzeciw od nakazu zapłaty Warszawa” | szablon § 13, huby tematów, unikalność ≥60% |
| Hub tematu (0 — 404) | brak | frazy ogólne i transakcyjne bez miasta | 7 hubów (O-07) |
| Hub miejski `/miasta/*` (15) | tezy liczbowe bez źródła; słabe linki do 7 tematów | „prawnik online X”, „pomoc prawna X” | sekcja 7 spraw, źródła, sąd i instytucje |
| Poradnik (15) | autor Organization, 0 źródeł zewn., stała lista powiązań, 5 prawie-sierot, błąd progu (O-11) | frazy informacyjne o wysokiej intencji („jak napisać sprzeciw”, „ile trwa rozwód”) | recenzent, źródła, przepisy w treści jako linki, klastry |
| Precedensy (4 + hub) | IN=1 każdy; sporna sygnatura III CZP 45/19 (do weryfikacji) | zapytania o sygnaturę | weryfikacja sygnatur, linki z przepisów i poradników |
| Strony firmowe i prawne (≈25) | 1 link z treści do `/o-nas`; brak osób | E-E-A-T witryny | `/o-nas` z osobami, `/redakcja` z procesem weryfikacji |

---

## 7. Adresy z listy GSC — ocena indywidualna i grupowa

### 7.1. Błędy wspólne 66 stron artykułów przepisów

Dotyczą każdej strony artykułu:

- O-01 — treść cienka;
- O-03 — title, H1 i description bez tematu;
- O-05 — brak linków wychodzących, 45 stron z 1 linkiem wchodzącym;
- O-12 — brak daty stanu prawnego;
- O-14 — `Legislation` bez `url` i statusu mocy, brak BreadcrumbList;
- O-17 — brak bloku odpowiedzi.

W tabelach poniżej: „Słowa” = słowa tekstu przepisu; „IN” = linki wchodzące z treści (`strony.json`).

**Utracony potencjał i rekomendacja wspólna:** po przebudowie (§ 12) każda strona może odpowiadać na zapytanie „art. N skrót + temat” i zasilać klaster usługi. Priorytet 1 mają artykuły z IN=16, bo są już w klastrach usług.

#### Kodeks cywilny — hub `/przepisy/kodeks-cywilny` (196 słów, IN 23)

| Art. | Temat z bazy | Słowa | IN | Uwagi indywidualne |
|---|---|---|---|---|
| 5 | Nadużycie prawa podmiotowego | 37 | 1 | title 60 znaków z dopiskiem, niespójny z resztą KC |
| 6 | Ciężar dowodu | 13 | 1 | tekst 13 słów; title 60 z dopiskiem |
| 60 | Forma oświadczenia woli | 39 | 1 | — |
| 65 | Wykładnia oświadczenia woli | 46 | 1 | — |
| 118 | Terminy przedawnienia roszczeń | 46 | 16 | priorytet 1 (windykacja); dodać przykłady wyliczenia terminu |
| 123 | Przerwanie biegu przedawnienia | 55 | 16 | tekst zawiera jednostkę „(uchylony)”; priorytet 1 |
| 124 | Skutki przerwania przedawnienia | 49 | 1 | powiązać z 118 i 123 |
| 353 | Istota zobowiązania | 28 | 1 | — |
| 354 | Sposób wykonania zobowiązania | 48 | 1 | — |
| 384 | Wzorzec umowy, ochrona konsumenta | 119 | 1 | zawiera „(uchylony)”; powiązać z `/porady/analiza-umowy-online` |
| 385 | Sprzeczność umowy z wzorcem | 52 | 1 | jw.; klauzule abuzywne (precedens frankowy) |
| 405 | Bezpodstawne wzbogacenie | 27 | 1 | — |
| 415 | Odpowiedzialność ex delicto | 12 | 1 | 12 słów; powiązać z `/porady/odszkodowanie-za-wypadek` |
| 471 | Odpowiedzialność kontraktowa | 28 | 1 | — |
| 509 | Przelew wierzytelności | 43 | 16 | priorytet 1 (windykacja, cesja) |
| 535 | Umowa sprzedaży | 28 | 1 | zawiera „(uchylony)” |
| 647 | Umowa o roboty budowlane | 55 | 1 | — |
| 659 | Umowa najmu | 39 | 1 | powiązać z kaucją, najmem |
| 710 | Umowa użyczenia | 22 | 1 | — |
| 888 | Umowa darowizny | 20 | 16 | zawiera „(uchylony)”; priorytet 1 (spadki) |
| 922 | Spadek | 103 | 16 | **literówka „Elemety” (O-04)**; priorytet 1 |
| 991 | Zachowek | 110 | 16 | priorytet 1; dodać wyliczenie zachowku (tabela) |

#### Kodeks postępowania cywilnego — hub (153 słowa, IN 13)

| Art. | Temat | Słowa | IN | Uwagi |
|---|---|---|---|---|
| 126 | Wymogi formalne pisma procesowego | 407 | 16 | priorytet 1 (pisma procesowe) |
| 187 | Wymogi formalne pozwu | 172 | 16 | priorytet 1 |
| 232 | Obowiązek wskazywania dowodów | 20 | 16 | 20 słów; priorytet 1 |
| 339 | Wyrok zaoczny | 61 | 1 | brak powiązania ze sprzeciwem od wyroku zaocznego |
| 455 | Niestawiennictwo strony (sprawy rodzinne) | 10 | 1 | 10 słów |
| **480** | **Uchylony** | **1** | **16** | **O-02: usunąć z indeksu i z linkowania** |
| **491** | **Uchylony** | **1** | 1 | **O-02** |
| 499 | Przesłanki odmowy wydania nakazu | 44 | 16 | priorytet 1; w tekście „art. 480¹” bez linku |
| 505 | Postępowanie upominawcze | 61 | 16 | priorytet 1 |
| 758 | Właściwość w egzekucji | 13 | 1 | 13 słów |
| 777 | Tytuły egzekucyjne | 361 | 1 | powiązać z `/porady/egzekucja-komornicza-w-pigulce` |
| 840 | Powództwo przeciwegzekucyjne | 175 | 1 | jw. |

#### Kodeks karny — hub (119 słów, IN 11)

Wspólne: **brak usługi i poradnika karnego**; wszystkie artykuły mają IN=1 i title z dopiskiem (58–60 znaków).

| Art. | Temat | Słowa | IN | Uwagi |
|---|---|---|---|---|
| 1 | Warunki odpowiedzialności karnej | 50 | 1 | — |
| 9 | Umyślność i nieumyślność | 83 | 1 | — |
| 115 | Słowniczek | 1365 | 1 | jedyna długa strona; potrzebny spis paragrafów z kotwicami |
| 148 | Zabójstwo | 161 | 1 | — |
| 156 | Ciężki uszczerbek | 113 | 1 | powiązać z 157 |
| 157 | Średni i lekki uszczerbek | 136 | 1 | — |
| 190 | Groźba karalna | 49 | 1 | — |
| 207 | Znęcanie się | 116 | 1 | powiązać z rozwodem (wina) i alimentami |
| 278 | Kradzież | 132 | 1 | — |
| 286 | Oszustwo | 97 | 1 | — |

#### Kodeks pracy — hub (118 słów, IN 10)

| Art. | Temat | Słowa | IN | Uwagi |
|---|---|---|---|---|
| 18³ᵃ (`art-183a`) | Zakaz dyskryminacji | 536 | 1 | **title i URL „183a” (O-04)** |
| 30 | Rozwiązanie umowy o pracę | 186 | 16 | priorytet 1 |
| 36 | Okresy wypowiedzenia | 205 | 16 | **„art. 231” zamiast 23¹ (O-04)**; tabela okresów |
| 45 | Bezprawne wypowiedzenie | 194 | 1 | **„art. 411” zamiast 41¹** |
| 52 | Zwolnienie dyscyplinarne | 142 | 16 | priorytet 1 |
| 55 | Rozwiązanie przez pracownika | 172 | 1 | — |
| 94 | Obowiązki pracodawcy | 349 | 1 | **„art. 291” zamiast 29¹** |
| 151 | Nadgodziny | 258 | 1 | **„art. 1511” zamiast 151¹** |
| 264 | Terminy odwołań do sądu pracy | 85 | 1 | **kluczowy dla `/prawo-pracy/*` (21 dni), a niepodlinkowany** |

#### Kodeks rodzinny i opiekuńczy — hub (117 słów, IN 8)

Wspólne: tytuły 60–61 znaków.

| Art. | Temat | Słowa | IN | Uwagi |
|---|---|---|---|---|
| 23 | Równe prawa małżonków | 29 | 16 | priorytet 1 |
| 27 | Zaspokajanie potrzeb rodziny | 49 | 1 | powiązać z alimentami w trakcie małżeństwa |
| 56 | Rozwód | 97 | 16 | priorytet 1; cytowany w poradniku, ale niepodlinkowany |
| 58 | Wyrok rozwodowy | 298 | 16 | priorytet 1 |
| 133 | Alimenty na dziecko | 84 | 16 | priorytet 1 |
| 135 | Zakres alimentów | 230 | 16 | priorytet 1 |
| 138 | Zmiana alimentów | 13 | 16 | 13 słów; priorytet 1 |

#### Kodeks postępowania administracyjnego — hub (103 słowa, IN 7)

Wspólne: title 64–66 znaków; brak usługi i poradnika o odwołaniu od decyzji.

| Art. | Temat | Słowa | IN | Uwagi |
|---|---|---|---|---|
| 7 | Zasada prawdy obiektywnej | 38 | 1 | — |
| 10 | Czynny udział stron | 93 | 1 | — |
| 35 | Terminy załatwiania spraw | 215 | 1 | tabela terminów |
| 104 | Decyzje | 39 | 1 | — |
| 127 | Odwołanie od decyzji | 103 | 1 | wzór odwołania jako usługa |
| 129 | Tryb wnoszenia odwołania | 52 | 1 | 14 dni — kandydat na snippet |

### 7.2. Pozostałe adresy z listy GSC

| Adres (stan GSC) | Title (znaki) / H1 | Słowa / IN z treści | Błędy | Utracony potencjał | Rekomendacja |
|---|---|---|---|---|---|
| `/przepisy` (wykryta) | 50 / „Baza przepisów prawa polskiego” | 285 / 178 | O-05 (description, linki noindex), O-19 | wejście do strefy | poprawić opis, spis tematów |
| `/dla-mediow` (wykryta) | 36 / H1 bez podmiotu | 650 / 1 | O-13, O-18, „20+ miast” | niski | poprawić fakty i H1; niski priorytet |
| `/miasta/gdansk` (wykryta) | 45 / „Pomoc prawna w Gdańsku” | 1941 / 14 | O-09 (statystyki bez źródła), O-18 | „prawnik online Gdańsk” | sekcja 7 spraw, źródła, osoba |
| `/rozwod/katowice` (zeskanowana) | 51 / „Rozwód w Katowicach — …” | 1128 / 12 | O-06 (własne 28%), O-07, O-12 | „rozwód Katowice”, „Sąd Okręgowy Katowice rozwód” | § 13; podlinkować z poradnika i huba |
| `/rozwod/wroclaw` (zeskanowana) | 51 | 1103 / 13 | O-06 (własne 40% — najwyższe w temacie), O-07 | „rozwód Wrocław” | § 13 |
| `/prawo-pracy/warszawa` (zeskanowana) | **62** / H1 niespójny z title | 1093 / 15 | O-06 (35%), O-13, brak linku do art. 264 KP | „odwołanie od wypowiedzenia Warszawa”, „sąd pracy Warszawa” | ujednolicić frazę; wydziały pracy SR w Warszawie |
| `/spadki/poznan` (zeskanowana) | 50 | 1061 / 16 | O-06 (34%) | „sprawa spadkowa Poznań”, „notariusz czy sąd” | § 13 |
| `/windykacja/gdynia` (zeskanowana) | 54 | 1072 / 11 | O-06 (30%), IN najniższe z listy | „windykacja Gdynia” | § 13 |
| `/porady/alimenty-jak-uzyskac` (zeskanowana) | 54 | 1793 / 32 | **O-11 (próg)**, O-09, 0 źródeł zewn., brak linków do art. 133/135/138 KRO | „jak uzyskać alimenty”, „fundusz alimentacyjny próg” | poprawić próg; recenzent; linki do przepisów |
| `/porady/rozwod-krok-po-kroku` (zeskanowana) | **39** | 1758 / 34 | O-08, O-09, O-13, O-15 (6 z 15 miast, stałe powiązania) | „rozwód krok po kroku”, „ile trwa rozwód”, „pozew o rozwód wzór” | title 55–60 znaków; recenzent; hub `/rozwod` |
| `/` (kontrolny) | 57 / H1 ≈130 zn. | 2144 / 233 | O-10, O-13 | zaufanie | zdjąć opinie, skrócić H1 |
| `/miasta` (kontrolny) | 55 / „Wybierz swoje miasto” | 202 / 16 | cienka | „pomoc prawna online miasta” | H1 z frazą, krótkie opisy miast |
| `/porady` (kontrolny) | 39 | 1028 / 16 | brak klastrów tematycznych | wejście do klastrów | grupowanie wg tematów |
| `/rozwod` (kontrolny) | **404** | — | O-07 | fraza ogólna „rozwód / pozew o rozwód” | hub tematu |
| `/cennik` (kontrolny) | 57 | 1630 / 9 | brak `Offer` w JSON-LD cennika | wynik rozszerzony ceny | `Offer` per pakiet (spójny z `plans.ts`) |

---

## 8. Keyword mapping

Nie przypisuję wolumenów (brak danych — § 3). Frazy to formy pochodzące z intencji, z tekstu stron i z `topics.ts > keywords`. **Każda fraza ma jedną stronę docelową.**

| Typ strony | Wzorzec URL | Fraza główna (intencja) | Frazy wspierające | Nie celować w |
|---|---|---|---|---|
| Strona główna | `/` | pomoc prawna online, prawnik online (nawigacyjna i transakcyjna, ogólna) | analiza pisma sądowego online, pismo procesowe online | frazy tematyczne (rozwód, alimenty) — oddać hubom |
| Hub tematu (nowy) | `/rozwod` | pozew o rozwód; rozwód online (transakcyjna) | ile kosztuje rozwód, rozwód bez orzekania o winie, sąd właściwy w sprawie rozwodu | „krok po kroku”, „wzór” (poradnik) |
| Poradnik | `/porady/rozwod-krok-po-kroku` | rozwód krok po kroku; jak wygląda rozwód (informacyjna) | ile trwa rozwód, rozwód a dzieci, pierwsza rozprawa rozwodowa | „pozew o rozwód [miasto]” |
| Miasto×temat | `/rozwod/katowice` | rozwód Katowice; pozew o rozwód Katowice (lokalna) | Sąd Okręgowy w Katowicach wydział rodzinny, mediacja rozwodowa Katowice | fraza ogólna bez miasta |
| Hub miejski | `/miasta/katowice` | pomoc prawna Katowice; prawnik online Katowice | sądy w Katowicach, sprawy w Katowicach | frazy tematyczne z miastem (oddać stronom tematu) |
| Artykuł przepisu | `/przepisy/kodeks-cywilny/art-118` | art. 118 KC; art 118 kc przedawnienie (nawigacyjna i informacyjna) | termin przedawnienia roszczeń, przedawnienie długu 3 lata | „przedawnienie długu co zrobić” (poradnik windykacji) |
| Hub kodeksu | `/przepisy/kodeks-pracy` | kodeks pracy (tekst, spis) | kodeks pracy wypowiedzenie artykuły | — |
| Precedens | `/precedensy/<slug>` | sygnatura + teza | — | frazy ogólne |

**Przypisanie istniejących klastrów:**

| Klaster | Hub (do zbudowania) | Poradnik | Strony miejskie | Przepisy | Precedensy |
|---|---|---|---|---|---|
| Rozwód | `/rozwod` | `rozwod-krok-po-kroku` | `/rozwod/*` (15) | KRO 23, 56, 58; KK 207 | `rozwod-bez-orzekania-o-winie-linia-orzecznicza` |
| Alimenty | `/alimenty` | `alimenty-jak-uzyskac` | `/alimenty/*` | KRO 27, 133, 135, 138 | — |
| Nakaz zapłaty | `/nakaz-zaplaty` | `sprzeciw-od-nakazu-zaplaty`, `e-sad-elektroniczny-nakaz-zaplaty` | `/nakaz-zaplaty/*` | KPC 499, 505 (+ właściwy przepis o sprzeciwie zamiast 480) | — |
| Windykacja i egzekucja | `/windykacja` | `windykacja-jak-sie-bronic`, `wezwanie-do-zaplaty-parking-market`, `egzekucja-komornicza-w-pigulce` | `/windykacja/*` | KC 118, 123, 124, 509; KPC 758, 777, 840 | III CZP 45/19 (do weryfikacji) |
| Prawo pracy | `/prawo-pracy` | `wypowiedzenie-umowy-o-prace` | `/prawo-pracy/*` | KP 18³ᵃ, 30, 36, 45, 52, 55, 94, 151, **264** | — |
| Spadki | `/spadki` | `sprawa-spadkowa-polsko-niemiecka-2026` (+ brak poradnika ogólnego) | `/spadki/*` | KC 888, 922, 991 | — |
| Pisma procesowe | `/pisma-procesowe` | `analiza-umowy-online` (luźno) | `/pisma-procesowe/*` | KPC 126, 187, 232, 339 | — |
| Karne (brak) | — | — | — | KK (10) | — |
| Administracja (brak) | — | — | — | KPA (6) | — |
| Konsument (luźne) | — | `reklamacja-konsumenta`, `analiza-umowy-online` | — | KC 384, 385, 535 | frankowy |

---

## 9. Kanibalizacja

| Fraza (intencja) | Strony celujące (title / H1) | Ocena | Rozstrzygnięcie |
|---|---|---|---|
| sprzeciw od nakazu zapłaty | `/porady/sprzeciw-od-nakazu-zaplaty` „Sprzeciw od nakazu zapłaty 2026”; 15× `/nakaz-zaplaty/*` „Sprzeciw od nakazu zapłaty w X 2026”; `/porady/e-sad-…`; `/przepisy/kpc/art-505` | **wysokie ryzyko** — prawie identyczny początek tytułu | poradnik: „Jak napisać sprzeciw od nakazu zapłaty — wzór, termin 14 dni”; hub `/nakaz-zaplaty`: fraza ogólna transakcyjna; miasto: „Nakaz zapłaty [miasto] — sprzeciw do Sądu Rejonowego …” |
| windykacja jak się bronić | poradnik H1 „Windykacja — jak się bronić skutecznie”; 15× title „Windykacja w X — jak się bronić” | **wysokie** | poradnik: fraza informacyjna (wezwanie, przedawnienie, firmy windykacyjne — zgodnie z danymi GSC z 03.09); miasta: lokalna |
| pozew o rozwód / rozwód | `/` (H1 zawiera „rozwód”); poradnik „Rozwód krok po kroku”; 15× „Pozew o rozwód w X 2026”; `/miasta/*` (opis hero „Rozwód, alimenty…”) | **średnie** — brak strony pod frazę ogólną | hub `/rozwod` przejmuje frazę ogólną |
| pozew o alimenty | poradnik „Alimenty — jak uzyskać i egzekwować”; 15× „Pozew o alimenty w X 2026” | średnie | hub `/alimenty` |
| wypowiedzenie / odwołanie od wypowiedzenia | poradnik „Wypowiedzenie umowy o pracę — Twoje prawa”; 15× „Odwołanie od wypowiedzenia w X 2026” | średnie (różne warianty) | poradnik = prawa pracownika; miasto = odwołanie do sądu pracy w X |
| sprawa spadkowa | 15× „Sprawa spadkowa w X 2026”; poradnik polsko-niemiecki | niskie | hub `/spadki` + poradnik ogólny |
| strony tematu między miastami | 15 stron tematu dzielą 53–58% treści | **wysokie** (duplikacja wewnętrzna) | O-06 |

**Pomiar treści:** Jaccard poradnik↔strony miejskie tego tematu mediana 0,005–0,011 (maksimum 0,014). Kanibalizacja nie wynika z kopiowania tekstu, tylko z celowania title i H1. **Potwierdzenie** wymaga danych z GSC (§ 15).

---

## 10. Linkowanie wewnętrzne i anchory

**Graf (`strony.json`, linki z `<main>`):**

| Segment | Stron | IN z treści: min / mediana / max |
|---|---|---|
| 0 (firmowe) | 29 | 1 / 2 / 233 |
| 1 (poradniki) | 16 | 1 / 16 / 41 |
| 2 (miasta, precedensy) | 20 | 1 / 14 / 18 |
| 3 (miasto×temat) | 105 | 9 / 13 / 22 |
| 4 (przepisy) | 73 | **1 / 1 / 178** |

Źródła linków do segmentu 3: 1155 z samego segmentu 3, 168 z segmentu 0 (strona główna, `/uslugi`), 105 z segmentu 2, **tylko 62 z poradników**.

**Anchory** (219 stron, tekst `<a>` w `<main>`):

| Cel | Najczęstsze anchory | Uwagi |
|---|---|---|
| `/rozwod/*` (203) | „Rozwód w Łodzi” 17, **„Rozwód” 16**, „Rozwód w Poznaniu” 14 | „Rozwód” = okruszek linkujący do samej strony |
| `/nakaz-zaplaty/*` (212) | „Nakaz zapłaty w Łodzi” 18, **„Sprzeciw od nakazu zapłaty” 15** | jw. |
| `/przepisy/*/art-*` (381) | „Art. 126 — Kodeks postępowania cywilnego wymogi formalne pisma procesowego” 15… | dobre, opisowe; **„Art. 480 … sprzeciw od nakazu zapłaty” 15 (O-02)** |
| `/przepisy/szukaj` | **„w wyszukiwarce Danaco LEX” 105** | cel zablokowany w robots.txt i wymaga konta |
| `/porady/rozwod-krok-po-kroku` (34) | „Rozwód krok po kroku — prawo i procedura” 30 | dobre |
| `/miasta/*` (243) | „pełen przegląd pomocy prawnej w X” ok. 7 na miasto, nazwy miast | dobre |
| `/zgloszenie` (222) | „Rozpocznij — od 399 zł” 105, „Zamów analizę — od 149 zł” 67 | CTA; dwie ceny „od” na różnych typach stron (399 i 149) — ujednolicić przekaz |

**Zasady docelowe:**

- każda strona treści linkuje w górę (hub), w bok (2–4 strony klastra) i w dół (przepisy, miasta);
- anchory opisowe z frazą strony docelowej, bez linków do samej strony;
- bez linków z treści do adresów `noindex` lub zablokowanych;
- poradnik → hub → wszystkie miasta (nie wybrane 6);
- przepis → poradnik i hub tematu.

---

## 11. E-E-A-T w kontekście YMYL

| Wymiar | Stan (dowód) | Luka | Działanie |
|---|---|---|---|
| **Experience** | brak opisów realnych spraw; opinie fikcyjne (O-10); `/przyklad-analizy` istnieje (932 słowa) | brak dowodu praktyki | zanonimizowane studia przypadków za zgodą, przykład analizy linkowany z usług |
| **Expertise** | autor „Zespół e-kancelaria.app” (Organization) na 15 poradnikach, 105 stronach miejskich i 4 precedensach; brak osoby z uprawnieniami; treści miejskie „do weryfikacji prawnika” (86 par) | brak kompetencji potwierdzonych osobą | recenzent (radca prawny lub adwokat) z numerem wpisu na listę OIRP/ORA, `Person` + `reviewedBy`, strona `/autorzy/<osoba>`, `sameAs` do profilu w samorządzie |
| **Authoritativeness** | Organization z KRS, REGON, NIP (dobrze); brak wzmianek zewnętrznych w pakiecie | nieoceniona (brak danych off-page) | § 15 — eksport linków; strona `/dla-mediow` z osobami kontaktowymi |
| **Trustworthiness** | zastrzeżenie YMYL na poradnikach i stronach miejskich (dobrze); „Cytujemy źródła — zawsze” przy 0 źródłach; „zespół prawników”; „20+ miast”; statystyki bez źródła; błędny próg alimentacyjny; uchylony przepis w linkowaniu | deklaracje bez pokrycia | usunąć albo udowodnić każdą deklarację; źródła ISAP (ELI) i orzeczenia z sygnaturą przy każdym twierdzeniu; data „stan prawny na” |
| **Proces redakcyjny** | brak strony opisującej proces | Google i użytkownik nie wiedzą, kto i jak sprawdza | strona `/redakcja` (kto pisze, kto recenzuje, jak często, zgłaszanie błędów), link ze stopki i z każdego poradnika |
| **AI** | treści i analizy tworzone z udziałem AI (`/o-nas`, `/jak-to-dziala`) | brak jawnej informacji o udziale AI w treściach redakcyjnych | informacja „tekst przygotowany z pomocą narzędzi AI, sprawdzony przez [osoba] dnia …” — spójna z przekazem produktu |

**Minimalny standard strony YMYL:**

1. podpis autora lub recenzenta z uprawnieniami i datą recenzji;
2. „Stan prawny na dd.mm.rrrr”;
3. „Podstawa prawna” z odsyłaczami (wewnętrznymi do `/przepisy` i zewnętrznymi do ISAP);
4. orzecznictwo z sygnaturą i odsyłaczem do źródła (SN, portal orzeczeń);
5. zastrzeżenie;
6. ścieżka zgłoszenia błędu.

---

## 12. Wzorzec docelowy: strona artykułu przepisu

**Cel:** strona, której nie da się zastąpić ISAP — tekst ustawy staje się jedną z sekcji, nie całością. Docelowo **700–1500 słów, z czego ≥70% treści własnej** (objaśnienie, przykłady, orzecznictwo, FAQ). Wyjątek: długie przepisy definicyjne (art. 115 KK) — spis paragrafów z kotwicami i objaśnienie wybranych pojęć.

| # | Sekcja | Treść | Długość | Uwagi |
|---|---|---|---|---|
| 0 | Okruszki | Start › Przepisy › Kodeks cywilny › Art. 118 KC | — | zgodne z `BreadcrumbList` |
| 1 | H1 | „Art. 118 Kodeksu cywilnego — terminy przedawnienia roszczeń” | ≤70 zn. | temat z `art.tytul` (po korekcie literówek) |
| 2 | Metryka i data | stan prawny: tekst jednolity Dz.U. …, wersja obowiązująca od …, sprawdzone przez [osoba] dnia … | 1–2 wiersze | status: obowiązuje / uchylony |
| 3 | **W skrócie** | odpowiedź wprost na „co mówi art. 118 KC” | 40–60 słów | kandydat na featured snippet |
| 4 | H2 „Treść przepisu” | pełne brzmienie, paragrafy jako lista, odesłania jako linki | — | indeksy górne poprawne |
| 5 | H2 „Objaśnienie” | co reguluje, pojęcia, do kogo się stosuje | 250–500 słów | autor lub recenzent z uprawnieniami |
| 6 | H2 „W praktyce” | 2–3 przykłady (np. wyliczenie końca terminu), tabela terminów lub kwot | 150–300 słów | tabela = snippet |
| 7 | H2 „Orzecznictwo” | 3–5 orzeczeń z bazy: sygnatura, sąd, data, teza w 1–2 zdaniach, link do źródła | 150–300 słów | przewaga nad ISAP; baza ma 3,1 mln orzeczeń |
| 8 | H2 „Najczęstsze pytania” | 3–5 pytań z intencji („czy przedawniony dług trzeba spłacić”) | 150–300 słów | `FAQPage` opcjonalnie |
| 9 | H2 „Powiązane przepisy” | 3–6: z tego samego rozdziału i z odesłań | lista | anchor „Art. 123 KC — przerwanie biegu przedawnienia” |
| 10 | H2 „Kiedy ten przepis dotyczy Twojej sprawy” | 1–3 odsyłacze do hubu tematu, poradnika i usługi | krótki akapit | kontekstowe, nie tylko CTA |
| 11 | CTA | „Masz sprawę na tle art. 118 KC? Analiza z orzecznictwem od 149 zł” | — | istniejące |
| 12 | Zastrzeżenie i źródła | ISAP (ELI), baza Danaco LEX, zgłoś błąd | — | — |

**Metadane:**

- title: `Art. 118 KC — terminy przedawnienia roszczeń | objaśnienie` (≤60 znaków; marka tylko wtedy, gdy się mieści);
- description: `Art. 118 KC: przedawnienie 6 lat, 3 lata dla świadczeń okresowych i działalności gospodarczej, koniec roku kalendarzowego. Objaśnienie, przykłady, orzecznictwo SN.` (≈150 znaków; treść z sekcji „W skrócie”, zweryfikowana).

**Schema (JSON-LD, jeden graf):**

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {"@type": "WebPage", "@id": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-118#strona",
     "url": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-118",
     "name": "Art. 118 KC — terminy przedawnienia roszczeń",
     "inLanguage": "pl", "dateModified": "<data zmiany treści>", "lastReviewed": "<data recenzji>",
     "reviewedBy": {"@id": "https://e-kancelaria.app/autorzy/<osoba>#osoba"},
     "about": {"@id": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-118#przepis"},
     "breadcrumb": {"@id": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-118#okruszki"},
     "publisher": {"@id": "https://e-kancelaria.app/#organizacja"}},
    {"@type": "Legislation", "@id": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-118#przepis",
     "legislationIdentifier": "Kodeks cywilny art. 118", "name": "Terminy przedawnienia roszczeń",
     "legislationJurisdiction": "PL", "legislationLegalForce": "https://schema.org/InForce",
     "legislationDateVersion": "<data wersji>", "inLanguage": "pl",
     "isPartOf": {"@type": "Legislation", "name": "Kodeks cywilny", "legislationIdentifier": "KC"},
     "sameAs": "<adres ELI/ISAP tekstu jednolitego>"},
    {"@type": "BreadcrumbList", "@id": "https://e-kancelaria.app/przepisy/kodeks-cywilny/art-118#okruszki",
     "itemListElement": ["… Start, Przepisy, Kodeks cywilny, Art. 118 KC …"]},
    {"@type": "Person", "@id": "https://e-kancelaria.app/autorzy/<osoba>#osoba",
     "name": "<imię i nazwisko>", "jobTitle": "radca prawny", "url": "https://e-kancelaria.app/autorzy/<osoba>"}
  ]
}
```

Dla jednostki uchylonej: `legislationLegalForce: NotInForce`, strona `noindex, follow`, informacja o przepisie zastępującym.

**Hub kodeksu:** H1 „Kodeks pracy — tekst i objaśnienia wybranych artykułów”, wstęp 300–500 słów, spis wg działów z tematami, sekcja „Najczęściej czytane”, powiązane huby tematów, `CollectionPage` + `ItemList` + `BreadcrumbList`.

**Wdrażanie:** partiami po 10–20 artykułów, zaczynając od 21 z IN=16. Pozostałe `noindex, follow` do czasu uzupełnienia. Po każdej partii obserwacja w GSC przez 2–3 tygodnie (zgodnie z bramką z `przepisy.ts:1–3`).

---

## 13. Wzorzec docelowy: strona miasto×temat (i hub tematu)

**Zasada podziału:** wszystko, co nie różni się między miastami (procedura, koszty ustawowe, ogólne FAQ, kroki), idzie **na hub tematu** `/rozwod`. Strona miejska zawiera tylko to, co lokalne, i linkuje do huba po resztę. **Cel: ≥60% treści własnej po normalizacji nazw miast (≥600 słów), podobieństwo Jaccard do innych stron tematu ≤0,25.**

**Hub tematu `/rozwod`:**

- H1 „Pozew o rozwód — procedura, koszty, sąd właściwy”;
- 1200–2000 słów: przesłanki (art. 56 KRO), wina czy bez, koszty (600 zł, zwrot połowy), terminy, dzieci, alimenty, podział majątku;
- tabela kosztów, FAQ ogólne (tylko tutaj), przepisy, poradnik, precedensy, **mapa 15 miast** z krótkim opisem sądu;
- recenzent i stan prawny.

**Strona miejska `/rozwod/katowice`:**

| # | Sekcja | Treść (lokalna) | Długość |
|---|---|---|---|
| 0 | Okruszki | Start › Rozwód (`/rozwod`) › Rozwód w Katowicach | — |
| 1 | H1 | „Rozwód w Katowicach — pozew do Sądu Okręgowego w Katowicach” | ≤70 zn. |
| 2 | W skrócie | gdzie złożyć, ile kosztuje, ile trwa w tym sądzie — z odsyłaczem do huba po szczegóły | 60–80 słów |
| 3 | H2 „Który sąd w Katowicach rozpozna sprawę” | wydziały rodzinne SO, właściwość (ostatnie wspólne miejsce zamieszkania), adres, biuro podawcze, godziny, e-Biuro Podawcze, dojazd; źródło: strona sądu (link) | 150–250 słów |
| 4 | H2 „Jak złożyć pozew w Katowicach” | osobiście, pocztą, elektronicznie — lokalne szczegóły, opłata i numer rachunku sądu (link do sądu) | 100–200 słów |
| 5 | H2 „Mediacja, pomoc i instytucje w Katowicach” | mediatorzy przy SO, OPS/PCPR, punkty nieodpłatnej pomocy prawnej (link do BIP powiatu), OZSS | 150–250 słów |
| 6 | H2 „Typowe sprawy w Katowicach” | przykłady z `cityProfiles` po recenzji prawnika (np. dochody z górnictwa a alimenty przy rozwodzie) | 150–300 słów |
| 7 | H2 „Pytania mieszkańców Katowic” | 3–5 pytań lokalnych (tylko lokalne; ogólne na hubie) | 200–300 słów |
| 8 | H2 „Przepisy i poradniki” | art. 56, 58 KRO, poradnik, hub | lista |
| 9 | CTA | istniejące | — |
| 10 | Rozwód w pobliskich miastach / inne sprawy w Katowicach | istniejące bloki | — |
| 11 | Recenzja i data | „Sprawdził: [osoba], stan na …” (bez `new Date()`) | — |

**Usunąć ze strony miejskiej:** 6 kroków ogólnych, tabelę kosztów i akapit „Koszty są stałe dla całej Polski” (przenieść na hub; na stronie miejskiej zostaje 1 zdanie z linkiem), 3 FAQ ogólne, „Ostatnia aktualizacja: {today}”.

**Metadane:**

- title: `Rozwód w Katowicach — pozew do SO Katowice | e-kancelaria.app` (≤60 znaków; przy dłuższych nazwach bez marki);
- description z sądem i lokalnym szczegółem;
- rok („2026”) tylko wtedy, gdy strona ma treść zależną od roku.

**Schema:** `WebPage` (`reviewedBy`, `dateModified`, `about` → `Service`) + jeden `Service` (`@id`, `serviceType` „Pozew o rozwód”, `areaServed` City Katowice, `provider` → `#organizacja`, `offers` → `Offer` 399 PLN zgodny z `plans.ts`) + `BreadcrumbList` zgodny z widokiem. Bez `Article` i bez drugiego `Service`. Sąd opcjonalnie jako `GovernmentOrganization`/`Courthouse` w `mentions`.

**Bramka jakości przed indeksacją:** skrypt shingli (metoda z § 2) w kontroli wydania. Strona tematu z udziałem shingli wspólnych ≥50% albo z <600 słowami własnymi dostaje `noindex, follow` i wypada z mapy.

---

## 14. Kolejność wdrożenia

| Kolejność | Działanie | Ustalenia | Nakład (szacunek) | Uzasadnienie |
|---|---|---|---|---|
| 1 | Usunąć art. 480 i 491 KPC z indeksu i linkowania; test statusu jednostki | O-02 | mały (dane + test) | błąd merytoryczny YMYL na 17 stronach |
| 2 | Wdrożyć łatkę progu alimentacyjnego; zaplanować zmianę 01.10 | O-11 | mały (łatka gotowa) | termin prawny |
| 3 | Zdjąć opinie z `social-proof.ts` i blok „Sprawy, które pomogliśmy wygrać” | O-10 | mały | ryzyko prawne i E-E-A-T |
| 4 | Poprawić deklaracje („zespół prawników”, „Cytujemy źródła — zawsze”, „20+ miast”, statystyki bez źródła) | O-09, O-18 | mały | wiarygodność |
| 5 | Title, H1 i description stron przepisów; art. 18³ᵃ; literówki i indeksy górne | O-03, O-04 | mały–średni (szablon) | CTR i poprawność |
| 6 | Ograniczyć indeks przepisów do partii z treścią własną; reszta `noindex, follow` | O-01 | mały (lista) | jakość domeny |
| 7 | Recenzent z uprawnieniami, `/autorzy`, `/redakcja`, `reviewedBy`, daty | O-09, O-12 | średni (organizacyjny) | warunek konieczny YMYL |
| 8 | 7 hubów tematów, spójne okruszki | O-07, O-08 | średni | struktura i kanibalizacja |
| 9 | Nowy szablon miasto×temat + bramka shingli | O-06, O-14 | duży | 105 stron |
| 10 | Szablon artykułu przepisu z orzecznictwem; partie po 10–20 | O-01, O-05, O-17 | duży | 66 stron |
| 11 | Linkowanie: poradniki → przepisy i huby, anchory, poradniki-sieroty | O-05, O-15 | mały–średni | przepływ wagi |
| 12 | Mapa fraz z danymi GSC i Plannera; nowe klastry (karne, KPA, konsument) | O-08, O-16 | średni | rozwój |

Nakłady to szacunek jakościowy (bez godzin), oparty na liczbie plików do zmiany: szablon = 1 plik trasy + dane; treść = redakcja i recenzja prawnika.

---

## 15. Jak pozyskać brakujące dane

1. **GSC — Skuteczność** (Operator, przeglądarka): eksport 16 miesięcy „Zapytania” i „Strony” oraz filtr po stronie dla 7 klastrów. Kanibalizacja: dla każdego zapytania z wyświetleniami na ≥2 adresach sprawdzić rotację w czasie. Wynik do `dane/gsc-zapytania-strony-<data>.csv`.
2. **GSC — Sprawdzenie adresu URL** dla 5 stron miasto×temat i 2 poradników (zrzut „Dlaczego nie zindeksowano”) po wdrożeniu kroków 1–4.
3. **Planer słów kluczowych Google Ads** (konto Operatora, bez kampanii): wolumeny dla fraz z § 8. Bez tych danych priorytety w § 8 pozostają jakościowe.
4. **GSC — Linki** i **Bing Webmaster Tools**: profil linków zewnętrznych, strony najczęściej linkowane.
5. **Weryfikacja prawnika:** § 3 dokumentu `twierdzenia-prawne-tresci-miejskich-20260904.md`, dobór przepisu o sprzeciwie (O-02), próg alimentacyjny (O-11), kwalifikacja opinii (O-10).
6. **Pomiar podobieństwa w kontroli wydania:** skrypt z metody (§ 2) na zbudowanych stronach przed wdrożeniem; progi z § 13.

---

*Dokument roboczy audytu SEO e-kancelaria.app, Etap 1, Agent 3 — 10.09.2026. Wyłącznie odczyt; pomiar dodatkowy: 141 żądań GET do e-kancelaria.app (≈1 żądanie na sekundę).*
