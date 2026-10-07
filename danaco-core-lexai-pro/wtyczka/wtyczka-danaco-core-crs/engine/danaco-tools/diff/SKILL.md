---
name: danaco-diff
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_diff: dlaczego różnica tekstowa jest osobnym pytaniem od odcisku SHA-256 — hash mówi że coś się zmieniło, diff mówi co. Tłumaczy dlaczego liczniki dodane/usuniete są bezpieczniejszym wskaźnikiem skali zmiany niż uważne czytanie obciętego wyniku, oraz ryzyko cichego, bezwartościowego wyniku przy porównaniu plików binarnych spoza .docx.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_diff

## Identyfikator kanonalny

`danaco-tools-diff`

## Rola

Odpowiada na pytanie „czym różnią się te dwie wersje", które `tools_hash` celowo pozostawia otwarte. Rozdzielenie tych dwóch narzędzi nie jest przypadkowe: stwierdzenie różnicy (tanie, jednoznaczne) i analiza różnicy (droższa, wymaga odczytania treści) to dwa różne kroki poznawcze, często potrzebne osobno.

## Dlaczego hash i diff to dwa osobne kroki

`tools_hash` odpowiada w mikrosekundach i bez czytania treści dokumentu — idealne do rutynowej kontroli tożsamości wielu plików naraz. `tools_diff` musi odczytać i porównać pełną treść obu plików — droższe, ale niosące informację, której `hash` nigdy nie da: **co konkretnie** się zmieniło. Wywoływanie `tools_diff` za każdym razem zamiast `tools_hash` marnowałoby pracę tam, gdzie wystarczy stwierdzić tożsamość; odwrotnie — poleganie tylko na `hash` zostawia pytanie „a co się zmieniło" bez odpowiedzi.

## Zasady specyficzne

1. **Liczniki są pełne, tekst diff bywa ucięty.** Przy dokumencie ze setkami zmienionych linii `dodane`/`usuniete` wciąż podają dokładną liczbę — nawet gdy sam `diff` pokazuje tylko pierwsze 400 linii. Oceniając skalę zmiany, zacznij od liczników, nie od przewijania obciętego tekstu.
2. **Format wejścia nie jest walidowany semantycznie.** Narzędzie rozpoznaje `.docx` po rozszerzeniu i ekstrahuje tekst akapitów; wszystko inne czyta jako tekst UTF-8. Plik PDF czy obraz podsunięty przez pomyłkę nie wywoła błędu — da bezsensowny wynik, bo bajty binarne zostaną odczytane z podstawieniem znaków zastępczych.
3. **Kolejność argumentów ma znaczenie interpretacyjne.** `sciezka_a` to „przed", `sciezka_b` to „po" — linie `+` w wyniku to to, co przybyło w B względem A. Odwrócenie kolejności odwraca sens znaków w diffie, nie tylko kosmetykę.

## Metodyka (learning) — jak myśleć o różnicy dwóch wersji

> **Różnica bez kontekstu jest tylko listą linii — dopiero interpretacja czyni z niej ustalenie.** Ta sama liczba zmienionych linii może oznaczać poprawkę literówki albo zmianę kwoty roszczenia o rząd wielkości. Liczniki `dodane`/`usuniete` mówią „ile", `diff` mówi „gdzie i jak" — decyzja, czy zmiana jest merytoryczna, należy do czytającego.

**Wzorzec rozumowania.** Pismo strony przeciwnej, wersja po odpowiedzi na zarzuty. `tools_hash` obu wersji różni się — wiadomo, że coś się zmieniło. `tools_diff` zwraca `dodane=3`, `usuniete=2`, a treść diff pokazuje zmianę kwoty w jednym akapicie uzasadnienia. Wniosek: zmiana merytoryczna, wymaga odrębnej analizy prawnej, nie jest kosmetyką.

**Kontrprzykład.** Zobaczyć `dodane=340`, `usuniete=338` i założyć „ogromna zmiana merytoryczna" bez przejrzenia samego `diff`. Błąd: taka liczba równie dobrze może oznaczać przeformatowanie całego dokumentu (np. zmiana szablonu, przenumerowanie akapitów) bez żadnej zmiany treści merytorycznej. **Liczniki wskazują skalę, ale tylko treść `diff` rozstrzyga charakter zmiany.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
