---
name: danaco-tools-hash-instrukcja
description: >-
  Instrukcja tools_hash: suma kontrolna SHA-256 pliku jako odcisk prowenancji — wersji dokumentu wprowadzanej do akt oraz eksportu pisma po tools_docx_na_pdf, utrwalanej w rejestrze sprawy. Opisuje jedyny parametr sciezka, format wyniku (sciezka, sha256, bajty), sekwencję z tools_docx_na_pdf i sprawa_zapisz_sekcje, zasadę porównania odcisków zamiast nazw plików oraz przekazanie analizy różnicy do tools_diff przy rozbieżności.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_hash

## Przeznaczenie
Wyliczenie sumy kontrolnej SHA-256 pliku jako odcisku jego zawartości — mechanizm prowenancji i integralności na poziomie dokumentów: wersji wprowadzanych do akt oraz eksportów pism.

## Kiedy uruchomić
- Przy wprowadzeniu dokumentu do sprawy — odcisk wersji źródłowej.
- Po składzie pisma do PDF (`tools_docx_na_pdf`) — odcisk wersji eksportu rejestrowanej w aktach.
- Gdy trzeba potwierdzić, że plik nie zmienił się między dwiema czynnościami (porównanie odcisków).

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka` | tekst | — (wymagany) | ścieżka do dowolnego pliku |

Narzędzie nie ma innych parametrów — nie ma trybu „szybkiego skrótu" ani wyboru algorytmu; SHA-256 jest jedynym wspieranym odciskiem, celowo (spójność porównań w całej sprawie).

## Wyjście
| Pole | Znaczenie |
|---|---|
| `sciezka` | identyfikacja pliku |
| `sha256` | suma kontrolna SHA-256 (zapis szesnastkowy) |
| `bajty` | rozmiar pliku w bajtach |

## Metoda — kroki
1. **Wywołaj** `tools_hash(sciezka)` dla wprowadzanego dokumentu lub złożonego eksportu.
2. **Zarejestruj odcisk** w rejestrze sprawy jako prowenancję wersji (DanacoRejestr utrwala wersję eksportu wraz z sumą kontrolną).
3. **Porównuj odciski**, gdy weryfikujesz tożsamość lub zmianę plików: identyczny `sha256` = identyczna treść; różny = treść zmieniona (analizę różnicy wykonaj `tools_diff`).

## Sekwencja narzędzi
1. `tools_docx_na_pdf` — eksport pisma (gdy dotyczy).
2. `tools_hash` — odcisk wersji (to narzędzie).
3. `sprawa_zapisz_sekcje` / DanacoRejestr — utrwalenie prowenancji w `.danaco-index`.

## Błędy i degradacja
- **Plik nie istnieje** → jawny błąd; zweryfikuj ścieżkę.
- Narzędzie nie zależy od składników opcjonalnych — działa w każdym środowisku, bez zewnętrznych bibliotek (`hashlib` z biblioteki standardowej).
- Nie ma trybu degradacji — albo plik istnieje i odcisk powstaje, albo błąd wejścia. Brak pośredniego, „częściowego" wyniku.

## Zakazy
- Wprowadzenie eksportu pisma do akt bez odcisku prowenancji.
- Uznanie dwóch plików za tożsame na podstawie nazwy lub rozmiaru zamiast sumy kontrolnej.
- Poleganie na dacie modyfikacji pliku jako namiastce odcisku — data zmienia się przy samej kopii, treść nie musi.

## Wynik
Odcisk SHA-256 wraz z rozmiarem, utrwalany jako prowenancja wersji dokumentu lub eksportu w rejestrze sprawy.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
