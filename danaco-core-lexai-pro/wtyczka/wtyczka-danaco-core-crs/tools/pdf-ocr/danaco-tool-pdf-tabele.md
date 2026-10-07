---
name: danaco-tool-pdf-tabele
description: >-
  Kontrakt API narzędzia tools_pdf_tabele (RO): wydobywa z PDF tabele (wykazy rozliczeń, harmonogramy spłat, zestawienia odsetek, faktury) jako listę wierszy zachowującą relacje tabelaryczne. Wejście: sciezka. Wyjście: lista tabel, każda jako {strona, indeks_tabeli, wiersze, liczba_wierszy, liczba_kolumn} — brak tabel to pusta lista, nie błąd. Wartości pozostają stringami oryginalnej notacji — arytmetyka należy do warstwy wyżej. Zasila subsumpcję ilościową roszczeń i weryfikację arytmetyki twierdzeń przeciwnika.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-pdf-tabele — specyfikacja API

---

## 1. Rola i cel

Narzędzie **ekstrakcji tabel i danych strukturalnych z PDF** — wydobywa siatki tabelaryczne
(wykaz rozliczeń, lista załączników, harmonogram spłat, tabela odsetek, zestawienie faktur)
jako struktury wierszy/kolumn nadające się do dalszego przetwarzania liczbowego. Tam, gdzie
`danaco-tool-pdf-tekst` zwraca płaski strumień znaków, to narzędzie zachowuje **relacje
tabelaryczne** — kto komu ile i kiedy.

### Metodyka prawnicza

Roszczenia pieniężne stoją na **danych liczbowych** (art. 6 KC — ciężar dowodu wysokości).
Kwota główna, odsetki, skapitalizowane należności, koszty — to wszystko zwykle żyje w
tabelach dokumentów źródłowych. Wierne odtworzenie tabeli to warunek poprawnej
**subsumpcji ilościowej** (kotwica 5-elementowa: próg → fakt → dowód) oraz prognozy. Błąd
w jednym wierszu zestawienia odsetkowego propaguje się do petitum i naraża na zarzut z art.
187 § 1 pkt 1 KPC (niedokładne określenie żądania). Narzędzie zasila też weryfikację
arytmetyczną twierdzeń przeciwnika — rozbieżność sumy z deklaracją to materiał na hipotezę
niewiarygodności (P1).

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `akta` | wydobycie zestawień liczbowych do osi faktów |
| `strategia` / prognoza | dane do kalkulacji wartości przedmiotu sporu, odsetek, kosztów |
| `koszty` | odczyt tabel rozliczeniowych |
| `danaco-tool-korelacje` (P1) | weryfikacja arytmetyki vs. twierdzenia strony |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `sciezka` | string (path) | TAK | ścieżka do `.pdf` zawierającego tabele |

Format wejścia: **path**. Walidacja `(".pdf",)`.

```json
{ "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/wykaz_odsetek.pdf" }
```

## 4. Wyjście (koperta)

Pole `dane` jest **listą tabel** wprost (nie obiektem opakowującym `{tabele, tabele_liczba}`).
Każda tabela to słownik `{strona, indeks_tabeli, wiersze, liczba_wierszy, liczba_kolumn}` —
`wiersze` zawiera WSZYSTKIE wiersze surowej siatki (nagłówek jako pierwszy wiersz, nie osobne
pole):

```json
[
  {
    "strona": 3,
    "indeks_tabeli": 1,
    "wiersze": [
      ["Lp.", "Data", "Kwota", "Odsetki"],
      ["1", "2025-01-10", "1 200,00", "14,75"],
      ["2", "2025-02-10", "1 200,00", "29,50"]
    ],
    "liczba_wierszy": 3,
    "liczba_kolumn": 4
  }
]
```

Brak wykrytych tabel → pusta lista `[]` (nie błąd). Łączną liczbę tabel agent wylicza jako
`len(dane)` — narzędzie nie zwraca osobnego pola sumarycznego.

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | ścieżka nie istnieje | przerwij, zgłoś braki |
| `ZLE_ROZSZERZENIE` | nie `.pdf` | dobierz właściwe narzędzie |
| — (brak kodu błędu) | brak wykrytej siatki tabel → `dane = []` | traktuj jako brak tabel, nie błąd; fallback na `pdf-tekst` + ręczna struktura |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK**.
- Timeout: 60 000 ms.
- Retry: NIE.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| PB-1 | Detekcja siatki bywa zawodna dla tabel bez linii — zweryfikuj `liczba_kolumn` vs. faktyczną szerokość pierwszego wiersza (`wiersze[0]`, zwykle nagłówek). |
| PB-2 | Wartości pozostają **stringami** (zachowana oryginalna notacja `1 200,00`) — parsowanie liczbowe to zadanie warstwy wyżej, nie tego narzędzia. |
| PB-3 | Scalone komórki mogą rozjechać kolumny — przy podejrzeniu sprawdź `pdf-tekst` tej strony. |
| PB-4 | NIE sumuj/przelicz w tym narzędziu — wierne odwzorowanie, arytmetyka osobno (R9 — walidacja procesowa). |

---

## 8. Zależności

- **Repo:** plik PDF w katalogu sprawy.
- **Engine:** `narzedzia.pdf_tabele` (pdfplumber).
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „dane przed wnioskiem":** najpierw wierna tabela, potem subsumpcja ilościowa.
Jeśli zestawienie odsetkowe ma rozjechane kolumny, każdy dalszy rachunek jest skażony.
Zweryfikuj integralność tabeli (liczba kolumn == nagłówek) zanim policzysz cokolwiek.

**Wzorzec „arytmetyka jako trop":** przeciwnik deklaruje sumę 14 400 zł, a wiersze tabeli
sumują się do 13 200 zł — to nie literówka, to **materiał dowodowy**. Przekaż surowe wiersze
do `danaco-tool-korelacje`; rozbieżność karmi hipotezę niewiarygodności (P1), nie domniemuj
przyczyny tu.

**Pułapka „notacja dziesiętna":** polskie dokumenty używają przecinka i spacji jako
separatora tysięcy (`1 200,00`). Nie konwertuj na float w tym narzędziu — utracisz wierność
i wprowadzisz błąd lokalizacji. Parsowanie należy do warstwy kalkulacyjnej.

---

## 10. Powiązania

- `./danaco-tool-pdf-analiza.md` — sygnalizuje obecność tabel.
- `./danaco-tool-pdf-tekst.md` — fallback strukturalny.
- `../specjalistyczne/danaco-tool-korelacje.md` — weryfikacja arytmetyki (P1).
- `../../stages/strategia/` — prognoza ilościowa, wartość przedmiotu sporu.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
