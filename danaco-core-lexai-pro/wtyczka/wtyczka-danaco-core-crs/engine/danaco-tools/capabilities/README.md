---
name: danaco-tools-capabilities-readme
description: >-
  Przegląd narzędzia capabilities (rodzina DanacoTools): jedyne źródło prawdy o dostępności zależności środowiska (OCR/PDF/DOCX/baza LEX) i o pełnym katalogu zarejestrowanych narzędzi serwera. Bezargumentowe, tylko-odczyt. Zwraca zdolności surowe (pojedyncze biblioteki) i efektywne (łańcuchy degradacji: raster_pdf/ocr_pdf/docx_pdf). Bez zależności — działa zawsze. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# capabilities — dostępność środowiska i katalog narzędzi

Każde narzędzie rodziny `tools_*` opiera się na opcjonalnych zależnościach zewnętrznych: bibliotekach Pythona, binarkach systemowych, modelach językowych. Zamiast pozwalać, by brak jednej z nich ujawniał się dopiero jako niespodziewany błąd w środku pracy, `capabilities` odpowiada z góry: co jest dostępne, co brakuje i czy istnieje alternatywna ścieżka.

Drugą rolą tego narzędzia jest bycie **jedynym źródłem prawdy o liczbie i kształcie zarejestrowanych narzędzi serwera** — dokumentacja produktowa odsyła tu zamiast utrzymywać osobno cytowaną, łatwo nieaktualną liczbę.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`, wyjątek nazewniczy — samo `capabilities`, bez prefiksu) |
| Tryb | tylko-odczyt |
| Składnik wymagany | brak — sprawdza obecność innych, sama nie zależy od żadnego |
| Implementacja | `ServerContext.capabilities_srodowiska` (środowisko) + `RejestrNarzedzi.katalog` (narzędzia) |
| Konsument wyniku | każdy operator/agent przed pracą wymagającą OCR/PDF/DOCX; wszystkie narzędzia rodziny odsyłają tu w komunikatach degradacji |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Jak działa

Sprawdza obecność każdej opcjonalnej zależności (biblioteka Pythona przez `importlib.util.find_spec`, binarka systemowa przez wykrywanie ścieżki) i składa z nich dwie warstwy wyniku: **zdolności surowe** (czy dana biblioteka/binarka jest obecna) i **zdolności efektywne** (czy — biorąc pod uwagę łańcuch alternatyw — dana funkcja faktycznie zadziała). Osobno dołącza pełny katalog zarejestrowanych narzędzi serwera z ich trybem (RO/RW), rodziną i opisem.

## Co zwraca

Słownik łączący dostępność zależności (`pdfplumber`, `pytesseract`, `tesseract_bin`, `tesseract_pol`, backendy rasteryzacji, `python_docx`, `libreoffice`, `docx2pdf`, `numpy`, `mcp_sdk`, `lex_db`), zdolności efektywne (`raster_pdf`, `ocr_pdf`, `docx_pdf`) oraz katalog narzędzi (`narzedzia`, `liczba_narzedzi`, `awarie_rejestracji`). Pełna specyfikacja pól — w `INSTRUKCJA.md`.

## Degradacja kontrolowana

To narzędzie jest punktem odniesienia dla degradacji innych — samo nie ma trybu awaryjnego, bo nie robi nic poza sprawdzaniem. Każde wykrycie składnika jest opakowane osobno, więc awaria jednego sprawdzenia nie wpływa na pozostałe pola wyniku.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
