<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# e-kancelaria.app — Księga znaku

| | |
|---|---|
| **Produkt** | e-kancelaria.app — kancelaria pomocy prawnej online |
| **Opracowanie** | Księga znaku: konstrukcja, konfiguracje, pole ochronne, barwy, zastosowania, katalog naruszeń |
| **Status** | wiążący dla wszystkich nośników od dnia wdrożenia znaku w serwisie |
| **Odbiorcy** | zespół produktu, projektanci, wdrożeniowcy, dostawcy druku i grawerowania |
| **Pliki znaku** | katalog `znak/` — wykaz w `PORTFOLIO.md`, galeria w `portfolio-logotypu.html` |
| **Rysunki konstrukcyjne** | `znak/konstrukcja/rys-01` … `rys-05` |
| **Dokument nadrzędny** | `KSIEGA-PROJEKTOWA.md` (system projektowy serwisu) — rozdział 4 odsyła do niniejszej księgi |

Oznaczenia reguł: **[REGUŁA]** — obowiązuje bez wyjątku w normalnej pracy;
**[NIENEGOCJOWALNE]** — odstępstwo nie podlega akceptacji; **[ZALECENIE]** —
domyślny wybór, od którego wolno odstąpić z uzasadnieniem.

## Spis treści

1. Wprowadzenie
2. Idea znaku — monogram „ek”
3. Konstrukcja sygnetu
4. Konstrukcja logotypu i deskryptora
5. Konfiguracje znaku i drzewo doboru
6. Pole ochronne
7. Wielkości minimalne
8. Kolorystyka znaku
9. Znak na tle
10. Katalog naruszeń
11. Technika wytworzenia i odtworzenia
12. Lista kontrolna przed oddaniem projektu

---

## 1. Wprowadzenie

### 1.1 Czym jest ten dokument

Jedyne źródło prawdy o znaku e-kancelaria.app. Każdy plik w katalogu `znak/`
powstał ze ścieżek opisanych w rozdziałach 3–4; żaden nie został przerysowany
ani zmodyfikowany ręcznie. Dokument opisuje stan obowiązujący, nie historię prac.

### 1.2 Czego księga nie zawiera

Tokenów interfejsu, komponentów i zasad układu stron — te reguluje
`KSIEGA-PROJEKTOWA.md`. Wartości barw dla druku (CMYK, Pantone) — nie zostały
dotąd zdefiniowane; do ustalenia z drukarnią na podstawie wzorca (rozdz. 8.4).

### 1.3 Status wiążący i tryb odstępstw

Odstępstwo od reguły wymaga pisemnej zgody właściciela marki i zapisu w tym
dokumencie jako wyjątek. Odstępstwo niezgłoszone traktuje się jak usterkę
i cofa.

## 2. Idea znaku — monogram „ek”

### 2.1 Zdanie źródłowe

Znak to dwie litery z nazwy serwisu — **e** i **k** — złożone krojem, którym
serwis mówi do użytkownika, i ujęte w ramę dokumentu.

### 2.2 Dlaczego monogram, a nie symbol prawa

Tarcza, waga, kolumna i paragraf należą do wspólnego zasobu całej branży;
żaden z nich nie identyfikuje konkretnej kancelarii. Litery nazwy identyfikują
wyłącznie e-kancelaria.app. Monogram wybrano spośród ośmiu kierunków
(symbole branżowe, znaki abstrakcyjne, warianty literowe) jako jedyny w pełni
własny i czytelny od 16 px.

### 2.3 Dlaczego minuskuły

Serwis jest usługą dla osób prywatnych w sytuacji stresowej. Minuskuły „ek”
niosą ton rozmowy, nie urzędu; kapitaliki „eK” zostały odrzucone jako
zbyt formalne. Ta sama decyzja stoi za pisownią nazwy: `e-kancelaria.app`,
nigdy `E-Kancelaria`.

### 2.4 Dlaczego rama

Cienka rama o zaokrąglonych narożnikach odwołuje się do kartki i pieczęci —
„gotowe pismo” jest obietnicą produktu. Rama porządkuje monogram w kaflu ikony
i daje znakowi zamkniętą sylwetę w małych rozmiarach.

### 2.5 Dwie barwy liter

Litera **e** w złocie, litera **k** w kremie: pierwsza barwa jest akcentem
marki i odpowiada członowi `.app` w logotypie, druga jest barwą tekstu na
ciemnym tle. Znak nie ma trzeciej barwy poza tłem kafla.

### 2.6 Czego znak celowo nie zawiera

Gradientów, cieni, poświat, drugiego obrysu, symbolu paragrafu, wagi,
tarczy, kolumny oraz jakiegokolwiek elementu poza dwiema literami i ramą.

## 3. Konstrukcja sygnetu

Rysunek: `konstrukcja/rys-01-siatka-sygnetu.svg`.

### 3.1 Siatka i układ współrzędnych [NIENEGOCJOWALNE]

Sygnet jest zbudowany w polu 64 × 64 jednostek (`viewBox="0 0 64 64"`), oś X
w prawo, oś Y w dół. Wszystkie wymiary w tej księdze są wyrażone w tych
jednostkach; przeliczenie na piksele to `jednostka × (rozmiar w px / 64)`.

### 3.2 Kafel

Prostokąt 64 × 64, promień narożnika 14 (21,9 % boku), barwa `#0C1F14`.
Wersja `sygnet-kafel-pelny` ma promień 0 — dla nośników, które same
maskują narożniki (iOS, awatary serwisów społecznościowych).

### 3.3 Rama [NIENEGOCJOWALNE]

Prostokąt od (8, 8) do (56, 56), promień narożnika 3, linia 2,2 jednostki,
łączenia zaokrąglone, barwa `#AE8A38`, bez wypełnienia. Zapis ścieżki:

```
M 11 8 H 53 A 3 3 0 0 1 56 11 V 53 A 3 3 0 0 1 53 56 H 11 A 3 3 0 0 1 8 53 V 11 A 3 3 0 0 1 11 8 Z
```

### 3.4 Litery [NIENEGOCJOWALNE]

Kontury glifów `e` i `k` kroju Cormorant Garamond w odmianie Bold (oś `wght`
= 700 kroju zmiennego, licencja SIL OFL 1.1), skala 0,03528 jednostki na
jednostkę kroju (1000 jednostek kroju = 35,28 jednostki sygnetu), odstęp
między glifami −0,4 jednostki (litery lekko się stykają). Blok liter ma
30,0 × 26,0 jednostek i jest wyśrodkowany geometrycznie w kaflu: lewa
krawędź x = 17,0, górna krawędź y = 19,0, linia bazowa y = 44,58.

Litery są ścieżkami, nie tekstem. Plik znaku nie zawiera odwołania do kroju.

### 3.5 Wariant uproszczony [NIENEGOCJOWALNE]

Dla rozmiarów 16–20 px: bez ramy, litery w skali 0,04704 (blok
39,9 × 34,7 jednostek, lewa krawędź x = 12,0, górna y = 14,7), wyśrodkowane
w kaflu. Barwy jak w wersji podstawowej. Uzasadnienie liczbowe w rozdz. 7.2.

### 3.6 Wariant adaptacyjny

Kafel pełny (promień 0), rama z literami przeskalowane do 74 % względem
środka — treść mieści się w kole bezpiecznym ikon adaptacyjnych Android
(80 % średnicy). Wyłącznie dla `icon-maskable-512.png`.

## 4. Konstrukcja logotypu i deskryptora

Rysunki: `konstrukcja/rys-03-pole-ochronne-lockup-poziomy.svg`,
`rys-04-lockup-pionowy.svg`.

### 4.1 Napis [NIENEGOCJOWALNE]

`e-kancelaria.app` złożone krojem Cormorant Garamond Bold z domyślnymi
szerokościami glifów, bez zmiany światła międzyliterowego. Człon
`e-kancelaria` i człon `.app` mają odrębne barwy (rozdz. 8.1). Kropka należy
do członu `.app`. Napis jest ścieżkami w każdym pliku znaku.

### 4.2 Metryka w układzie poziomym [NIENEGOCJOWALNE]

Sygnet 64 × 64 w lewym górnym narożniku pola; napis w stopniu 44 jednostki,
linia bazowa y = 44, lewa krawędź x = 78 (odstęp sygnet–napis 14 jednostek =
7/8 modułu pola ochronnego); szerokość napisu 283 jednostki. Wysokość liter
z wydłużeniem górnym (`k`, `l`) równa się wysokości ramy sygnetu.

### 4.3 Metryka w układzie pionowym [NIENEGOCJOWALNE]

Sygnet wyśrodkowany na osi pionowej pola; napis w stopniu 36 jednostek
(9/16 wysokości sygnetu), wyśrodkowany, odstęp sygnet–napis 14 jednostek;
szerokość pola = szerokość napisu + 24.

### 4.4 Deskryptor [REGUŁA]

`KANCELARIA POMOCY PRAWNEJ ONLINE` — Plus Jakarta Sans SemiBold (600),
wersaliki, światło międzyliterowe 0,14 em. W układzie poziomym: stopień 9,2
jednostki, linia bazowa y = 54, lewa krawędź x = 79, napis główny w stopniu 40
z linią bazową y = 36. W układzie pionowym: stopień 8, wyśrodkowany, 2
jednostki pod polem napisu. Deskryptor występuje wyłącznie w konfiguracjach
`*-deskryptor` i nigdy nie jest dodawany ręcznie do innych.

## 5. Konfiguracje znaku i drzewo doboru

### 5.1 Przegląd konfiguracji [NIENEGOCJOWALNE]

| Konfiguracja | Pliki bazowe | Kiedy |
|---|---|---|
| Sygnet | `sygnet`, `sygnet-kafel-pelny`, `sygnet-bez-kafla`, `sygnet-bez-kafla-na-ciemnym`, `sygnet-mono-*` | ikony, awatary, pieczęć, sygnatura, pola kwadratowe |
| Sygnet uproszczony | `sygnet-uproszczony`, `sygnet-uproszczony-mono-*` | 16–20 px |
| Logotyp (sam napis) | `logotyp`, `logotyp-na-ciemnym`, `logotyp-mono-*` | tam, gdzie sygnet występuje osobno w tym samym polu widzenia (np. pasek nawigacji serwisu) |
| Układ poziomy | `logo-poziomy`, `-na-ciemnym`, `-mono-czarny`, `-mono-bialy` | podstawowa konfiguracja; nagłówki dokumentów, stopki, prezentacje |
| Układ poziomy z deskryptorem | `logo-poziomy-deskryptor`, `-na-ciemnym` | pierwsze wystąpienie znaku wobec odbiorcy, który nie zna serwisu (materiały drukowane, okładka Open Graph) |
| Układ pionowy | `logo-pionowy`, `-na-ciemnym`, `-mono-*` | pola zbliżone do kwadratu, materiały wąskie |
| Układ pionowy z deskryptorem | `logo-pionowy-deskryptor`, `-na-ciemnym` | jak wyżej, pierwsze wystąpienie |
| Okładka | `okladka-og` | obraz udostępniania 1200 × 630 |

### 5.2 Drzewo doboru [REGUŁA]

1. Pole ma mniej niż 24 px wysokości → **sygnet uproszczony**.
2. Pole jest kwadratowe lub bliskie kwadratu → **sygnet** (z kaflem na tle innym niż biel; bez kafla wyłącznie na bieli, rozdz. 8.3).
3. Pole jest szersze niż 3 : 1 → **układ poziomy**; węższe → **układ pionowy**.
4. Odbiorca widzi znak po raz pierwszy → wersja **z deskryptorem**.
5. Tło ciemne (jasność poniżej 40 %) → wariant **na-ciemnym**; reprodukcja jednobarwna → **mono-czarny** na jasnym, **mono-biały** na ciemnym.

### 5.3 Zakaz tworzenia nowych konfiguracji [NIENEGOCJOWALNE]

Nie tworzy się układów innych niż wymienione (np. sygnet nad deskryptorem bez
napisu, napis w dwóch wierszach, sygnet po prawej stronie napisu). Potrzeba
nowej konfiguracji trafia do właściciela marki i po akceptacji jest dopisywana
tutaj oraz wytwarzana skryptem z rozdz. 11.

## 6. Pole ochronne

Rysunki: `rys-02-pole-ochronne-sygnet.svg`, `rys-03`, `rys-04`.

### 6.1 Moduł [REGUŁA]

Moduł **a** = 1/4 boku sygnetu (16 z 64 jednostek). Dla każdej konfiguracji
pole ochronne wynosi **a** z każdej strony obrysu znaku (w układach
z napisem — obrysu całego układu).

### 6.2 Co pole ochronne wyklucza [NIENEGOCJOWALNE]

Tekst, inne znaki, elementy graficzne, krawędź formatu, krawędź fotografii,
linie podziału. Wyjątek: jednolite tło i apla znaku (rozdz. 9.1).

## 7. Wielkości minimalne

Rysunek: `rys-05-drabina-wielkosci.svg`.

### 7.1 Tabela [REGUŁA]

| Konfiguracja | Ekran | Druk |
|---|---|---|
| Sygnet uproszczony | 16 px | — |
| Sygnet | 24 px | 8 mm |
| Logotyp (sam napis) | 100 px szerokości | 25 mm |
| Układ poziomy | 140 px szerokości | 32 mm |
| Układ poziomy z deskryptorem | 220 px szerokości | 50 mm |
| Układ pionowy | 96 px szerokości | 24 mm |
| Układ pionowy z deskryptorem | 140 px szerokości | 34 mm |

### 7.2 Próg 24 px — uzasadnienie liczbowe

Linia ramy ma 2,2/64 boku. W 24 px daje to 0,83 px — najcieńsza linia, którą
rasteryzacja oddaje jako ciągłą. W 16 px linia miałaby 0,55 px i rozmywałaby
się do półtonu, a pole wewnątrz ramy (48/64 = 12 px) nie pomieściłoby dwóch
liter o czytelnym oczku. Dlatego poniżej 24 px obowiązuje wariant uproszczony,
w którym litery zajmują 62 % boku zamiast 47 %.

### 7.3 Próg druku 8 mm

W 8 mm linia ramy ma 0,275 mm — powyżej 0,25 mm, czyli dolnej granicy
bezpiecznej reprodukcji w druku offsetowym.

## 8. Kolorystyka znaku

### 8.1 Barwy [NIENEGOCJOWALNE]

| Element | HEX | RGB | Token systemu projektowego |
|---|---|---|---|
| Kafel | `#0C1F14` | 12 · 31 · 20 | `--color-brand-900` |
| Rama, litera `e`, człon `.app` | `#AE8A38` | 174 · 138 · 56 | `--color-brand-gold` |
| Litera `k` na kaflu i na tle ciemnym | `#F3F1EB` | 243 · 241 · 235 | `--color-text-light` |
| Litera `k` bez kafla na tle jasnym; człon `e-kancelaria` na tle jasnym | `#1A4D2E` | 26 · 77 · 46 | `--color-brand-700` |
| Człon `e-kancelaria` na tle ciemnym | `#4FA87D` | 79 · 168 · 125 | `--color-brand-400` |
| Deskryptor na tle jasnym / ciemnym | `#1A4D2E` / `#F3F1EB` | — | jak wyżej |
| Mono czarny / mono biały | `#000000` / `#FFFFFF` | — | — |

### 8.2 Pary tło / znak z pomiarem kontrastu (WCAG 2.1)

| Para | Kontrast | Ocena wobec progu 3 : 1 dla grafiki |
|---|---|---|
| złoto na kaflu | 5,31 : 1 | spełnia |
| krem na kaflu | 15,22 : 1 | spełnia |
| brand-400 na kaflu (napis na ciemnym) | 5,92 : 1 | spełnia |
| brand-700 na kremie / na bieli | 8,67 : 1 / 9,79 : 1 | spełnia |
| złoto na bieli | 3,23 : 1 | spełnia |
| złoto na kremie `#F3F1EB` | 2,86 : 1 | **nie spełnia** |
| złoto na brand-700 | 3,03 : 1 | na granicy — tylko duże formaty |
| złoto na brand-600 `#2D6B48` | 1,96 : 1 | **nie spełnia** |

### 8.3 Konsekwencje pomiaru [REGUŁA]

Wersja bez kafla (rama i litera `e` w złocie) jest dozwolona wyłącznie na
bieli. Na kremie strony serwisu i innych tłach jasnych używa się sygnetu
z kaflem — kafel zapewnia kontrast niezależnie od tła. Znaku nie umieszcza
się na zieleni `#2D6B48` ani `#3D8B66`.

### 8.4 Barwy dla druku

Wartości CMYK i Pantone nie zostały zdefiniowane. Do czasu ich ustalenia
druk realizuje się z plików PDF (RGB) po zatwierdzeniu odbitki próbnej;
nie przelicza się HEX na CMYK samodzielnie.

### 8.5 Zasada jednego akcentu [NIENEGOCJOWALNE]

W znaku występuje jedna barwa akcentowa — złoto. Nie wprowadza się drugiej
(np. zielonej litery `e`, złotej litery `k`).

## 9. Znak na tle

### 9.1 Tła dozwolone [REGUŁA]

Biel, krem `#F3F1EB`, powierzchnie `#F8F7F3`, kafel `#0C1F14` i tła ciemne
o jasności poniżej 40 % (wariant `na-ciemnym`). Na fotografii — wyłącznie na
spokojnym, jednorodnym fragmencie; gdy go brak, znak dostaje aplę: prostokąt
w barwie kafla o marginesie równym modułowi **a**.

### 9.2 Tła zabronione [NIENEGOCJOWALNE]

Wzory, tekstury, ruchliwe fotografie, gradienty, tła w barwie zbliżonej do
złota lub zieleni znaku, zieleń `#2D6B48`–`#3D8B66`, tła o kontraście poniżej
3 : 1 wobec elementów znaku.

## 10. Katalog naruszeń [NIENEGOCJOWALNE]

Każde z poniższych działań jest błędem, bez względu na nośnik:

1. Rozciąganie lub ściskanie znaku w jednej osi.
2. Obrót o dowolny kąt.
3. Zmiana barw poza tabelą z rozdz. 8.1, w tym zamiana barw liter.
4. Gradient, cień, poświata, drugi obrys, efekt przestrzenny.
5. Zmiana kroju liter monogramu, napisu lub deskryptora.
6. Zmiana światła międzyliterowego lub odstępu sygnet–napis.
7. Usunięcie ramy w rozmiarach powyżej 20 px; dodanie ramy do wariantu uproszczonego.
8. Zmiana promienia kafla lub grubości ramy.
9. Umieszczenie sygnetu po prawej stronie napisu lub napisu w dwóch wierszach.
10. Składanie nazwy zwykłym tekstem tam, gdzie układ przewiduje znak.
11. Umieszczanie w polu ochronnym tekstu lub innych elementów.
12. Wersja bez kafla na kremie lub na fotografii.
13. Dodanie do znaku paragrafu, wagi, tarczy lub innego symbolu.
14. Zmiana pisowni nazwy w logotypie (`E-Kancelaria`, `ekancelaria`, `e-kancelaria.pl`).

## 11. Technika wytworzenia i odtworzenia

Wszystkie pliki katalogu `znak/` wytwarza jeden skrypt (Python 3, biblioteki
`fontTools` i `cairosvg`; kroje pobrane z repozytorium Google Fonts —
Cormorant Garamond w wersji zmiennej, Plus Jakarta Sans 600). Skrypt składa
konfiguracje z tych samych ścieżek co rozdz. 3–4, rasteryzuje PNG w rozmiarach
z `PORTFOLIO.md`, buduje `favicon.ico` (16 px z wariantu uproszczonego, 32 i 48
z podstawowego) oraz eksportuje PDF wektorowe. Zmiana w znaku odbywa się
wyłącznie przez zmianę parametrów skryptu i ponowne wytworzenie kompletu —
nie przez edycję pojedynczych plików.

## 12. Lista kontrolna przed oddaniem projektu

1. Konfiguracja wybrana według drzewa z rozdz. 5.2.
2. Plik pochodzi z katalogu `znak/`, nie z przerysowania.
3. Rozmiar nie mniejszy niż w tabeli 7.1.
4. Pole ochronne **a** zachowane ze wszystkich stron.
5. Tło z listy 9.1; para tło/znak z tabeli 8.2 lub o kontraście ≥ 3 : 1.
6. Wariant barwny dobrany do tła (podstawowy / na-ciemnym / mono).
7. Żadne z 14 naruszeń z rozdz. 10 nie występuje.
