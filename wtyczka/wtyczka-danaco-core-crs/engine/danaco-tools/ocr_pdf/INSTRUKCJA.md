---
name: danaco-tools-ocr-pdf-instrukcja
description: >-
  Instrukcja tools_ocr_pdf: rozpoznanie tekstu w skanowanym PDF, strona po stronie, modelem pol Tesseract, po rasteryzacji jednym z backendów (pypdfium2/pdf2image/pdftoppm). Opisuje parametry sciezka/jezyk/dpi (przycinane do 72-600)/od_strony/do_strony, limit 2000 stron do OCR, sekwencję z tools_pdf_analiza, degradację przy braku backendu rasteryzacji lub modelu pol oraz zakaz OCR na dokumencie natywnym.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_ocr_pdf

## Przeznaczenie
Rozpoznanie tekstu w skanowanym dokumencie PDF — strona po stronie, modelem języka polskiego, z przygotowaniem obrazu — tak by skan stał się materiałem faktycznym dostępnym diagnostyce akt.

## Kiedy uruchomić
- Po `tools_pdf_analiza`, gdy `ocr_potrzebny = true`.
- Dla stron skanowanych w dokumencie mieszanym (uzupełnienie `tools_pdf_tekst` z zakresem stron `od_strony`/`do_strony`).
- **Nie uruchamiaj** na dokumencie natywnym — użyj `tools_pdf_tekst` (OCR obniżyłby wierność i jest wielokrotnie wolniejszy).

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka` | tekst | — (wymagany) | ścieżka do skanowanego PDF |
| `jezyk` | tekst | `pol` | kod modelu Tesseract; walidowany wzorcem `[a-z]{3}(+[a-z]{3})*` |
| `dpi` | liczba | 300 | rozdzielczość konwersji strony na obraz; przycinana do zakresu 72–600 (ochrona przed wyczerpaniem zasobów przy skrajnych wartościach) |
| `od_strony` / `do_strony` | liczba | 1 / koniec | zakres stron (1-indeksowany); ogranicza pracę do wskazanych stron zamiast całego dokumentu |

Limit obronny: maksymalnie 2000 stron OCR na jedno wywołanie — dla większego zakresu podziel wywołanie parametrami `od_strony`/`do_strony`.

## Wyjście
| Pole | Znaczenie |
|---|---|
| `sciezka`, `jezyk`, `dpi` | parametry rozpoznania |
| `backend_raster` | użyty backend rasteryzacji (`pypdfium2`/`pdf2image`/`pdftoppm`) |
| `liczba_stron` | liczba rozpoznanych stron (zakres, nie cały dokument, gdy podano `od_strony`/`do_strony`) |
| `strony` | lista `{numer, tekst, dlugosc}` per strona |
| `lacznie_znakow` | łączna liczba rozpoznanych znaków |
| `srednio_znakow_na_stronie` | wskaźnik jakości skanu |

## Metoda — kroki
1. **Potwierdź skan** z wyniku `tools_pdf_analiza` (`ocr_potrzebny = true`).
2. **Ogranicz zakres** (`od_strony`/`do_strony`), gdy potrzebne są wybrane strony — przyspiesza pracę, zmniejsza szum i pozwala obejść limit 2000 stron na dużych aktach.
3. **Wywołaj** `tools_ocr_pdf(sciezka, jezyk="pol", dpi=300)`. Dla słabych skanów rozważ wyższe dpi (np. 400; wartość jest przycinana do zakresu 72–600 — obrona przed wyczerpaniem zasobów).
4. **Oceń jakość:** niska `srednio_znakow_na_stronie` lub widoczne przekłamania → traktuj tekst jako wstępny i zweryfikuj przy formułowaniu ustaleń; przy bardzo złym skanie zażądaj lepszego źródła.
5. **Powiąż ze stronami** (`numer`) dla odniesienia do karty akt.
6. **Przekaż materiał** do diagnostyki akt z adnotacją, że pochodzi z OCR (materiał roboczy).

## Sekwencja narzędzi
1. `tools_pdf_analiza` — potwierdzenie skanu.
2. `tools_ocr_pdf` — rozpoznanie (to narzędzie).
3. `capabilities` — gdy narzędzie zgłasza brak składnika.

## Błędy i degradacja
- **Brak `pytesseract`/Pillow lub modelu `pol`** → komunikat o wymogu; sprawdź `capabilities`.
- **Brak backendu rasteryzacji** (`pypdfium2`, `pdf2image` ani `pdftoppm`) → konwersja stron niemożliwa; zainstaluj `pypdfium2` (zalecane — bez zależności systemowych) albo poppler. Kontrola: `capabilities` (`raster_pdf`). Łańcuch backendów próbuje kolejno wszystkie trzy — dopiero brak wszystkich kończy się błędem.
- **Zakres przekracza limit 2000 stron** → jawny błąd; zawęź `od_strony`/`do_strony`.
- **Plik nie istnieje** → błąd wejścia.
- **Bardzo niska jakość rozpoznania** → nie błąd narzędzia, lecz jakość skanu; nie buduj kategorycznych ustaleń na takim tekście bez weryfikacji.

## Zakazy
- OCR na dokumencie natywnym zamiast `tools_pdf_tekst` (zbędna utrata wierności, wielokrotnie wolniejsze).
- Budowanie pewnych ustaleń na nisko ocenionym rozpoznaniu bez weryfikacji wobec dokumentu.
- Traktowanie braku składnika jako „skan pusty".

## Wynik
Tekst skanu per strona z miarą jakości, gotowy jako materiał faktyczny (roboczy) do rekonstrukcji stanu faktycznego.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
