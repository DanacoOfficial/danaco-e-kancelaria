<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Danaco Tools

**Zestaw narzędzi infrastrukturalnych ekosystemu Danaco Core CRS.**

---

## Czym są Danaco Tools

Danaco Tools to zestaw samodzielnych narzędzi wywoływanych przez silnik Danaco LexAI Pro lub bezpośrednio przez operatora gdy potrzebuje konkretnego narzędzia bez pełnego cyklu analitycznego (np. tylko OCR skanu).

Każde narzędzie:
- Ma własny podkatalog w `danaco-tools/<nazwa>/` (z prefiksem `danaco-`)
- Jest wywoływane przez **CLI Python** lub **MCP** (zależnie od narzędzia)
- Zwraca strukturalny wynik (JSON lub plik wyjściowy)
- Ma **własny `README.md`** z dokumentacją API + CLI
- Ma własny `requirements.txt` z zależnościami

## Spis narzędzi

| Narzędzie | Katalog | Rola | Wersja |
|---|---|---|---|
| **Danaco LEX** | `danaco-lex/` | Wyszukiwarka przepisów + komentarzy + wzorów + orzecznictwa | 0.1.13 |
| **Danaco PDF** | `danaco-pdf/` | Analiza PDF natywnych — tekst, metadane, tabele, detekcja OCR | 1.0.0 |
| **Danaco OCR** | `danaco-ocr/` | OCR skanów polskich akt (Tesseract + model `pol`) | 1.0.0 |

## Konwencje wspólne

1. **CLI:** `python3 danaco-tools/<nazwa>/<plik>.py [opcje]`
2. **Tryb wyniku:** `--text` (czytelny) lub `--json` (do parsowania); domyślnie tekstowy
3. **Tryb błędu:** kod wyjścia 0 = sukces, niezerowy = błąd; szczegóły na stderr
4. **Help:** `--help` jako standardowy entry point
5. **Logowanie:** opcjonalne `--verbose`, domyślnie cisza poza wynikiem
6. **Zależności:** każde narzędzie deklaruje swoje w lokalnym `requirements.txt`; brak importów krzyżowych między narzędziami
7. **Niezależność operacyjna:** każde narzędzie działa samodzielnie (nie zakłada że LexAI Pro jest aktywne)

## Dlaczego Tools jako osobna warstwa

Oddzielenie LexAI Pro od Tools daje:

- **Niezależne cykle rozwojowe** — LexAI Pro zmienia się przy zmianach prawa i linii orzeczniczej; Tools zmieniają się przy zmianach formatów wyjściowych i bibliotek
- **Reużywalność** — narzędzia mogą być wywoływane przez operatora bez aktywowania pełnego cyklu analitycznego
- **Testowalność** — Tools mają wąskie kontrakty wejście/wyjście, łatwe do regresyjnego testowania niezależnie od warstwy domenowej
- **Czytelność architektoniczna** — jasne rozgraniczenie między wiedzą prawną a infrastrukturą techniczną

## Integracja z silnikiem

DanacoLexAI Pro w typowym pipeline wywołuje Tools przez:

- **LexNavigator** (`danaco-lexai-pro/danaco_lex/navigator.py`) — wyszukiwarka po bazach Danaco LEX

Narzędzia Danaco Docx i DocxBridge usunięto 08.10.2026 (decyzja właściciela): Plik pisma (PDF) tworzy wyłącznie generator PDF e-kancelaria.app (`infrastruktura/generator-pdf`), wywoływany przez witrynę i Workera.

DanacoOCR i DanacoPDF dostępne są jako narzędzia samodzielne — operator decyduje samodzielnie kiedy je wywołać i przekazuje wynik do DanacoCompas jako `kluczowe_fakty` dokumentu.
