---
name: danaco-tools-docx-na-pdf-instrukcja
description: >-
  Instrukcja tools_docx_na_pdf: skład pisma DOCX z szablonu Danaco do PDF z wiernością układu 1:1, ostatni krok redakcji przed zapisem do akt i doręczeniem. Opisuje łańcuch silników (LibreOffice headless — preferowany, izolowany profil, limit 180 s; docx2pdf — fallback przy MS Word), wykrywanie soffice (SOFFICE_CMD/PATH/znane ścieżki), parametry sciezka_docx/katalog_wyj, sekwencję z DanacoStudio i tools_hash oraz zakaz składu wersji roboczej i pomijania weryfikacji układu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_docx_na_pdf

## Przeznaczenie
Skład dokumentu DOCX (pismo procesowe z szablonu Danaco) do PDF z wiernością układu 1:1 — krok zamykający warstwę redakcyjną przed zapisem do akt i doręczeniem. Jedyne narzędzie rodziny `tools_*` działające w trybie zapisu (tworzy nowy plik PDF na dysku).

## Kiedy uruchomić
- Po zatwierdzeniu i wygenerowaniu pisma w DOCX przez DanacoStudio (Redaktor) — **nigdy** na wersji roboczej sprzed brief/audytu.
- Przed prowenancją eksportu (`tools_hash`) i przygotowaniem doręczenia (DanacoDoreczenia).

**Nie uruchamiaj**, gdy plik wejściowy nie ma rozszerzenia `.docx` (narzędzie odrzuca inne formaty przed próbą składu — obrona w głębi, por. walidacja serwera H6) ani na pliku, którego jeszcze nie zaakceptowano merytorycznie — skład utrwala dokładnie to, co jest w pliku, łącznie z błędami.

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka_docx` | tekst | — (wymagany) | ścieżka do pliku `.docx`; inne rozszerzenie = błąd wejścia |
| `katalog_wyj` | tekst | katalog źródła | katalog wyjściowy dla PDF (tworzony rekurencyjnie, jeśli nie istnieje); musi być katalogiem, nie istniejącym plikiem |

Nazwa pliku wynikowego jest zawsze `<nazwa_docx>.pdf` w katalogu wyjściowym — narzędzie nie pozwala nadpisać dowolnej, jawnie wskazanej ścieżki pliku (obrona w głębi, H6).

## Wyjście
Ścieżka do złożonego pliku PDF (plik powstaje fizycznie w katalogu wyjściowym).

## Łańcuch silników składu
Narzędzie próbuje silniki w kolejności wierności i przenośności — brak jednego nie przerywa pracy, przechodzi do następnego:

1. **LibreOffice headless** (`soffice --headless --convert-to pdf`) — silnik preferowany, skład 1:1. Każdy render dostaje **izolowany profil użytkownika** w katalogu tymczasowym (`-env:UserInstallation=...`) — bez tego równoległe renderowanie dwóch pism jednocześnie kończyłoby się cichym niepowodzeniem drugiego procesu (walczą o jeden katalog profilu). Limit czasu pojedynczej konwersji: **180 sekund**.
2. **docx2pdf** (wymaga zainstalowanego MS Word, Windows/macOS, licencja MIT) — fallback, gdy LibreOffice niedostępny albo nie wyprodukował PDF mimo zakończenia procesu.

### Wykrywanie LibreOffice (`soffice_bin()`)
Kolejność: zmienna środowiskowa `SOFFICE_CMD` lub `LIBREOFFICE_CMD` (ścieżka musi istnieć) → `PATH` (`soffice`/`libreoffice`) → znane lokalizacje instalacji (`C:\Program Files\LibreOffice\program\soffice.exe`, odpowiedniki macOS/Linux). Sam `shutil.which` na Windows dawał fałszywie czerwony status, bo domyślna instalacja LibreOffice nie trafia do `PATH` — stąd znane lokalizacje jako ostatnia deska ratunku przed zgłoszeniem braku silnika.

## Metoda — kroki
1. **Potwierdź gotowość pisma:** DOCX powinien być wersją zatwierdzoną (po briefie i audycie), nie roboczą — skład utrwala dokładnie to, co w pliku.
2. **Sprawdź dostępność składu** przez `capabilities` (pole `docx_pdf`: `"libreoffice"` / `"docx2pdf"` / `null`), jeśli środowisko jest nowe lub niepewne.
3. **Wywołaj** `tools_docx_na_pdf(sciezka_docx[, katalog_wyj])`.
4. **Zweryfikuj wynik:** otwórz PDF i potwierdź wierność układu (czcionka, stronicowanie, struktura A–I, brak rozsypania nagłówków).
5. **Zarejestruj prowenancję eksportu:** policz sumę kontrolną gotowego PDF (`tools_hash`) i odnotuj wersję eksportu w rejestrze sprawy.

## Sekwencja narzędzi
1. DanacoStudio — pismo DOCX z szablonu.
2. `capabilities` — potwierdzenie dostępności LibreOffice (gdy niepewne).
3. `tools_docx_na_pdf` — skład do PDF (to narzędzie).
4. `tools_hash` — prowenancja wersji eksportu.

## Błędy i degradacja
- **Brak silnika składu** (ani LibreOffice, ani `docx2pdf`) → jawny błąd „skład niedostępny"; zainstaluj LibreOffice (a gdy jest, lecz poza `PATH` — wskaż go zmienną `SOFFICE_CMD`) albo `docx2pdf`+MS Word. Sprawdź `capabilities` (`docx_pdf`). Narzędzie nie składa po cichu i nie zwraca pustego wyniku.
- **LibreOffice zakończył się kodem 0, ale nie wyprodukował PDF** → narzędzie próbuje fallbacku `docx2pdf` zamiast twardego błędu.
- **Przekroczenie limitu czasu (180 s) lub awaria samego procesu LibreOffice** (kod niezerowy) → łapane jawnie; narzędzie przechodzi do próby fallbacku `docx2pdf` zamiast propagować surowy wyjątek procesu. Częsty powód: bardzo duży/złożony dokument albo niestabilna instalacja LibreOffice — jeśli fallback też zawiedzie, rozważ podział dokumentu lub diagnozę środowiska.
- **Wejście nie jest plikiem `.docx` lub nie istnieje** → błąd wejścia przed próbą składu.
- **Katalog wyjściowy jest istniejącym plikiem** (nie katalogiem) → błąd wejścia.

## Zakazy
- Skład pisma roboczego (przed briefem i audytem) i traktowanie go jak wersji finalnej.
- Pominięcie weryfikacji wierności układu po konwersji.
- Pominięcie prowenancji eksportu (`tools_hash`) dla wersji wprowadzanej do akt.

## Wynik
Złożony PDF pisma wierny układowi szablonu Danaco, gotowy do prowenancji, zapisu w aktach i doręczenia. Jedyne narzędzie rodziny działające w trybie zapisu.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
