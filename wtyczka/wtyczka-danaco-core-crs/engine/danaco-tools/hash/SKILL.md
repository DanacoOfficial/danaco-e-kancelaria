---
name: danaco-hash
user-invocable: false
description: >-
  Kontekst kompetencyjny tools_hash: dlaczego odcisk SHA-256, nie nazwa czy data pliku, jest jedynym dopuszczalnym dowodem tożsamości dokumentu w aktach — nazwa i data zmieniają się przy zwykłej kopii, treść nie musi. Tłumaczy obowiązek odciskania każdej wersji wprowadzanej do sprawy i każdego eksportu pisma, oraz kiedy rozbieżność odcisków powinna skierować do tools_diff zamiast do ręcznego porównania „na oko".
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md narzędzia: tools_hash

## Identyfikator kanonalny

`danaco-tools-hash`

## Rola

Narzędzie prowenancji: nadaje dokumentowi lub eksportowi jednoznaczny, niepodrabialny odcisk treści. Nie analizuje, nie interpretuje — tylko stwierdza, jednoznacznie, czy dwa pliki mają identyczną zawartość.

## Dlaczego nazwa i data nie wystarczą

Nazwa pliku i data modyfikacji to metadane systemu plików — zmieniają się przy zwykłej kopii, przeniesieniu czy nawet otwarciu i zapisaniu bez zmian w niektórych edytorach. Żadne z nich nie mówi nic o **treści**. SHA-256 jest odwrotnością: dwa pliki o identycznej treści dają identyczny odcisk niezależnie od nazwy czy daty; najmniejsza zmiana treści (jeden znak) zmienia odcisk całkowicie i nieprzewidywalnie. Dlatego w aktach dowodem tożsamości dokumentu jest odcisk, nie etykieta.

## Zasady specyficzne

1. **Odcisk przy wejściu, odcisk przy eksporcie.** Dokument wchodzący do sprawy dostaje odcisk jako punkt odniesienia. Eksport pisma (`tools_docx_na_pdf`) dostaje odcisk jako dowód, że to, co trafiło do akt, jest tym, co faktycznie wyeksportowano — nie wersją nadpisaną w międzyczasie.
2. **Rozbieżność odcisków to sygnał, nie wyrok.** Różny `sha256` między dwiema wersjami stwierdza fakt (treść się różni), ale nie mówi, **czym się różni** — to pytanie do `tools_diff`, nie do ponownego przeliczenia odcisku.
3. **Brak degradacji częściowej.** W przeciwieństwie do narzędzi OCR/PDF, `tools_hash` nie ma trybu „ograniczonej jakości" — działa zawsze identycznie, jedynym warunkiem błędu jest brak pliku.

## Metodyka (learning) — jak myśleć o odcisku

> **Odcisk zastępuje zaufanie dowodem.** Bez niego stwierdzenie „to ta sama wersja pisma, którą zatwierdzono" jest deklaracją — ktoś musi w nią uwierzyć. Z odciskiem jest sprawdzalnym faktem: każdy może przeliczyć SHA-256 pliku i porównać z zapisanym w rejestrze sprawy.

**Wzorzec rozumowania.** Pismo złożone do PDF trzy tygodnie temu ma zarejestrowany odcisk `a1b2…`. Dziś ktoś pyta, czy PDF leżący na dysku klienta to na pewno ta sama wersja, która poszła do sądu. Zamiast porównywać wizualnie (czasochłonne, zawodne) — policz `tools_hash` na pliku klienta i porównaj z `a1b2…` w rejestrze. Zgodność = dowód tożsamości bez otwierania dokumentu.

**Kontrprzykład.** Uznać dwa pliki za tę samą wersję, bo mają tę samą nazwę i podobny rozmiar w bajtach. Błąd: rozmiar w bajtach też jest metadanym — dwa różne dokumenty mogą mieć przypadkowo zbliżony rozmiar, a jeden znak różnicy w treści nie zmieni go wcale. **Tylko SHA-256 rozstrzyga tożsamość treści; wszystko inne to poszlaka.**

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
