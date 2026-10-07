---
name: danaco-pdf-analiza
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_pdf_analiza: dlaczego decyzja natywny/skan musi poprzedzać każdą ekstrakcję, nie następować po niej — pusty wynik tools_pdf_tekst na skanie i utracona wierność OCR na dokumencie natywnym to koszty pominięcia tego kroku. Tłumaczy próg 50% jako heurystykę większościową, kiedy podnieść prog_pustej_strony, oraz dlaczego liczba_tabel nie jest opcjonalnym dodatkiem, lecz sygnałem dla WPS i kosztorysu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_pdf_analiza

## Identyfikator kanonalny

`danaco-tools-pdf-analiza`

## Rola

Pierwszy kontakt systemu z każdym dokumentem PDF — rozpoznaje, z czym ma do czynienia, zanim ktokolwiek spróbuje wyciągnąć z niego treść. Decyzja podjęta tutaj (`ocr_potrzebny`) determinuje, które narzędzie przejmie dokument dalej.

## Dlaczego analiza musi być pierwsza, nie ostatnia

Ekstrakcja tekstu bez wcześniejszej analizy to zgadywanie: `tools_pdf_tekst` na skanie zwróci pustkę (nie ma warstwy tekstowej do wyciągnięcia), a `tools_ocr_pdf` na dokumencie natywnym zmarnuje czas obliczeniowy i — paradoksalnie — może dać **gorszy** wynik niż bezpośrednia ekstrakcja (OCR wprowadza własny szum tam, gdzie tekst był już dostępny bezbłędnie). `tools_pdf_analiza` eliminuje to zgadywanie jedną, tanią operacją na początku.

## Zasady specyficzne

1. **Próg 50% to heurystyka większościowa, nie absolutna.** Dokument mieszany (część stron natywna, część skanowana) dostaje jedną etykietę `tekst_natywny`/`ocr_potrzebny` opartą na przewadze — pojedyncze strony przeciwnego typu nie znikają, są widoczne w `strony_z_tekstem`/`strony_bez_tekstu` i wymagają uzupełnienia drugim narzędziem dla brakującego zakresu.
2. **`prog_pustej_strony` koryguje fałszywe alarmy.** Strona z gęstą stopką prawną i niewielką ilością właściwego tekstu może dać niewiele znaków — jeśli to typowe dla całego dokumentu, warto podnieść próg, by nie zaliczyć takich stron jako „skan".
3. **`liczba_tabel` to nie ciekawostka, to trasa.** Wartość większa od zera oznacza, że w dokumencie są dane, które przy ekstrakcji zwykłym tekstem rozsypałyby się w nieczytelny ciąg liczb — sygnał, by zaplanować `tools_pdf_tabele` zamiast polegać wyłącznie na tekście.

## Metodyka (learning) — jak myśleć o pierwszym kontakcie z dokumentem

> **Rozpoznanie przed działaniem jest tańsze niż naprawianie błędnego działania.** Koszt jednej analizy strukturalnej jest ułamkiem kosztu OCR całego dokumentu — a błędna ścieżka (OCR na natywnym, tekst na skanie) i tak wymusi powrót do tego samego punktu decyzyjnego, tylko później i drożej.

**Wzorzec rozumowania.** Nowy dokument trafia do sprawy: 60 stron, nieznane pochodzenie. `tools_pdf_analiza` zwraca `liczba_stron=60`, `ocr_potrzebny=true` dla stron 1–45 (skan doręczenia), `false` dla stron 46–60 (natywny załącznik). Postępowanie: `tools_ocr_pdf(sciezka, od_strony=1, do_strony=45)` dla części skanowanej, `tools_pdf_tekst(sciezka)` dla całości (puste sekcje dla stron 1–45 są pomijane automatycznie) — dwa narzędzia, jeden dokument, żadnej pracy zmarnowanej na złej ścieżce.

**Kontrprzykład.** Zobaczyć plik `.pdf` i od razu wywołać `tools_pdf_tekst`, „bo to PDF, więc ma tekst". Błąd: rozszerzenie pliku nic nie mówi o tym, czy ma warstwę tekstową — skan zapisany jako PDF wygląda identycznie z zewnątrz. **Rozszerzenie pliku i charakter jego zawartości to dwa różne pytania; tylko `tools_pdf_analiza` odpowiada na drugie.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
