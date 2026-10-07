---
name: danaco-tools-diff-readme
description: >-
  Przegląd narzędzia tools_diff (rodzina DanacoTools): różnica tekstowa dwóch dokumentów (.txt/.md/.docx) w formacie unified diff z licznikiem zmian. Tylko-odczyt. Poprzednik: tools_hash (stwierdzenie, że wersje się różnią). Wymaga python-docx tylko dla plików .docx. Wynik diff obcięty do 400 linii, liczniki dodane/usuniete zawsze pełne. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_diff — różnica między dwoma dokumentami

`tools_hash` stwierdza, że dwie wersje dokumentu różnią się treścią. `tools_diff` odpowiada na następne pytanie: **czym konkretnie**. Zwraca różnicę w standardowym formacie unified diff — linie dodane, usunięte, z kontekstem — wraz z prostymi licznikami, które od razu pokazują skalę zmiany.

Narzędzie jest uniwersalne w obrębie tekstu: obsługuje pliki `.txt` i `.md` wprost, a dla `.docx` samo ekstrahuje tekst akapitów przed porównaniem — nie trzeba osobno konwertować dokumentu do formatu tekstowego.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | tylko-odczyt |
| Składnik wymagany | `python-docx` — tylko wtedy, gdy porównywany plik ma rozszerzenie `.docx` |
| Implementacja | `narzedzia.diff_dokumentow` |
| Poprzednik | `tools_hash` (stwierdzenie, że wersje się różnią) |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Jak działa

Oba pliki są zamieniane na czysty tekst (dla `.docx` — konkatenacja tekstu akapitów; dla innych rozszerzeń — odczyt jako UTF-8), a następnie porównywane linia po linii algorytmem unified diff z biblioteki standardowej. Z wyniku liczone są dwa liczniki (linie dodane, linie usunięte), a sam tekst różnicy jest ucinany do pierwszych 400 linii — wystarczające dla oceny charakteru zmiany, nawet gdy dokumenty są duże.

## Co zwraca

Liczbę linii dodanych i usuniętych oraz tekst różnicy w formacie unified diff (nagłówki z nazwami plików, bloki kontekstu, linie `+`/`-`). Liczniki są zawsze pełne i dokładne, nawet gdy sam tekst `diff` jest ucięty przy bardzo dużej różnicy.

## Degradacja kontrolowana

Brak `python-docx` blokuje wyłącznie porównania obejmujące plik `.docx` — pliki `.txt`/`.md` porównują się bez tej zależności. Kontrola dostępności: `capabilities` (`python_docx`). Plik binarny inny niż `.docx` nie jest wykrywany jako niewłaściwy format — zostanie odczytany jako tekst z zastępowaniem nieprawidłowych znaków, co daje bezwartościowy wynik bez zgłoszenia błędu.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
