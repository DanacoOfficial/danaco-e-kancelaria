---
name: danaco-pdf-tabele
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_pdf_tabele: dlaczego dane liczbowe muszą pochodzić ze struktury tabeli, nie z prozy opisującej ją w tekście — kolejność kolumn i wierszy niesie znaczenie, którego ciąg słów nie oddaje. Tłumaczy dlaczego brak wykrytej tabeli nie znaczy brak danych tabelarycznych (tabele bezliniowe), oraz jak weryfikować spójność wydobytych liczb przed powołaniem ich jako dowodu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_pdf_tabele

## Identyfikator kanonalny

`danaco-tools-pdf-tabele`

## Rola

Wydobywa dane tabelaryczne z dokumentu, zachowując relację między wierszem a kolumną — relację, którą zwykła ekstrakcja tekstu bezpowrotnie gubi. Zasila przede wszystkim liczenie: wartość przedmiotu sporu, kosztorys, weryfikację rozliczeń.

## Dlaczego struktura, nie tekst, jest tu jedynym dopuszczalnym źródłem

Tabela rozliczeń niesie znaczenie **przez pozycję**: kwota w trzeciej kolumnie piątego wiersza znaczy co innego niż ta sama liczba w kolumnie drugiej. Ekstrakcja tekstem (`tools_pdf_tekst`) linearyzuje układ — kolumny i wiersze zlewają się w ciąg liczb, a informacja o tym, która kwota odpowiada której pozycji, znika. `tools_pdf_tabele` zachowuje tę strukturę explicite (lista wierszy, każdy jako lista komórek), dlatego jest jedynym właściwym źródłem, gdy w grę wchodzi konkretna, policzalna wartość.

## Zasady specyficzne

1. **Brak wyniku ≠ brak tabeli w dokumencie.** Narzędzie wykrywa tabele po strukturze graficznej (linie, siatka). Tabela złożona samymi spacjami/tabulatorami, bez widocznej siatki, może nie zostać rozpoznana — to nie znaczy, że dane tabelaryczne nie istnieją, tylko że trzeba po nie sięgnąć przez `tools_pdf_tekst` i zrekonstruować układ ręcznie.
2. **Spójność wewnętrzna to pierwszy test wiarygodności.** Zanim tabela rozliczeń trafi do kosztorysu, sprawdź, czy suma pozycji zgadza się z wykazaną sumą końcową (jeśli tabela ją zawiera). Rozbieżność to nie błąd narzędzia — to ustalenie diagnostyczne samo w sobie (błąd rachunkowy strony, manipulacja, literówka w dokumencie źródłowym).
3. **Każda liczba potrzebuje adresu.** `strona` i `indeks_tabeli` nie są metadanymi technicznymi — to dokładnie to, co pozwala w piśmie procesowym napisać „zgodnie z zestawieniem na k. … akt", zamiast powoływać się na liczbę bez źródła.

## Metodyka (learning) — jak myśleć o danych z tabeli

> **Tabela w piśmie procesowym musi dać się prześledzić do tabeli w dokumencie źródłowym.** Sąd, weryfikując twierdzenie o kwocie, sięgnie po akta — jeśli liczba w piśmie nie zgadza się z tym, co jest na wskazanej stronie, cała argumentacja traci wiarygodność, niezależnie od tego, czy błąd był w ekstrakcji, czy w przepisaniu.

**Wzorzec rozumowania.** Dokument zawiera tabelę zaległości: 12 wierszy miesięcznych rat, kolumna „zaległość" sumująca się do 24 000 zł w ostatnim wierszu. `tools_pdf_tabele` zwraca tabelę ze strony 7, indeks 1, 12 wierszy × 4 kolumny. Weryfikacja: zsumować kolumnę „rata" ręcznie (albo programowo) i porównać z wykazaną sumą — zgodność potwierdza, że ekstrakcja i dokument źródłowy mówią to samo, zanim liczba trafi do pisma.

**Kontrprzykład.** Przepisać kwotę zaległości z akapitu opisowego („łączna zaległość wynosi 24 000 zł, zgodnie z załączonym zestawieniem"), pomijając samą tabelę, bo „tekst już podaje sumę". Błąd: akapit opisowy może być nieaktualny względem tabeli (np. sporządzony przed korektą jednej pozycji) albo zwyczajnie błędny — **tabela jest źródłem pierwotnym, opis w prozie jest tylko jego streszczeniem.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
