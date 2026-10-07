---
name: danaco-tools-pdf-analiza-readme
description: >-
  Przegląd narzędzia tools_pdf_analiza (rodzina DanacoTools): brama wejścia dokumentu PDF do sprawy — rozpoznaje strukturę (natywny/skan), metadane i tabele, rozstrzyga dalszą ścieżkę ekstrakcji. Tylko-odczyt, wymaga pdfplumber. Konsument wyniku: DanacoDiagnostic i reguła wyboru ścieżki PDF. Degradacja kontrolowana — brak biblioteki zgłasza jawny komunikat. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_pdf_analiza — analiza struktury dokumentu PDF

Pierwsze narzędzie, po które sięga system, otrzymując dokument PDF z akt. Zanim ktokolwiek wyciągnie z dokumentu choć jedno zdanie, trzeba wiedzieć, **z czym mamy do czynienia**: ile stron, czy to PDF natywny (z warstwą tekstową), czy skan wymagający rozpoznania (OCR), jakie nosi metadane i ile zawiera tabel. Bez tego rozpoznania ekstrakcja tekstu jest ślepa — `tools_pdf_tekst` na skanie zwróci pustkę, a `tools_ocr_pdf` na dokumencie natywnym zmarnuje czas i obniży wierność.

`tools_pdf_analiza` jest **bramą wejścia dokumentu do sprawy**. Jego wynik rozstrzyga, którą ścieżką poprowadzić ekstrakcję, i zasila diagnostykę akt rzetelną informacją o materiale źródłowym.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | tylko-odczyt (nie modyfikuje pliku) |
| Składnik wymagany | `pdfplumber` |
| Limity obronne | plik ≤ 512 MB, dokument ≤ 5000 stron |
| Implementacja | `pdf_parser.analizuj_pdf` |
| Konsument wyniku | DanacoDiagnostic (Analityk akt), reguła wyboru ścieżki PDF |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Co zwraca

Raport struktury dokumentu: rozmiar, liczba stron, wykaz stron z tekstem i bez tekstu, ocena `tekst_natywny` (czy ponad połowa stron ma warstwę tekstową), ocena `ocr_potrzebny` (czy ponad połowa stron to skany), liczba wykrytych tabel oraz metadane (tytuł, autor, producent, twórca, daty utworzenia i modyfikacji). Pełna specyfikacja pól — w `INSTRUKCJA.md`.

## Reguła wyboru ścieżki

Analiza nie jest celem samym w sobie — jest **decyzją o dalszym kroku**:

- `ocr_potrzebny = false` (dokument natywny) → ekstrakcja przez `tools_pdf_tekst`;
- `ocr_potrzebny = true` (przewaga skanów) → rozpoznanie tekstu przez `tools_ocr_pdf`;
- `liczba_tabel > 0` → rozważ `tools_pdf_tabele` dla danych tabelarycznych (rozliczenia, wykazy załączników).

## Degradacja kontrolowana

Gdy w środowisku brakuje `pdfplumber`, narzędzie zgłasza tę niedostępność wprost (kontrolą jest `capabilities`), nie udając wyniku. Brak składnika nie przerywa pracy pozostałych narzędzi — wstrzymuje wyłącznie ścieżkę PDF, którą prowadzący może uzupełnić, instalując bibliotekę. Plik powyżej limitu rozmiaru/stron jest odrzucany jawnym błędem, zanim rozpocznie się analiza (ochrona pamięci przed niezaufanym PDF).

Pełna metoda operacyjna — `INSTRUKCJA.md`. Kontekst kompetencyjny (jak i dlaczego) — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
