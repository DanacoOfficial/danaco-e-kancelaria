---
name: danaco-tools-pdf-tekst-readme
description: >-
  Przegląd narzędzia tools_pdf_tekst (rodzina DanacoTools): ekstrakcja pełnej warstwy tekstowej z PDF natywnego, per strona, z separatorami. Tylko-odczyt, wymaga pdfplumber. Poprzednik: tools_pdf_analiza (rozpoznanie natywności). Konsument wyniku: DanacoDiagnostic. Właściwe wyłącznie dla dokumentów natywnych — na skanie zwraca pustkę, sygnał do tools_ocr_pdf. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_pdf_tekst — ekstrakcja warstwy tekstowej z PDF

Gdy `tools_pdf_analiza` rozpozna dokument jako natywny, `tools_pdf_tekst` wydobywa z niego pełną warstwę tekstową — stronę po stronie, z czytelnymi separatorami stron. To narzędzie zamienia plik PDF w **materiał faktyczny**, na którym pracuje diagnostyka akt: zdania, daty, kwoty, oświadczenia stron i ustalenia, z których rekonstruuje się stan faktyczny.

Ekstrakcja jest wierna i deterministyczna — odwzorowuje to, co rzeczywiście zapisano w dokumencie, bez interpretacji. Strony bez tekstu są pomijane, więc wynik nie zawiera pustych sekcji; jeśli dokument okaże się skanem, sygnałem jest ubogi rezultat — wtedy właściwą drogą jest `tools_ocr_pdf`.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | tylko-odczyt |
| Składnik wymagany | `pdfplumber` |
| Implementacja | `pdf_parser.ekstraktuj_tekst` |
| Poprzednik | `tools_pdf_analiza` (rozpoznanie natywności) |
| Konsument wyniku | DanacoDiagnostic (Analityk akt) |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Co zwraca

Pełny tekst dokumentu jako ciąg znaków, z separatorem stron w postaci `--- STRONA n ---` (format konfigurowalny parametrem `separator_stron`). Strony bez treści są pomijane, dzięki czemu materiał jest gęsty i gotowy do dalszej analizy. Separator pozwala każde ustalenie odnieść do konkretnej strony akt — co jest istotne przy powoływaniu dowodu z dokumentu (k. … akt).

## Warunek poprawnego użycia

Narzędzie jest właściwe **tylko dla dokumentów natywnych**. Uruchomione na skanie zwróci pustkę lub szczątkowy tekst — to nie błąd narzędzia, lecz sygnał, że dokument wymaga rozpoznania (`tools_ocr_pdf`). Dlatego `tools_pdf_analiza` zawsze poprzedza `tools_pdf_tekst` — natywność trzeba potwierdzić, zanim ma sens sięgać po ekstrakcję tekstu.

## Degradacja kontrolowana

Brak `pdfplumber` skutkuje jawnym komunikatem o wymogu biblioteki (kontrola: `capabilities`), nie pustym wynikiem.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
