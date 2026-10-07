---
name: danaco-tools-pdf-tabele-readme
description: >-
  Przegląd narzędzia tools_pdf_tabele (rodzina DanacoTools): ekstrakcja tabel z PDF z zachowaniem układu wierszy i kolumn — rozliczenia, zestawienia, listy załączników. Tylko-odczyt, wymaga pdfplumber. Poprzednik: tools_pdf_analiza (sygnał liczba_tabel). Konsumenci: DanacoDiagnostic (mapa dowodowa), DanacoKoszty (WPS, kosztorys). Degradacja kontrolowana — brak biblioteki zgłasza jawny komunikat. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_pdf_tabele — ekstrakcja tabel z PDF

Część materiału procesowego nie jest prozą, lecz strukturą tabelaryczną: wykazy rozliczeń, zestawienia wpłat i zaległości, listy załączników, harmonogramy, tabele odsetkowe, salda. Czytane jako zwykły tekst rozsypują się w nieczytelny ciąg liczb. `tools_pdf_tabele` wydobywa je **z zachowaniem układu wierszy i kolumn**, tak by dane dało się zweryfikować, zsumować i powołać jako dowód z dokumentu.

To narzędzie zasila przede wszystkim wartość przedmiotu sporu, kosztorys i mapę dowodową — wszędzie tam, gdzie liczy się dokładna kwota i jej źródło w aktach.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | tylko-odczyt |
| Składnik wymagany | `pdfplumber` |
| Implementacja | `pdf_parser.ekstraktuj_tabele` |
| Poprzednik | `tools_pdf_analiza` (sygnalizuje `liczba_tabel > 0`) |
| Konsumenci wyniku | DanacoDiagnostic (mapa dowodowa), DanacoKoszty (WPS, kosztorys) |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Co zwraca

Listę tabel wykrytych w dokumencie. Każda pozycja niesie: numer strony, indeks tabeli na stronie, pełną zawartość jako wiersze (lista list), liczbę wierszy i liczbę kolumn. Tabele puste są pomijane. Dzięki numerowi strony każda wartość ma odniesienie do karty akt.

## Kiedy sięgnąć

Gdy `tools_pdf_analiza` wskaże `liczba_tabel > 0`, a sprawa wymaga danych liczbowych z dokumentu: ustalenia kwoty roszczenia, weryfikacji rozliczenia strony przeciwnej, zestawienia zaległości czy listy dowodów.

## Degradacja kontrolowana

Brak `pdfplumber` skutkuje jawnym komunikatem (kontrola: `capabilities`). Tabele o nietypowej, bezliniowej strukturze graficznej mogą nie zostać rozpoznane — wtedy dane odczytuje się z warstwy tekstowej (`tools_pdf_tekst`) lub, przy skanie, po OCR.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
