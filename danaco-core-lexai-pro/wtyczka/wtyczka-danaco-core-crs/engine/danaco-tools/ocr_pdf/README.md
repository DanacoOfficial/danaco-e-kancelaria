---
name: danaco-tools-ocr-pdf-readme
description: >-
  Przegląd narzędzia tools_ocr_pdf (rodzina DanacoTools): rozpoznawanie tekstu w skanowanym PDF, strona po stronie, modelem polskim Tesseract po rasteryzacji (pypdfium2/pdf2image/pdftoppm). Tylko-odczyt. Poprzednik: tools_pdf_analiza (sygnał ocr_potrzebny). Konsument wyniku: DanacoDiagnostic. Degradacja kontrolowana — brak składnika lub backendu zgłasza jawny komunikat, nigdy pusty wynik. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_ocr_pdf — rozpoznawanie tekstu w skanie PDF

Znaczna część akt sądowych to skany: pisma wpływające, doręczenia, dokumenty urzędowe, korespondencja. Taki PDF nie ma warstwy tekstowej — dla systemu jest obrazem. `tools_ocr_pdf` zamienia skanowany dokument w tekst, rozpoznając każdą stronę osobno modelem języka polskiego (Tesseract `pol`) po wcześniejszym przygotowaniu obrazu. Dzięki temu materiał ze skanu wchodzi do sprawy na równi z dokumentem natywnym i może zasilić rekonstrukcję stanu faktycznego.

To narzędzie domyka dostępność materiału: bez niego skanowane akta byłyby dla systemu nieczytelne. Rozpoznanie nie jest jednak doskonałe — jakość zależy od źródła, dlatego wynik traktuje się jako materiał roboczy, weryfikowany przy formułowaniu ustaleń.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | tylko-odczyt |
| Składniki wymagane | `pytesseract` + Pillow + model `tesseract-ocr-pol`; do rasteryzacji stron JEDEN z: `pypdfium2` (zalecany — bez zależności systemowych), `pdf2image`+`poppler`, albo `pdftoppm` |
| Implementacja | `ocr.ocr_pdf_skanowany` |
| Poprzednik | `tools_pdf_analiza` (sygnalizuje `ocr_potrzebny = true`) |
| Konsument wyniku | DanacoDiagnostic (Analityk akt) |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Jak działa

Strony PDF są konwertowane na obrazy w zadanej rozdzielczości (domyślnie 300 dpi — standard dla akt, przycinana do 72–600), każda strona przechodzi przygotowanie (konwersja do skali szarości, wyostrzenie, podniesienie kontrastu), a następnie rozpoznanie Tesseractem z modelem `pol`. Praca per strona pozwala odnieść tekst do numeru strony akt i ograniczyć rozpoznanie do wskazanego zakresu (`od_strony`/`do_strony`) — również jako sposób na obejście limitu 2000 stron OCR na jedno wywołanie.

## Co zwraca

Wynik rozpoznania: ścieżka, język, dpi, użyty backend rasteryzacji (`backend_raster`), liczba stron, tekst każdej strony z jej numerem i długością, łączna liczba znaków oraz średnia liczba znaków na stronie. Średnia jest szybkim wskaźnikiem jakości skanu — wartość rażąco niska sygnalizuje słaby materiał wejściowy.

## Degradacja kontrolowana

Brak `pytesseract`/Pillow lub modelu `pol`, względnie brak jakiegokolwiek backendu rasteryzacji (`pypdfium2`/`pdf2image`/`pdftoppm`), skutkuje jawnym komunikatem o wymogu składnika (kontrola: `capabilities`, pola `ocr_pdf`/`raster_pdf`) — nigdy nie zwraca pustego tekstu udającego wynik.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
