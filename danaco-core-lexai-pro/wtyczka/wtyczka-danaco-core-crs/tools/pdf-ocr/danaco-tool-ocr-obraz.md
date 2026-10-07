---
name: danaco-tool-ocr-obraz
description: >-
  Kontrakt API narzędzia tools_ocr_obraz (RO): rozpoznaje tekst metodą OCR (Tesseract) z pojedynczego pliku graficznego (JPG/JPEG/PNG/TIFF), z opcjonalnym preprocessingiem obrazu i opcjonalną oceną ufności rozpoznania. Wejście: sciezka, jezyk, preprocessuj, ocen_ufnosc. Wyjście: tekst, dlugosc, jezyk, preprocessing, oraz — tylko gdy ocen_ufnosc=true — ufnosc (skala 0-100) i liczba_slow. Kontrakt nie niesie flagi statusu cytatu: tekst z OCR traktuj jako niepewny do weryfikacji wzrokowej (bramka 3).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-ocr-obraz — specyfikacja API

---

## 1. Rola i cel

Narzędzie **OCR pojedynczego obrazu** (JPG / JPEG / PNG / TIFF) — rozpoznaje tekst ze zdjęć
i zrzutów: fotografii umowy zrobionej telefonem, screenshotu korespondencji, zdjęcia tablicy
ogłoszeń, fotokopii pisma. Tam, gdzie `danaco-tool-ocr-pdf` obsługuje wielostronicowe skany
PDF, to narzędzie pracuje na **jednym pliku graficznym**.

### Metodyka prawnicza

Klient rzadko dostarcza materiał w idealnym formacie — częściej jako zdjęcie z telefonu.
Korespondencja SMS/e-mail bywa dowodzona zrzutem ekranu. Te obrazy niosą fakty istotne dla
sprawy (uznanie długu w wiadomości, treść ogłoszenia, podpis na fotografii umowy), ale są
„ślepe" dla pipeline bez OCR. Tak jak przy OCR PDF, rozpoznany tekst służy zrozumieniu i
budowie faktu, a do dosłownego cytatu wymaga kontroli — kontrakt API nie niesie żadnej
flagi statusu, dyscyplina weryfikacji jest po stronie agenta. Dodatkowo obraz jako dowód
niesie pytanie o **autentyczność i łańcuch pochodzenia** (metadane EXIF, możliwość
manipulacji) — sygnalizowane wyżej, nie rozstrzygane w tym narzędziu.

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `akta` | wydobycie treści ze zdjęć/zrzutów do osi faktów |
| `case` | wstępne zrozumienie materiału obrazowego klienta |
| `danaco-tool-korelacje` (P1) | treść zrzutu korespondencji jako fakt do korelacji |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Domyślnie | Opis |
|---|---|---|---|---|
| `sciezka` | string (path) | TAK | — | ścieżka do obrazu (`.jpg/.jpeg/.png/.tif/.tiff`) |
| `jezyk` | string | NIE | `"pol"` | model językowy tesseract |
| `preprocessuj` | bool | NIE | `true` | preprocessing obrazu przed OCR (skala szarości, wyostrzenie, kontrast) |
| `ocen_ufnosc` | bool | NIE | `false` | dolicz średnią ufność rozpoznania per słowo (wolniejsze — drugi przebieg OCR) |

Format wejścia: **path + parametry**. Walidacja `(".jpg",".jpeg",".png",".tif",".tiff")`.

```json
{ "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/sms_uznanie.png", "jezyk": "pol" }
```

## 4. Wyjście (koperta)

Pole `dane` — pola `ufnosc`/`liczba_slow` pojawiają się **tylko** przy `ocen_ufnosc=true`:

```json
{
  "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/sms_uznanie.png",
  "jezyk": "pol",
  "tekst": "…rozpoznana treść obrazu…",
  "dlugosc": 412,
  "preprocessing": true,
  "ufnosc": 88.4,
  "liczba_slow": 74
}
```

Bez `ocen_ufnosc=true` odpowiedź nie zawiera `ufnosc`/`liczba_slow`. Skala `ufnosc` to
0–100 (średnia confidence tesseracta per słowo), nie 0–1. Nie istnieje pole statusu cytatu —
to nazewnictwo z wcześniejszej, błędnej wersji tego dokumentu.

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | ścieżka nie istnieje | przerwij, zgłoś braki |
| `ZLE_ROZSZERZENIE` | nie obraz wspierany | dla PDF użyj `ocr-pdf` |
| `BLAD_WEWNETRZNY` | brak zależności systemowej (tesseract), obraz odrzucony jako podejrzenie „bomby dekompresji", lub inny wyjątek silnika — brak dedykowanych kodów | sprawdź `capabilities`, popraw/zmniejsz obraz, powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK**.
- Timeout: 60 000 ms.
- Retry: NIE automatycznie.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| OO-1 | Tekst z OCR NIE jest cytatem 1:1 bez kontroli (bramka 3) — kontrakt nie niesie flagi statusu, weryfikacja jest obowiązkiem agenta. |
| OO-2 | Obraz jako dowód: sygnalizuj kwestię autentyczności (EXIF/manipulacja) wyżej, nie rozstrzygaj. |
| OO-3 | Niska `ufnosc` (przy `ocen_ufnosc=true`) lub wynik wyglądający na słabej jakości → wymagaj lepszego źródła (ostrość, kontrast, prostowanie) zanim oprzesz na nim fakt. |
| OO-4 | TIFF wielostronicowy NIE jest obsługiwany jak PDF — dla wielu stron użyj `ocr-pdf`. |

---

## 8. Zależności

- **Repo:** plik graficzny w katalogu sprawy.
- **Engine:** `narzedzia.ocr_obraz` (pytesseract + Pillow).
- **Środowisko:** tesseract-ocr + pakiet `pol`. Stan w `capabilities`.
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „zdjęcie to też nośnik dowodu":** zrzut SMS z uznaniem długu (art. 123 § 1 pkt 2
KC — przerwanie biegu przedawnienia przez uznanie) jest cennym faktem. OCR czyni go
przetwarzalnym, ale **status dowodowy** zrzutu (czy autentyczny, czy nie spreparowany)
pozostaje pytaniem dla etapu oceny dowodów — nie dla tego narzędzia.

**Pułapka „ufam zrzutowi":** obraz łatwo zmanipulować. OCR odczyta to, co widzi — także
fałszywkę. Narzędzie dostarcza treść, nie gwarancję autentyczności. Sygnalizuj wątpliwość,
przekaż do korelacji (P1) i oceny dowodów.

**Wzorzec „popraw źródło, nie wynik":** przy słabym rozpoznaniu nie „domyślaj się" brakujących
liter — to fabrykowanie. Poproś o ostrzejsze zdjęcie albo oryginał. Lepszy brak faktu niż
fakt zmyślony.

---

## 10. Powiązania

- `./danaco-tool-ocr-pdf.md` — OCR dla wielostronicowych skanów PDF.
- `./danaco-tool-pdf-analiza.md` — rozpoznanie nośnika.
- `../specjalistyczne/danaco-tool-korelacje.md` — treść obrazu → P1.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
