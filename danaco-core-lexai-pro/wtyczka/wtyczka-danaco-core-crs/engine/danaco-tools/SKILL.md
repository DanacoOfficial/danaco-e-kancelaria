---
name: danaco-tools
description: >-
  DanacoTools — jeden punkt wejścia do 9 narzędzi dokumentowych: analiza struktury PDF, ekstrakcja tekstu/tabel z PDF natywnego, OCR skanu PDF i pojedynczego obrazu (model polski), skład DOCX->PDF z wiernością układu, suma kontrolna SHA-256, różnica dwóch dokumentów, raport dostępności środowiska. Rozpoznaje z polecenia operatora właściwe działanie i woła odpowiednie narzędzie MCP tools_*.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# DanacoTools — narzędzia dokumentowe (jeden punkt wejścia)

> To są **jedne drzwi** do rodziny `tools_*`: nie robi merytoryki samodzielnie — rozpoznaje z polecenia operatora, które z 9 działań pasuje, i woła wprost właściwe narzędzie MCP serwera `danaco-core`. W przeciwieństwie do modułów zbiorczych pipeline'u (`danaco case`, `danaco akta`, …) nie ma tu stałej kolejności kroków — to wybór JEDNEGO działania na żądanie, nie sekwencja.

## Kiedy uruchomić

Gdy operator (lub agent etapu) potrzebuje jednej, punktowej operacji na pliku: rozpoznać PDF, wyciągnąć z niego tekst albo tabele, odczytać skan/zdjęcie, złożyć pismo do PDF, policzyć odcisk pliku, porównać dwie wersje albo sprawdzić, czego brakuje w środowisku.

## Dyspozycja — polecenie operatora → narzędzie → pełna metoda

| Gdy operator chce... | Narzędzie MCP | Pełna metoda operacyjna |
|---|---|---|
| rozpoznać strukturę PDF (natywny czy skan, ile stron, ile tabel) | `tools_pdf_analiza` | [`pdf_analiza/INSTRUKCJA.md`](pdf_analiza/INSTRUKCJA.md) |
| wyciągnąć pełny tekst z PDF natywnego | `tools_pdf_tekst` | [`pdf_tekst/INSTRUKCJA.md`](pdf_tekst/INSTRUKCJA.md) |
| wyciągnąć tabele z PDF (rozliczenia, wykazy) | `tools_pdf_tabele` | [`pdf_tabele/INSTRUKCJA.md`](pdf_tabele/INSTRUKCJA.md) |
| rozpoznać tekst w skanowanym PDF (model polski) | `tools_ocr_pdf` | [`ocr_pdf/INSTRUKCJA.md`](ocr_pdf/INSTRUKCJA.md) |
| rozpoznać tekst w pojedynczym obrazie (zdjęcie, JPG/PNG/TIFF) | `tools_ocr_obraz` | [`ocr_obraz/INSTRUKCJA.md`](ocr_obraz/INSTRUKCJA.md) |
| złożyć DOCX do PDF z wiernością układu 1:1 | `tools_docx_na_pdf` | [`docx_na_pdf/INSTRUKCJA.md`](docx_na_pdf/INSTRUKCJA.md) |
| policzyć sumę kontrolną / prowenancję pliku | `tools_hash` | [`hash/INSTRUKCJA.md`](hash/INSTRUKCJA.md) |
| porównać dwa dokumenty (co się zmieniło) | `tools_diff` | [`diff/INSTRUKCJA.md`](diff/INSTRUKCJA.md) |
| sprawdzić dostępność środowiska / katalog narzędzi | `capabilities` | [`capabilities/INSTRUKCJA.md`](capabilities/INSTRUKCJA.md) |

## Metoda

1. **Rozpoznaj intencję** operatora z polecenia — jedna pozycja z tabeli wyżej (czasem więcej niż jedna w naturalnej kolejności, np. najpierw `tools_pdf_analiza`, potem właściwa ekstrakcja).
2. **Sięgnij po pełną metodę** wskazaną w tabeli (`INSTRUKCJA.md` danego narzędzia) — tam są parametry, błędy/degradacja, zakazy i sekwencja z sąsiednimi narzędziami. Kontekst kompetencyjny (dlaczego tak, nie inaczej) — w `SKILL.md` tego samego podkatalogu.
3. **Zastosuj Regułę PDF** dla dokumentów PDF: `tools_pdf_analiza` zawsze pierwsze, decyzja `ocr_potrzebny` rozstrzyga między `tools_pdf_tekst` a `tools_ocr_pdf` (pełny diagram — [`TOOLS.md`](TOOLS.md)).
4. **Wywołaj narzędzie MCP wprost** — ten skill nie owija wywołania, tylko kieruje do właściwego.

## Zakazy

- Zgadywanie parametrów zamiast sprawdzenia pełnej metody w `INSTRUKCJA.md` właściwego narzędzia.
- Ekstrakcja tekstu/OCR bez wcześniejszej `tools_pdf_analiza` na nieznanym dokumencie PDF.
- Traktowanie braku składnika środowiska jako błędu narzędzia — sprawdź `capabilities` przed diagnozą.

## Powiązania

Przegląd rodziny i diagram decyzyjny — [`TOOLS.md`](TOOLS.md). Fasada implementacji — [`narzedzia.py`](narzedzia.py).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
