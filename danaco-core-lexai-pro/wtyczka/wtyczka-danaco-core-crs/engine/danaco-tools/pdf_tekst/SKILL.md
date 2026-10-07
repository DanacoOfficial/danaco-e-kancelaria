---
name: danaco-pdf-tekst
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_pdf_tekst: dlaczego pusty wynik na PDF natywnym jest sygnałem błędnej kolejności (analiza pominięta), nie awarią narzędzia. Tłumaczy dlaczego ekstrakcja jest wierna, nie interpretacyjna — nie naprawia literówek ani nie normalizuje formatowania źródła, oraz jak separator stron przekłada się na odniesienie do karty akt przy powoływaniu dowodu z dokumentu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_pdf_tekst

## Identyfikator kanonalny

`danaco-tools-pdf-tekst`

## Rola

Zamienia PDF natywny w materiał faktyczny — pełny tekst dokumentu, stronicowany, gotowy do rekonstrukcji stanu faktycznego przez diagnostykę akt. Najprostsze i najszybsze narzędzie ekstrakcji rodziny, właściwe dla większości dokumentów procesowych (pisma stron, orzeczenia, korespondencja generowana cyfrowo).

## Dlaczego pusty wynik to sygnał, nie awaria

Narzędzie nie zgaduje ani nie interpretuje — wyciąga dokładnie to, co `pdfplumber` odczytuje z warstwy tekstowej strony. Jeśli ta warstwa nie istnieje (dokument jest w istocie skanem albo obrazem wklejonym jako strona PDF), wynik jest pusty lub szczątkowy **z definicji**, nie z błędu. Dlatego pusty wynik na dokumencie oznaczonym jako „natywny" nie jest powodem do debugowania narzędzia — jest powodem do ponownego sprawdzenia `tools_pdf_analiza` i przejścia na `tools_ocr_pdf` dla brakującego zakresu.

## Zasady specyficzne

1. **Ekstrakcja jest wierna, nie redakcyjna.** Literówki, niespójne formatowanie, dziwne łamania wierszy w źródle — wszystko to przechodzi do wyniku bez zmian. Narzędzie nie naprawia dokumentu, tylko go odczytuje.
2. **Separator stron to infrastruktura odniesienia, nie ozdoba.** `--- STRONA n ---` (lub format wskazany w `separator_stron`) jest jedynym mechanizmem, który pozwala później napisać „zgodnie z pismem z dnia …, k. 14 akt" zamiast powoływać się na tekst bez adresu.
3. **Dokument mieszany wymaga dwóch narzędzi, nie jednego.** Gdy część stron jest natywna, a część skanowana, `tools_pdf_tekst` da pełny tekst tylko dla części natywnej — brakujący zakres uzupełnia `tools_ocr_pdf` z odpowiednim `od_strony`/`do_strony`, nie ponowne wywołanie tego narzędzia.

## Metodyka (learning) — jak myśleć o ekstrakcji wiernej

> **Wierność ekstrakcji jest warunkiem zaufania do dalszej analizy.** Diagnostyka akt buduje na tym tekście ustalenia faktyczne — jeśli ekstrakcja coś zmieni, doda albo pominie, błąd propaguje się przez cały łańcuch rozumowania, niezauważony, bo wygląda jak „normalny" tekst.

**Wzorzec rozumowania.** Dokument oznaczony przez `tools_pdf_analiza` jako `tekst_natywny=true` (52 z 60 stron ma tekst). `tools_pdf_tekst` zwraca tekst dla tych 52 stron, z separatorami. Brakujące 8 stron (zaliczone do `strony_bez_tekstu`) to prawdopodobnie wklejone skany załączników — dla nich osobno `tools_ocr_pdf` z `od_strony`/`do_strony` wskazującym dokładnie te numery.

**Kontrprzykład.** Zobaczyć krótszy niż oczekiwano wynik i uznać, że dokument „nie ma więcej treści", bez sprawdzenia liczby stron zwróconych względem `liczba_stron` z analizy. Błąd: różnica między liczbą stron w analizie a liczbą stron z tekstem w wyniku to dokładnie ta informacja, która mówi, gdzie jest luka — **brak sprawdzenia tej różnicy to utrata części materiału bez świadomości, że coś zginęło.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
