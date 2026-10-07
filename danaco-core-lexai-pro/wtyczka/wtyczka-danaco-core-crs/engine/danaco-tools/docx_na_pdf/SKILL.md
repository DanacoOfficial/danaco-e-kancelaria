---
name: danaco-docx-na-pdf
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_docx_na_pdf: dlaczego wierność układu 1:1 przy składzie DOCX→PDF ma znaczenie prawne, nie estetyczne — struktura pisma procesowego (część wstępna, żądania, uzasadnienie A–I, załączniki) musi pozostać czytelna i policzalna po konwersji. Tłumaczy wybór LibreOffice nad docx2pdf jako domyślnego silnika, ryzyko składania wersji roboczej oraz obowiązek weryfikacji układu i prowenancji przed wprowadzeniem eksportu do akt.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_docx_na_pdf

## Identyfikator kanonalny

`danaco-tools-docx-na-pdf`

## Rola

Ostatni krok warstwy redakcyjnej: zamienia zatwierdzone pismo DOCX w PDF wierny układowi szablonu Danaco, gotowy do zapisu w aktach, podpisu i doręczenia. Jedyne narzędzie rodziny `tools_*` działające w trybie zapisu — reszta jest tylko-do-odczytu.

## Dlaczego wierność 1:1 to sprawa prawna, nie estetyczna

Pismo procesowe ma utrwaloną strukturę: część wstępna, żądania, uzasadnienie w sekcjach A–I, załączniki. Sąd i strona przeciwna czytają je w tej strukturze — powołanie się na „uzasadnienie, punkt D" zakłada, że punkt D w PDF odpowiada punktowi D w DOCX. Konwersja, która przesuwa stronicowanie, rozsypuje nagłówki sekcji albo zmienia numerację załączników, nie jest kosmetycznym uszczerbkiem — psuje odniesienia, na których opiera się czytelność i wiarygodność pisma. Dlatego narzędzie wybiera LibreOffice (skład 1:1) jako silnik domyślny, a `docx2pdf` (MS Word) traktuje jako fallback dopiero, gdy LibreOffice jest niedostępny.

## Zasady specyficzne

1. **Skład nie jest korektą.** Narzędzie utrwala dokładnie to, co jest w pliku DOCX — błąd merytoryczny czy stylistyczny przechodzi do PDF bez zmian. Dlatego wejściem musi być wersja zatwierdzona (po briefie i audycie), nie robocza.
2. **Weryfikacja układu po konwersji nie jest opcjonalna.** Nawet przy silniku 1:1 warto otworzyć wynikowy PDF i potwierdzić, że struktura A–I, stronicowanie i nagłówki się zgadzają — zwłaszcza przy nietypowych elementach szablonu (tabele, złożone nagłówki).
3. **Eksport bez prowenancji to eksport bez dowodu tożsamości.** Suma kontrolna (`tools_hash`) złożonego PDF jest tym, co pozwala później jednoznacznie stwierdzić, że dokument w aktach jest tym samym plikiem, który przeszedł skład — nie wersją podmienioną czy przypadkowo nadpisaną.

## Metodyka (learning) — jak myśleć o tym kroku

> **Skład to punkt bez odwrotu redakcyjnego.** Do tego momentu pismo żyje jako edytowalny DOCX — łatwo poprawić literówkę czy przesunąć akapit. Po złożeniu do PDF i wprowadzeniu do akt każda zmiana wymaga nowej wersji, nowego eksportu i nowej prowenancji. Dlatego kolejność „brief → audyt → dopiero skład" nie jest formalnością: to gwarancja, że materiał utrwalany w PDF jest już ostateczny.

**Wzorzec rozumowania.** Pismo z 40-stronicowym uzasadnieniem, sekcja D zawiera tabelę rozliczeń wklejoną z Excela. Przed składem: sprawdzić `capabilities` (`docx_pdf`), bo tabele są elementem, na którym różnice silników (LibreOffice vs. docx2pdf) ujawniają się najczęściej (siatka, szerokości kolumn). Po składzie: otworzyć PDF i porównać stronę z tabelą 1:1 z DOCX, nie tylko policzyć strony.

**Kontrprzykład.** Złożyć pismo do PDF od razu po wygenerowaniu przez DanacoStudio, bez brief/audytu, „bo i tak trzeba będzie poprawić". Błąd: PDF trafia do dalszego obiegu (podgląd klienta, wstępna weryfikacja) jako *de facto* wersja robocza bez oznaczenia — a przy braku odrębnej prowenancji nikt później nie odróżni, która wersja PDF odpowiada której wersji DOCX. **Skład jest krokiem finalizującym, nie roboczym podglądem.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
