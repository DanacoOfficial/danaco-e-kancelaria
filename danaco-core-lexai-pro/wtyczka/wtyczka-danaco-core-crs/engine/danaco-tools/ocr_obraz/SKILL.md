---
name: danaco-ocr-obraz
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_ocr_obraz: dlaczego wynik OCR jest materiałem roboczym, nie ustaleniem faktycznym, dopóki nie zweryfikowano go wobec oryginału — zwłaszcza przy zdjęciach telefonem, gorszej jakości niż skan. Tłumaczy rolę miary ufności jako sygnału decyzyjnego, kiedy wyłączyć preprocessing dla obrazów już czystych, oraz granicę między tym narzędziem (pojedynczy obraz) a tools_ocr_pdf (wielostronicowy skan).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_ocr_obraz

## Identyfikator kanonalny

`danaco-tools-ocr-obraz`

## Rola

Zamienia pojedynczy obraz (zdjęcie, kadr, skan jednostronicowy) w tekst rozpoznany modelem języka polskiego. Punkt wejścia materiału fotograficznego do diagnostyki akt — bez niego dokument sfotografowany telefonem pozostałby dla systemu nieczytelnym plikiem binarnym.

## Dlaczego wynik jest roboczy, nie ostateczny

OCR na fotografii różni się jakościowo od OCR na skanie: oświetlenie, kąt, cień, rozdzielczość aparatu wprowadzają szum, którego skaner nie ma. Rozpoznanie może więc zwrócić tekst poprawny w 95%, z pojedynczymi literówkami w miejscach krytycznych (kwota, data, nazwisko). Miara ufności (`ocen_ufnosc`) nie usuwa tego ryzyka — **kwantyfikuje** je, dając liczbę, na podstawie której można zdecydować, czy odczyt wystarczy do dalszej pracy, czy wymaga konfrontacji z oryginałem przed użyciem w ustaleniu faktycznym.

## Zasady specyficzne

1. **Preprocessing pomaga typowemu skanowi, nie każdemu.** Skala szarości, wyostrzenie i kontrast poprawiają czytelność typowego zdjęcia dokumentu, ale na obrazie już czystym i kontrastowym mogą wprowadzić artefakty. `preprocessuj=false` jest właściwym wyborem dla materiału dobrej jakości.
2. **Ufność jest sygnałem progowym, nie wyrokiem.** Liczba (0–100) mówi „na ile Tesseract był pewny per słowo" — niska wartość nie znaczy „tekst jest zły", znaczy „sprawdź, zanim się na tym oprzesz".
3. **Granica z `tools_ocr_pdf`.** To narzędzie przyjmuje wyłącznie pojedynczy plik graficzny. Materiał wielostronicowy (skanowany PDF) należy do `tools_ocr_pdf`, który pracuje per strona i wiąże wynik z numerem karty akt — czego pojedynczy obraz nie ma.

## Metodyka (learning) — jak myśleć o materiale z OCR

> **Fotografia dokumentu to dowód pośredni pośredniego dowodu.** Oryginał jest dokumentem; zdjęcie jest jego odwzorowaniem; tekst OCR jest odwzorowaniem odwzorowania. Każdy krok wprowadza szansę błędu — dlatego łańcuch musi kończyć się weryfikacją, nie akceptacją tekstu OCR jako gotowego ustalenia.

**Wzorzec rozumowania.** Zdjęcie telefonem wezwania do zapłaty, fotografowane pod kątem, słabe oświetlenie. `tools_ocr_obraz(sciezka, ocen_ufnosc=true)` zwraca `ufnosc=62`, tekst zawiera kwotę „12 000 zł" — ale przy tej ufności cyfra „0" bywa myloną z „O" lub odwrotnie. Postępowanie: odczyt trafia do diagnostyki z jawną adnotacją „OCR, ufność 62 — kwota wymaga weryfikacji wobec zdjęcia źródłowego", nie jako twarde ustalenie kwoty roszczenia.

**Kontrprzykład.** Potraktować `tekst` zwrócony przez narzędzie jako ostateczne ustalenie faktyczne bez sprawdzenia `ufnosc`, bo „narzędzie zwróciło jakiś tekst, więc jest dobry". Błąd: brak zwróconego błędu nie znaczy brak ryzyka pomyłki — OCR **zawsze** zwraca jakiś tekst, nawet gdy myli się w kluczowym miejscu. **Ufność (lub jej brak) jest tym, co odróżnia materiał gotowy od materiału wymagającego weryfikacji.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
