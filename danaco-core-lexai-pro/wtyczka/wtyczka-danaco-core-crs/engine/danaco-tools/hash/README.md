---
name: danaco-tools-hash-readme
description: >-
  Przegląd narzędzia tools_hash (rodzina DanacoTools): suma kontrolna SHA-256 pliku jako niepodrabialny odcisk zawartości — mechanizm prowenancji wersji dokumentu i eksportu pisma. Tylko-odczyt, bez zależności zewnętrznych. Miejsce w łańcuchu: po wprowadzeniu dokumentu lub po tools_docx_na_pdf, przed rejestracją w DanacoRejestr. Różny odcisk dwóch plików kieruje do tools_diff. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_hash — suma kontrolna dokumentu (prowenancja)

Zaufanie do akt opiera się na pewności, że dokument, który analizowano, jest dokładnie tym, który wprowadzono do sprawy — i że pismo wyeksportowane do podpisu nie zmieniło się po drodze. `tools_hash` liczy sumę kontrolną SHA-256 pliku: jednoznaczny, niepodrabialny odcisk jego zawartości. Dwa pliki o identycznej treści dają identyczny odcisk; najmniejsza zmiana treści zmienia odcisk całkowicie.

To narzędzie prowenancji warstwy dokumentowej. Domyka zasadę weryfikowalności na poziomie plików: każda wersja dokumentu wprowadzona do akt i każdy eksport pisma otrzymują odcisk, dzięki czemu integralność materiału jest sprawdzalna, a nie deklarowana.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | tylko-odczyt |
| Składnik wymagany | brak (biblioteka standardowa) |
| Implementacja | `narzedzia.hash_pliku` |
| Konsument wyniku | DanacoRejestr (rejestracja wersji i eksportów) |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Co zwraca

Odcisk pliku: ścieżkę, sumę kontrolną SHA-256 (zapis szesnastkowy) oraz rozmiar w bajtach. Trójka ta jednoznacznie identyfikuje wersję dokumentu i pozwala wykryć każdą jego zmianę.

## Gdzie się wpina

- **Wejście dokumentu:** odcisk wersji dokumentu wprowadzanej do sprawy — punkt odniesienia, gdyby później pojawiła się inna wersja tego samego pisma.
- **Eksport pisma:** odcisk złożonego PDF (`tools_docx_na_pdf`) rejestrowany w aktach — DanacoRejestr utrwala wersję eksportu wraz z jej sumą kontrolną.
- **Porównanie wersji:** różny odcisk dwóch plików potwierdza, że treść się różni, jeszcze przed analizą różnicy (`tools_diff`).

## Degradacja

Narzędzie nie zależy od składników opcjonalnych — działa zawsze, o ile plik istnieje. Brak pliku zgłasza jawnym błędem.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
