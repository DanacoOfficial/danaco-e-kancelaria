---
name: danaco-capabilities
user-invocable: false
description: >-
  Kontekst kompetencyjny capabilities: dlaczego trzeba sprawdzać zdolność efektywną (np. ocr_pdf), nie pojedynczy składnik, gdy oceniasz czy narzędzie zadziała — łańcuchy degradacji celowo mają więcej niż jedną drogę. Tłumaczy dlaczego to narzędzie jest jedynym dopuszczalnym źródłem liczby narzędzi w dokumentacji zamiast cytowania jej na sztywno, oraz jak czytać awarie_rejestracji przy podejrzeniu brakującej rodziny narzędzi.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: capabilities

## Identyfikator kanonalny

`danaco-tools-capabilities`

## Rola

Punkt diagnozy przed pracą i przy każdej awarii degradacji: co środowisko potrafi, i co serwer w ogóle oferuje. Jedyne narzędzie rodziny bez prefiksu `tools_` — bo nie operuje na dokumencie, tylko na samym systemie.

## Dlaczego zdolność efektywna, nie pojedynczy składnik

Pytanie „czy `tools_ocr_pdf` zadziała" nie jest równoważne pytaniu „czy `pdf2image` jest zainstalowany" — bo rasteryzacja PDF→obraz ma **trzy** niezależne ścieżki (`pypdfium2`, `pdf2image`, `pdftoppm`), z których wystarczy jedna. Sprawdzanie pojedynczej flagi prowadzi do fałszywego wniosku „OCR niedostępny", gdy w rzeczywistości działa przez inny backend. Pola efektywne (`raster_pdf`, `ocr_pdf`, `docx_pdf`) istnieją właśnie po to, by odpowiadać na pytanie o **wynik**, nie o pojedynczą zależność.

## Zasady specyficzne

1. **`liczba_narzedzi` jest liczona na żywo, nigdy cytowana na sztywno.** Rejestr narzędzi rośnie wraz z rozwojem serwera — dokumentacja, która podaje sztywną liczbę, gwarantowanie się zdezaktualizuje. `capabilities` jest jedynym miejscem, które nie może się pomylić, bo liczy w locie.
2. **`awarie_rejestracji` to sygnał architektoniczny, nie kosmetyczny.** Niepusta lista oznacza, że cała rodzina narzędzi nie zarejestrowała się przy starcie serwera — praca z tą rodziną jest niemożliwa, nie tylko zdegradowana.
3. **`tesseract_pol = null` to inny stan niż `false`.** `null` oznacza „nie udało się ustalić listy modeli" (np. binarka nie odpowiada na `--list-langs`) — narzędzie świadomie **nie degraduje** wtedy `ocr_pdf`, bo brak informacji nie jest tym samym co potwierdzony brak modelu.

## Metodyka (learning) — jak myśleć o diagnozie środowiska

> **Diagnoza przed pracą jest tańsza niż odkrycie braku w połowie zadania.** Wywołanie `capabilities` kosztuje ułamek sekundy; odkrycie w środku przetwarzania 200-stronicowych akt, że brakuje modelu `pol`, kosztuje przerwaną pracę i utracony czas.

**Wzorzec rozumowania.** Nowe środowisko, pierwsza sesja pracy nad sprawą ze skanowanymi aktami. `capabilities()` zwraca `pdf2image=false`, `pypdfium2=true`, `pdftoppm=false`, `raster_pdf=true`, `pytesseract=true`, `tesseract_pol=true`, `ocr_pdf=true`. Wniosek: OCR zadziała mimo braku dwóch z trzech backendów rasteryzacji — `pypdfium2` wystarcza. Nie ma potrzeby instalować poppler.

**Kontrprzykład.** Zobaczyć `pdf2image=false` w wyniku i przedwcześnie zgłosić „OCR niedostępny w tym środowisku", bez sprawdzenia `raster_pdf`/`ocr_pdf`. Błąd: pojedyncza nieobecna biblioteka nie oznacza braku zdolności, gdy łańcuch degradacji ma alternatywę. **Zawsze czytaj pole efektywne, zanim wyciągniesz wniosek o brakującej funkcji.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
