---
name: danaco-ocr-pdf
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_ocr_pdf: dlaczego OCR per strona (nie jednym przebiegiem na cały PDF) jest właściwym projektem — łączy tekst z numerem karty akt i pozwala ograniczyć zakres na dużych aktach. Tłumaczy hierarchię backendów rasteryzacji (pypdfium2 nad pdf2image/pdftoppm), kiedy podnieść dpi ponad domyślne 300, oraz dlaczego średnia liczba znaków na stronie jest szybszym sygnałem jakości niż czytanie całego wyniku.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_ocr_pdf

## Identyfikator kanonalny

`danaco-tools-ocr-pdf`

## Rola

Zamienia skanowane akta sądowe w tekst przeszukiwalny i cytowalny, strona po stronie. Bez tego narzędzia znaczna część materiału procesowego (pisma wpływające, doręczenia, dokumenty urzędowe) pozostałaby dla systemu nieprzezroczystym obrazem.

## Dlaczego per strona, nie cały dokument naraz

Praca strona po stronie nie jest ograniczeniem technicznym — jest **decyzją projektową**. Każdy fragment tekstu musi dać się odnieść do konkretnej karty akt (k. … akt) przy powoływaniu dowodu z dokumentu; jeden zlepiony tekst całego PDF zgubiłby tę granicę. Dodatkowo praca per strona pozwala ograniczyć OCR do wskazanego zakresu (`od_strony`/`do_strony`) — istotne przy aktach liczących setki stron, gdzie tylko część jest skanem wymagającym rozpoznania.

## Zasady specyficzne

1. **Hierarchia backendów rasteryzacji nie jest przypadkowa.** `pypdfium2` jest preferowany, bo nie wymaga żadnych zależności systemowych (PDFium wkompilowany w wheel) — działa od razu po `pip install`. `pdf2image` i `pdftoppm` wymagają poppler zainstalowanego w systemie; są zapasowe, nie pierwszym wyborem.
2. **DPI to kompromis jakość/czas.** 300 dpi to standard wystarczający dla typowych akt. Podniesienie do 400+ ma sens dla bardzo słabych skanów (drobny druk, wyblakły tekst), ale wydłuża czas rozpoznania proporcjonalnie do liczby pikseli.
3. **Średnia znaków na stronie to szybki termometr, nie diagnoza.** Rażąco niska wartość (np. kilkanaście znaków na gęsto zapisanej stronie) sygnalizuje problem — ale przyczyną może być zarówno zła jakość skanu, jak i strona rzeczywiście pusta (np. odwrót kartki). Sprawdź, zanim wyciągniesz wniosek.

## Metodyka (learning) — jak myśleć o zakresie i jakości

> **OCR na skanie to rekonstrukcja, nie odczyt.** W przeciwieństwie do PDF natywnego, gdzie tekst jest zapisany wprost, tutaj każdy znak jest **odgadnięciem** modelu na podstawie pikseli. Im gorsza jakość źródła, tym większa szansa, że odgadnięcie się myli — dlatego materiał z OCR zawsze wchodzi do systemu z adnotacją pochodzenia, nigdy jako pewnik na równi z tekstem natywnym.

**Wzorzec rozumowania.** Akta liczą 240 stron, z czego `tools_pdf_analiza` wskazuje `ocr_potrzebny=true` tylko dla stron 180–210 (reszta to dokumenty natywne już obsłużone przez `tools_pdf_tekst`). Zamiast OCR-ować cały dokument, wywołaj `tools_ocr_pdf(sciezka, od_strony=180, do_strony=210)` — szybciej, taniej obliczeniowo, i bez ryzyka przekroczenia limitu stron na jedno wywołanie.

**Kontrprzykład.** OCR-ować cały 240-stronicowy dokument „dla pewności", mimo że większość stron ma już warstwę tekstową z `tools_pdf_tekst`. Błąd: marnuje czas, a na stronach natywnych OCR bywa **mniej** wierny niż bezpośrednia ekstrakcja tekstu (błędy rozpoznania tam, gdzie tekst był już dostępny bezbłędnie). **Zakres OCR powinien pokrywać dokładnie to, co `tools_pdf_analiza` oznaczył jako skan — nie więcej.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
