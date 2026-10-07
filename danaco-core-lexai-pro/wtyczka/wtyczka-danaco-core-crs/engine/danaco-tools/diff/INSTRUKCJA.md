---
name: danaco-tools-diff-instrukcja
description: >-
  Instrukcja tools_diff: różnica tekstowa dwóch dokumentów/pism (.txt/.md/.docx) w formacie unified diff, z licznikiem linii dodanych i usuniętych. Dla .docx ekstrahuje tekst akapitów (wymaga python-docx). Opisuje parametry sciezka_a/sciezka_b, obcięcie wyniku diff do pierwszych 400 linii, odczyt innych formatów jako UTF-8 z zastępowaniem błędnych znaków, sekwencję z tools_hash oraz zakaz porównywania plików binarnych innych niż .docx.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_diff

## Przeznaczenie
Wskazanie **czym** dokładnie różnią się dwie wersje dokumentu lub pisma — nie tylko fakt, że się różnią (to stwierdza `tools_hash`), ale konkretne linie dodane, usunięte i przesunięte, w czytelnym formacie unified diff.

## Kiedy uruchomić
- Gdy `tools_hash` wykaże różny odcisk dwóch wersji tego samego dokumentu i trzeba wiedzieć, co się zmieniło.
- Przy porównaniu projektu pisma z wersją po korekcie/audycie.
- Przy weryfikacji, czy odpowiedź strony przeciwnej różni się merytorycznie od poprzedniego pisma, czy tylko kosmetycznie.

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka_a` | tekst | — (wymagany) | ścieżka do pierwszego dokumentu (`.txt`/`.md`/`.docx`, „przed") |
| `sciezka_b` | tekst | — (wymagany) | ścieżka do drugiego dokumentu (`.txt`/`.md`/`.docx`, „po") |

Rozszerzenie pliku nie jest ograniczone przez narzędzie samo w sobie (moduł czyta dowolny tekst oraz `.docx`) — dla `.docx` ekstrahuje tekst akapitów (wymaga `python-docx`); dla wszystkich innych rozszerzeń czyta plik jako tekst UTF-8, z podstawianiem znaku zastępczego przy nieprawidłowym kodowaniu zamiast błędu.

## Wyjście
| Pole | Znaczenie |
|---|---|
| `dodane` | liczba linii dodanych w wersji B względem A |
| `usuniete` | liczba linii usuniętych z wersji A względem B |
| `diff` | tekst różnicy w formacie unified diff (nagłówki `---`/`+++` z nazwami plików, bloki `@@`, linie `+`/`-`), **obcięty do pierwszych 400 linii** |

## Metoda — kroki
1. **Wywołaj** `tools_diff(sciezka_a, sciezka_b)` — `sciezka_a` jako wersja odniesienia („przed"), `sciezka_b` jako wersja porównywana („po").
2. **Odczytaj liczniki** (`dodane`/`usuniete`) jako szybki wskaźnik skali zmiany, zanim przejdziesz do czytania pełnego `diff`.
3. **Przeczytaj `diff`** dla konkretnej treści zmiany — linie `+` to dodane, `-` to usunięte, kontekst bez znaku to niezmieniony.
4. **Przy bardzo dużej różnicy** (setki zmienionych linii, wynik ucięty do 400) traktuj `diff` jako próbkę, nie pełny obraz — liczniki `dodane`/`usuniete` pozostają dokładne nawet wtedy.
5. **Odnotuj wniosek** w rejestrze sprawy: czy zmiana jest merytoryczna czy kosmetyczna (redakcyjna, formatowanie).

## Sekwencja narzędzi
1. `tools_hash` — stwierdzenie, że dwie wersje się różnią.
2. `tools_diff` — ustalenie, czym się różnią (to narzędzie).

## Błędy i degradacja
- **Plik nie istnieje** → błąd wejścia (weryfikacja przed odczytem, jak `tools_hash`).
- **Brak `python-docx`, a jeden z plików to `.docx`** → komunikat o wymogu biblioteki; sprawdź `capabilities` (`python_docx`).
- **Plik binarny inny niż `.docx`** (np. PDF, obraz) → odczytywany jako tekst UTF-8 z zastępowaniem błędnych znaków — wynik będzie bezwartościowym ciągiem zastępczych znaków, nie błędem. Narzędzie nie wykrywa tego automatycznie.
- **Różnica przekraczająca 400 linii diff** → wynik `diff` jest ucięty; liczniki `dodane`/`usuniete` pozostają pełne i wiarygodne.

## Zakazy
- Porównywanie plików binarnych innych niż `.docx` (PDF, obrazy, archiwa) — narzędzie nie zgłosi błędu, ale wynik nie będzie miał sensu.
- Wyciąganie wniosku o zakresie zmiany wyłącznie z obciętego `diff` przy bardzo dużej różnicy — użyj liczników `dodane`/`usuniete` jako pełnej miary skali.
- Zamiana kolejności `sciezka_a`/`sciezka_b` bez świadomości, że to odwraca sens `+`/`-` w wyniku.

## Wynik
Unified diff dwóch dokumentów z licznikiem zmian, gotowy do oceny, czy różnica jest merytoryczna czy kosmetyczna, i do odnotowania w rejestrze sprawy.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
