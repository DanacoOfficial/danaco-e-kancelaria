---
name: danaco-tools-pdf-tabele-instrukcja
description: >-
  Instrukcja tools_pdf_tabele: ekstrakcja danych tabelarycznych z PDF (rozliczenia, wykazy załączników, tabele odsetkowe) z zachowaniem układu wierszy i kolumn, per strona i indeks tabeli. Opisuje jedyny parametr sciezka, format wyniku na tabelę (strona, indeks_tabeli, wiersze, liczba_wierszy, liczba_kolumn), sekwencję z tools_pdf_analiza i odbiorców (DanacoKoszty, DanacoDiagnostic) oraz zakaz przepisywania kwot z prozy zamiast z rozpoznanej tabeli.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_pdf_tabele

## Przeznaczenie
Wydobycie danych tabelarycznych z dokumentu PDF z zachowaniem układu wierszy i kolumn — rozliczenia, zestawienia, listy załączników, tabele odsetkowe — w postaci nadającej się do weryfikacji i powołania jako dowód.

## Kiedy uruchomić
- Po `tools_pdf_analiza`, gdy `liczba_tabel > 0`.
- Gdy sprawa wymaga dokładnych danych liczbowych z dokumentu (kwota roszczenia, saldo, lista wpłat).

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka` | tekst | — (wymagany) | ścieżka do PDF |

Narzędzie nie przyjmuje parametru zawężającego zakres stron — ekstrahuje wszystkie tabele wykryte w całym dokumencie za jedno wywołanie; filtrowanie po stronie odbywa się już na wyniku (pole `strona`).

## Wyjście (na każdą tabelę)
| Pole | Znaczenie |
|---|---|
| `strona` | numer strony, na której znajduje się tabela |
| `indeks_tabeli` | kolejność tabeli na danej stronie (od 1) |
| `wiersze` | pełna zawartość jako lista wierszy (każdy wiersz = lista komórek, tekst lub `null` dla komórki pustej) |
| `liczba_wierszy` | liczba wierszy tabeli |
| `liczba_kolumn` | liczba kolumn (ustalona z pierwszego wiersza) |

Tabele wykryte jako całkowicie puste są pomijane w wyniku — nie pojawiają się jako puste wpisy.

## Metoda — kroki
1. **Wywołaj** `tools_pdf_tabele(sciezka)`.
2. **Zidentyfikuj właściwą tabelę** po stronie i indeksie — dokument może zawierać wiele tabel; powiąż każdą z jej kontekstem na stronie.
3. **Zweryfikuj dane:** sprawdź spójność (np. czy suma pozycji zgadza się z wykazaną sumą końcową); rozbieżność odnotuj jako ustalenie diagnostyczne.
4. **Powiąż z kartą akt** przez numer strony — wartość liczbowa powołana w piśmie musi mieć odniesienie do dokumentu (k. … akt).
5. **Przekaż dane** do właściwego odbiorcy: WPS i kosztorys (DanacoKoszty), mapa dowodowa (DanacoDiagnostic).

## Sekwencja narzędzi
1. `tools_pdf_analiza` — sygnał `liczba_tabel > 0`.
2. `tools_pdf_tabele` — ekstrakcja (to narzędzie).
3. `tools_pdf_tekst` / `tools_ocr_pdf` — odczyt tabel nierozpoznanych strukturalnie (z warstwy tekstowej lub po OCR).

## Błędy i degradacja
- **Brak `pdfplumber`** → komunikat o wymogu biblioteki (sprawdź `capabilities`).
- **Tabela bezliniowa / graficznie nietypowa** (np. rozdzielona samymi spacjami, bez widocznej siatki) → może nie zostać wykryta; sięgnij po dane z `tools_pdf_tekst`, a przy skanie — po OCR.
- **Pusta tabela** → pomijana w wyniku, nie zgłaszana jako błąd.
- **Plik nie istnieje / nie jest PDF** → błąd wejścia.

## Zakazy
- Przepisywanie kwot „na oko" z prozy zamiast z rozpoznanej tabeli, gdy struktura jest dostępna.
- Powołanie wartości liczbowej bez odniesienia do strony dokumentu.
- Zakładanie, że brak tabeli w wyniku oznacza brak danych tabelarycznych w dokumencie — może to być tabela bezliniowa nierozpoznana strukturalnie (patrz Błędy i degradacja).

## Wynik
Lista tabel z pełną zawartością i odniesieniem do stron, gotowa do weryfikacji liczbowej oraz zasilenia WPS, kosztorysu i mapy dowodowej.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
