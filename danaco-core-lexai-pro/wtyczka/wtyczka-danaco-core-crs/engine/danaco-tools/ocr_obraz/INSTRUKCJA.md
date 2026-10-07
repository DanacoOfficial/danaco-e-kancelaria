---
name: danaco-tools-ocr-obraz-instrukcja
description: >-
  Instrukcja tools_ocr_obraz: rozpoznanie tekstu w pojedynczym obrazie (JPG/PNG/TIFF) modelem pol Tesseract, z opcjonalnym preprocessingiem (skala szarości, wyostrzenie, kontrast) i opcjonalną miarą ufności. Opisuje parametry sciezka/jezyk/preprocessuj/ocen_ufnosc, walidację kodu języka, limit rozdzielczości (ochrona przed bombą dekompresji), wykrywanie tesseract_bin, degradację przy braku pytesseract/modelu pol oraz zakaz budowania pewnych ustaleń bez weryfikacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_ocr_obraz

## Przeznaczenie
Rozpoznanie tekstu w pojedynczym pliku graficznym (JPG/PNG/TIFF) modelem języka polskiego, z opcjonalnym przygotowaniem obrazu i opcjonalną miarą ufności — tak by treść fotografii lub skanu obrazowego stała się materiałem faktycznym.

## Kiedy uruchomić
- Gdy do sprawy wpływa dokument jako obraz (zdjęcie pisma, kadr korespondencji, skan jednostronicowy).
- **Dla skanowanego PDF** użyj `tools_ocr_pdf` (praca per strona), nie tego narzędzia.

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka` | tekst | — (wymagany) | ścieżka do obrazu JPG/PNG/TIFF |
| `jezyk` | tekst | `pol` | kod modelu Tesseract; walidowany wzorcem `[a-z]{3}(+[a-z]{3})*` (np. `pol`, `pol+eng`) — inny format odrzucany przed wywołaniem silnika |
| `preprocessuj` | logiczny | prawda | przygotowanie obrazu (skala szarości, wyostrzenie, kontrast +50%) |
| `ocen_ufnosc` | logiczny | fałsz | obliczenie średniej ufności rozpoznania per słowo (wolniejsze — dodatkowy przebieg Tesseract) |

Obraz przekraczający limit ok. 64 megapikseli jest odrzucany przed rozpoznaniem (obrona przed bombą dekompresji) — zmniejsz rozdzielczość źródła, jeśli trafisz na ten limit.

## Wyjście
| Pole | Znaczenie |
|---|---|
| `sciezka`, `jezyk` | identyfikacja i model |
| `tekst` | rozpoznany tekst |
| `dlugosc` | liczba znaków tekstu |
| `preprocessing` | czy zastosowano przygotowanie obrazu |
| `ufnosc`, `liczba_slow` | (gdy `ocen_ufnosc` = prawda) średnia ufność [0–100] i liczba rozpoznanych słów |

## Metoda — kroki
1. **Wywołaj** `tools_ocr_obraz(sciezka, jezyk="pol")`. Dla materiału słabej jakości włącz `ocen_ufnosc=true`, by uzyskać miarę wiarygodności.
2. **Dla obrazu już czystego** (wyraźny, kontrastowy) rozważ `preprocessuj=false` — bywa, że przygotowanie nie poprawia, a zmienia czysty obraz.
3. **Oceń ufność:** niska wartość (`ufnosc`, skala 0–100) lub widoczne przekłamania → traktuj odczyt jako wstępny i zweryfikuj wobec oryginału przy formułowaniu ustaleń.
4. **Oznacz pochodzenie:** materiał z OCR przekazujesz diagnostyce z adnotacją o źródle obrazowym.

## Sekwencja narzędzi
1. `tools_ocr_obraz` — rozpoznanie obrazu (to narzędzie).
2. `tools_ocr_pdf` — gdy materiał okaże się wielostronicowym PDF.
3. `capabilities` — gdy narzędzie zgłasza brak składnika.

## Błędy i degradacja
- **Brak `pytesseract`/Pillow lub modelu `pol`** → komunikat o wymogu; sprawdź `capabilities` (pola `pytesseract`, `tesseract_bin`, `tesseract_pol`).
- **Plik nie istnieje** → błąd wejścia.
- **Nieprawidłowy kod języka** (np. ścieżka lub opcja zamiast kodu Tesseract) → odrzucony przed wywołaniem silnika — obrona przed przemyceniem argumentów do procesu `tesseract`.
- **Obraz przekracza limit pikseli** → jawny błąd „przekracza limit" (ochrona pamięci); zmniejsz rozdzielczość.
- **Niska ufność** → jakość obrazu, nie błąd narzędzia; nie buduj kategorycznych ustaleń bez weryfikacji.

## Zakazy
- Budowanie pewnych ustaleń na nisko ocenionym rozpoznaniu bez konfrontacji z oryginałem.
- Traktowanie braku składnika jako „obraz bez tekstu".
- Wywoływanie na wielostronicowym skanowanym PDF zamiast `tools_ocr_pdf` (to narzędzie przyjmuje wyłącznie pojedyncze obrazy).

## Wynik
Tekst obrazu z opcjonalną miarą ufności, gotowy jako materiał faktyczny (roboczy) do diagnostyki akt.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
