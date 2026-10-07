---
name: danaco-tools-pdf-tekst-instrukcja
description: >-
  Instrukcja tools_pdf_tekst: ekstrakcja pełnej warstwy tekstowej z PDF natywnego, strona po stronie, z separatorami pozwalającymi odnieść ustalenie do numeru karty akt. Opisuje parametry sciezka/separator_stron, pomijanie stron bez tekstu, sekwencję z tools_pdf_analiza i tools_ocr_pdf (uzupełnienie dokumentu mieszanego), degradację przy braku pdfplumber oraz zakaz uruchamiania na skanie zamiast OCR.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — tools_pdf_tekst

## Przeznaczenie
Ekstrakcja pełnej warstwy tekstowej z dokumentu PDF **natywnego** — stronami, z separatorami pozwalającymi odnieść każde ustalenie do numeru strony akt.

## Kiedy uruchomić
- Po `tools_pdf_analiza`, gdy `ocr_potrzebny = false` (dokument natywny).
- Gdy potrzebny jest pełny tekst dokumentu jako materiał faktyczny do diagnostyki akt.
- **Nie uruchamiaj** na skanie — użyj `tools_ocr_pdf`.

## Wejście
| Parametr | Typ | Wartość domyślna | Znaczenie |
|---|---|---|---|
| `sciezka` | tekst | — (wymagany) | ścieżka do natywnego PDF |
| `separator_stron` | tekst | `\n\n--- STRONA {n} ---\n\n` | format separatora wstawianego przed tekstem każdej strony; `{n}` = numer strony (podstawiany przez `.format(n=...)`) |

## Wyjście
Pełny tekst dokumentu jako ciąg znaków. Każda strona z treścią poprzedzona separatorem (domyślnie `--- STRONA n ---`). Strony bez tekstu są pomijane (brak pustych sekcji w wyniku).

## Metoda — kroki
1. **Potwierdź natywność** dokumentu z wyniku `tools_pdf_analiza` (`tekst_natywny = true`).
2. **Wywołaj** `tools_pdf_tekst(sciezka)`. Dostosuj `separator_stron`, jeśli materiał ma trafić do dalszego przetwarzania oczekującego innego formatu odniesienia do strony (np. bez wizualnych kresek).
3. **Oceń kompletność:** jeśli wynik jest ubogi mimo deklarowanej natywności, zweryfikuj dokument — możliwy PDF mieszany (część stron skanowana); wtedy uzupełnij brakujące strony przez `tools_ocr_pdf` z zakresem stron.
4. **Powiąż ustalenia ze stronami:** separator `--- STRONA n ---` służy do odniesienia faktu do karty akt (k. …) przy budowie mapy dowodowej.
5. **Przekaż materiał** do diagnostyki akt jako tekst źródłowy.

## Sekwencja narzędzi
1. `tools_pdf_analiza` — potwierdzenie natywności.
2. `tools_pdf_tekst` — ekstrakcja (to narzędzie).
3. `tools_ocr_pdf` — uzupełnienie stron skanowanych w dokumencie mieszanym (gdy konieczne).

## Błędy i degradacja
- **Brak `pdfplumber`** → komunikat o wymogu biblioteki; sprawdź `capabilities`. Nie traktuj jako pustego dokumentu.
- **Plik nie istnieje / nie jest PDF** → błąd wejścia.
- **Pusty lub ubogi wynik na „natywnym" PDF** → dokument w istocie skanowany lub mieszany; przejdź na `tools_ocr_pdf`.
- **`separator_stron` bez placeholdera `{n}`** → separator wstawiany dosłownie (bez numeru strony) — jeśli odniesienie do karty akt jest wymagane, zachowaj `{n}` w formacie.

## Zakazy
- Uruchamianie na skanie zamiast OCR (utrata treści).
- Uznawanie pustego wyniku za potwierdzenie, że dokument nie zawiera treści, bez sprawdzenia charakteru dokumentu.

## Wynik
Pełny tekst dokumentu ze stronicowaniem, gotowy jako materiał faktyczny do rekonstrukcji stanu faktycznego.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
