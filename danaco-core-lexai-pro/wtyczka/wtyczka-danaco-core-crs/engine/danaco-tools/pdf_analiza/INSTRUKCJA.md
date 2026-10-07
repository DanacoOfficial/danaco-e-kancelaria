---
name: danaco-tools-pdf-analiza-instrukcja
description: >-
  Instrukcja tools_pdf_analiza: pierwszy krok pracy na każdym PDF z akt — liczba stron, charakter dokumentu (natywny/skan), metadane, liczba tabel, decyzja o dalszej ścieżce ekstrakcji. Opisuje parametry sciezka/prog_pustej_strony, limity obronne (512 MB, 5000 stron), pola raportu (tekst_natywny, ocr_potrzebny, liczba_tabel), sekwencję z tools_pdf_tekst/tools_ocr_pdf/tools_pdf_tabele oraz zakaz pomijania analizy przed ekstrakcją.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_pdf_analiza

## Przeznaczenie
Rozpoznanie struktury dokumentu PDF z akt jako **pierwszy krok** każdej pracy na pliku PDF: ustalenie liczby stron, charakteru dokumentu (natywny / skan), metadanych i obecności tabel. Wynik decyduje o ścieżce ekstrakcji.

## Kiedy uruchomić
- Zawsze jako pierwsze narzędzie na nowym dokumencie PDF, przed `tools_pdf_tekst`, `tools_ocr_pdf` lub `tools_pdf_tabele`.
- Przy ponownym wczytaniu dokumentu, jeśli zmieniono jego wersję (porównaj sumę kontrolną `tools_hash`).

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka` | tekst | — (wymagany) | ścieżka do pliku PDF |
| `prog_pustej_strony` | liczba | 50 | minimalna liczba znaków, by uznać stronę za „z tekstem"; poniżej — strona traktowana jak skan |

Limity obronne wbudowane w narzędzie (chronią pamięć/CPU przed niezaufanym PDF): plik powyżej **512 MB** i dokument powyżej **5000 stron** są odrzucane jawnym błędem, zanim rozpocznie się właściwa analiza.

## Wyjście (pola raportu)
| Pole | Znaczenie |
|---|---|
| `sciezka`, `rozmiar_kb` | identyfikacja i rozmiar pliku |
| `liczba_stron` | łączna liczba stron |
| `strony_z_tekstem`, `liczba_stron_z_tekstem` | numery i liczba stron z warstwą tekstową |
| `strony_bez_tekstu`, `liczba_stron_bez_tekstu` | numery i liczba stron bez tekstu (skany lub puste) |
| `tekst_natywny` | prawda, gdy ponad 50% stron ma tekst |
| `ocr_potrzebny` | prawda, gdy ponad 50% stron jest bez tekstu (dokument skanowany) |
| `liczba_tabel` | łączna liczba wykrytych tabel |
| `tytul`, `autor`, `producent`, `tworca` | metadane dokumentu |
| `data_utworzenia`, `data_modyfikacji` | daty z metadanych (przycięte do 30 znaków) |

## Metoda — kroki
1. **Wywołaj** `tools_pdf_analiza(sciezka)`. Dla dokumentów o gęstym nagłówku/stopce rozważ podniesienie `prog_pustej_strony`, aby nie zaliczyć skanu z drobnym tekstem jako natywnego.
2. **Odczytaj decyzję o ścieżce:**
   - `ocr_potrzebny = false` → przejdź do `tools_pdf_tekst`;
   - `ocr_potrzebny = true` → przejdź do `tools_ocr_pdf`;
   - `liczba_tabel > 0` → zaplanuj `tools_pdf_tabele` dla danych tabelarycznych.
3. **Odnotuj materiał** do diagnostyki akt: liczba stron, charakter dokumentu, metadane (autor, daty) jako kontekst pochodzenia dokumentu.
4. **Zarejestruj prowenancję pliku** — sumę kontrolną `tools_hash` dla wersji dokumentu wprowadzanej do sprawy.

## Sekwencja narzędzi
1. `tools_pdf_analiza` — rozpoznanie struktury (to narzędzie).
2. `tools_pdf_tekst` **lub** `tools_ocr_pdf` — ekstrakcja zgodnie z `ocr_potrzebny`.
3. `tools_pdf_tabele` — gdy `liczba_tabel > 0`.
4. `tools_hash` — prowenancja wersji dokumentu.

## Błędy i degradacja
- **Brak `pdfplumber`** → narzędzie zgłasza wymóg biblioteki; sprawdź `capabilities` i ewentualnie zainstaluj `pdfplumber`. Nie traktuj braku jak pustego dokumentu.
- **Plik nie istnieje / nie jest PDF** → błąd wejścia; zweryfikuj ścieżkę i rozszerzenie.
- **Plik powyżej 512 MB lub dokument powyżej 5000 stron** → jawny błąd limitu (ochrona pamięci); zawęź zakres lub podziel dokument przed dalszą pracą.
- **Strona uszkodzona** → zaliczana do `strony_bez_tekstu`; może zawyżyć `ocr_potrzebny`.

## Zakazy
- Pomijanie analizy i przejście wprost do ekstrakcji — grozi pustym tekstem (skan przez `tools_pdf_tekst`) lub utratą wierności (OCR na dokumencie natywnym).
- Traktowanie braku składnika `pdfplumber` jako wyniku „dokument pusty".

## Wynik
Raport struktury dokumentu zasilający diagnostykę akt oraz jednoznaczna decyzja o ścieżce ekstrakcji (tekst natywny / OCR / tabele).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
