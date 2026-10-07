---
name: danaco-tools-instrukcja
description: >-
  Rejestr dziewięciu narzędzi wykonawczych rodziny tools_* serwera danaco-core: pdf_analiza rozpoznaje strukturę PDF, pdf_tekst i pdf_tabele wyciągają tekst i tabele, ocr_pdf i ocr_obraz rozpoznają tekst skanów modelem polskim, docx_na_pdf składa dokument z zachowaniem układu, hash liczy sumę SHA-256 dla prowenancji, diff porównuje wersje, a capabilities raportuje dostępność składników środowiska z łagodną degradacją przy ich braku.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco Tools — narzędzia dokumentowe

Narzędzia wykonawcze systemu Danaco Core CRS, udostępniane przez serwer `danaco-core` jako rodzina `tools_*` (plus `capabilities`, bez prefiksu). Każde narzędzie ma własny podkatalog (`docx_na_pdf/`, `hash/`, `ocr_obraz/`, `ocr_pdf/`, `pdf_analiza/`, `pdf_tabele/`, `pdf_tekst/`, `capabilities/`, `diff/`) z pełnym pakietem: `README.md` (przegląd), `INSTRUKCJA.md` (metoda operacyjna) i `SKILL.md` (kontekst kompetencyjny — jak i dlaczego).

| Narzędzie | Funkcja | Tryb |
|---|---|---|
| `tools_pdf_analiza` | rozpoznanie struktury PDF (dokument natywny czy skan, strony, tabele) | odczyt |
| `tools_pdf_tekst` | ekstrakcja warstwy tekstowej z PDF natywnego | odczyt |
| `tools_pdf_tabele` | ekstrakcja tabel z PDF | odczyt |
| `tools_ocr_pdf` | rozpoznawanie tekstu w skanie PDF (model polski) | odczyt |
| `tools_ocr_obraz` | rozpoznawanie tekstu w obrazie (JPG, PNG, TIFF) | odczyt |
| `tools_docx_na_pdf` | skład DOCX→PDF z wiernością układu | zapis |
| `tools_hash` | suma kontrolna SHA-256 (prowenancja) | odczyt |
| `tools_diff` | porównanie wersji dokumentu | odczyt |
| `capabilities` | raport dostępności składników środowiska i katalog narzędzi serwera | odczyt |

**Składniki opcjonalne** (raportowane przez `capabilities`): `pdfplumber`, `pytesseract` z modelem `tesseract-ocr-pol`, `python-docx` oraz — do rasteryzacji skanów PDF — `pypdfium2` (zalecany: PDFium wkompilowany w wheel, bez zależności systemowych) lub alternatywnie `pdf2image`/`poppler`. Skład DOCX→PDF: LibreOffice (zmienna `SOFFICE_CMD`, gdy poza PATH), a w razie jego braku `docx2pdf` (MS Word). Brak składnika oznacza łagodną degradację — narzędzie zgłasza niedostępność, nie przerywając pracy pozostałych. Zdolności efektywne (`raster_pdf`, `ocr_pdf`, `docx_pdf`) są wprost w wyniku `capabilities`.

**Reguła PDF.** Pracę na dokumencie PDF rozpoczyna `tools_pdf_analiza`; gdy wskaże potrzebę rozpoznania tekstu — `tools_ocr_pdf`, w przeciwnym razie `tools_pdf_tekst`. Wynik ekstrakcji zasila diagnostykę akt jako materiał faktyczny.

Ścieżka decyzyjna narzędzi dokumentowych:

```mermaid
flowchart TD
    A[tools_pdf_analiza] --> Q{ocr_potrzebny?}
    Q -- nie --> T[tools_pdf_tekst]
    Q -- tak --> O[tools_ocr_pdf]
    A --> R{liczba_tabel > 0?}
    R -- tak --> TB[tools_pdf_tabele]
    T --> H[tools_hash<br/>suma kontrolna]
    O --> H
    TB --> H
    H --> C[(danaco-canvas / rejestr)]
```

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
