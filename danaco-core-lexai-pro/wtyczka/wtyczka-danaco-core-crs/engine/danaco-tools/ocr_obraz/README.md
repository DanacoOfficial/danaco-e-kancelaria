---
name: danaco-tools-ocr-obraz-readme
description: >-
  Przegląd narzędzia tools_ocr_obraz (rodzina DanacoTools): rozpoznawanie tekstu w pojedynczym obrazie (JPG/PNG/TIFF) modelem polskim Tesseract, z przygotowaniem obrazu i opcjonalną miarą ufności. Tylko-odczyt, wymaga pytesseract+Pillow+model tesseract-ocr-pol. Konsument wyniku: DanacoDiagnostic. Degradacja kontrolowana — brak składnika zgłasza jawny komunikat, nigdy pusty tekst. Pełna metoda w INSTRUKCJA.md, kontekst kompetencyjny w SKILL.md.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# tools_ocr_obraz — rozpoznawanie tekstu w obrazie

Do sprawy trafia nie tylko PDF. Zdjęcie dokumentu wykonane telefonem, kadr korespondencji, fotografia tablicy lub pisma, plik JPG/PNG/TIFF — to także materiał, którego treść trzeba odczytać. `tools_ocr_obraz` rozpoznaje tekst w pojedynczym obrazie modelem języka polskiego (Tesseract `pol`), po przygotowaniu obrazu poprawiającym czytelność typowych zdjęć i skanów.

Narzędzie jest punktowe: pracuje na jednym pliku graficznym i zwraca jego tekst wraz z opcjonalną miarą ufności rozpoznania. Dzięki tej mierze wiadomo, na ile odczytowi można zaufać — co przy materiale fotograficznym, często gorszej jakości niż skan, jest istotne.

## Miejsce w systemie

| Pozycja | Wartość |
|---|---|
| Rodzina | DanacoTools (`tools_*`) |
| Tryb | tylko-odczyt |
| Składniki wymagane | `pytesseract` + Pillow + model `tesseract-ocr-pol` |
| Implementacja | `ocr.ocr_obraz` |
| Konsument wyniku | DanacoDiagnostic (Analityk akt) |
| Formaty | JPG, PNG, TIFF |
| Pakiet | `README.md` · `INSTRUKCJA.md` · `SKILL.md` |

## Jak działa

Obraz jest przygotowywany (konwersja do skali szarości, wyostrzenie, podniesienie kontrastu), a następnie rozpoznawany Tesseractem z modelem `pol`. Przygotowanie można wyłączyć dla obrazów już czystych. Na żądanie narzędzie liczy średnią ufność rozpoznania (per słowo) — wolniej, ale z informacją o wiarygodności. Obraz przekraczający limit pikseli jest odrzucany przed rozpoznaniem (obrona przed bombą dekompresji).

## Co zwraca

Wynik rozpoznania: ścieżka, język, tekst, długość tekstu, informacja o zastosowaniu przygotowania oraz — gdy zażądano — średnia ufność i liczba rozpoznanych słów. Niska ufność jest sygnałem, że odczyt wymaga weryfikacji wobec oryginału.

## Degradacja kontrolowana

Brak `pytesseract`/Pillow lub modelu `pol` skutkuje jawnym komunikatem o wymogu składnika (kontrola: `capabilities`) — nigdy pustym tekstem udającym wynik. Dla obrazów wielostronicowych (skanowany PDF) właściwe jest `tools_ocr_pdf`.

Pełna metoda — `INSTRUKCJA.md`. Kontekst kompetencyjny — `SKILL.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
