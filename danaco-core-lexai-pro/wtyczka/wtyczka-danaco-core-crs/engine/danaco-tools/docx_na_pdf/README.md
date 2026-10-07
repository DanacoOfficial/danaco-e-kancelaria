---
name: danaco-tools-docx-na-pdf-readme
description: >-
  Przegląd narzędzia tools_docx_na_pdf (rodzina DanacoTools): skład pisma DOCX z szablonu Danaco do PDF 1:1 przez LibreOffice headless (preferowany) z fallbackiem docx2pdf. Tryb zapisu — jedyne takie narzędzie rodziny. Miejsce w łańcuchu: po DanacoStudio (pismo DOCX), przed tools_hash (prowenancja) i DanacoDoreczenia. Degradacja kontrolowana — brak obu silników zgłasza jawny błąd, nigdy pusty wynik. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_docx_na_pdf — skład DOCX do PDF z wiernością układu

Pismo procesowe powstaje w systemie jako dokument DOCX zbudowany z szablonu Danaco. Do akt, do doręczenia i do podpisu trafia jednak w postaci PDF — formacie stabilnym, niezależnym od edytora i wiernie odwzorowującym układ. `tools_docx_na_pdf` składa DOCX do PDF **1:1**, zachowując czcionkę, marginesy, stronicowanie, nagłówki i strukturę pisma dokładnie tak, jak zaprojektowano w szablonie.

Skład jest ostatnim krokiem warstwy redakcyjnej: zamyka pismo w postaci gotowej do złożenia. Wierność układu nie jest tu kosmetyką — pismo procesowe ma utrwaloną strukturę (część wstępna, żądania, uzasadnienie A–I, załączniki), a jej zaburzenie w konwersji obniżyłoby czytelność i profesjonalny odbiór dokumentu.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | zapis (tworzy plik PDF) |
| Silnik składu | LibreOffice headless (skład 1:1 — preferowany; `SOFFICE_CMD`/`LIBREOFFICE_CMD`, gdy poza PATH) → fallback `docx2pdf` (MS Word) |
| Implementacja | `narzedzia.docx_na_pdf` |
| Poprzednik | DanacoStudio (Redaktor — pismo DOCX z szablonu) |
| Następnik | `tools_hash` (prowenancja eksportu), DanacoDoreczenia |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Jak działa

Narzędzie wykrywa LibreOffice przez zmienną `SOFFICE_CMD`/`LIBREOFFICE_CMD`, PATH oraz znane lokalizacje instalacji (m.in. `C:\Program Files\LibreOffice\program\soffice.exe`) — sam PATH nie wystarczał na Windows. Uruchamia go w trybie headless (`--convert-to pdf`) z izolowanym profilem na każdy render (limit czasu 180 s), składając wskazany DOCX do PDF w katalogu wyjściowym (domyślnie obok źródła). Silnik LibreOffice zapewnia wierne odwzorowanie układu szablonu Danaco (czcionka, struktura nagłówków, stronicowanie). Gdy LibreOffice jest niedostępny, a w systemie jest MS Word — skład wykonuje fallback `docx2pdf`. Zwraca ścieżkę gotowego PDF.

## Co zwraca

Ścieżkę do złożonego pliku PDF. Plik powstaje fizycznie w katalogu wyjściowym — to jedyne narzędzie tej rodziny działające w trybie zapisu.

## Degradacja kontrolowana

Gdy w środowisku brakuje **obu** silników (LibreOffice i `docx2pdf`), narzędzie **nie składa po cichu** — zgłasza jawny błąd, że skład jest niedostępny, i odsyła do `capabilities` (pole `docx_pdf`). Najpierw próbuje LibreOffice (skład 1:1); dopiero gdy ten zawiedzie lub nie wyprodukuje PDF — sięga po fallback `docx2pdf`. Brak wyniku nigdy nie jest udawany ścieżką do nieistniejącego pliku.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
