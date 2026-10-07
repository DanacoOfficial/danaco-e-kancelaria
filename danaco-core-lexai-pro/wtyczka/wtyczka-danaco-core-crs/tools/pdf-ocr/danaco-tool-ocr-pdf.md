---
name: danaco-tool-ocr-pdf
description: >-
  Kontrakt API narzędzia tools_ocr_pdf (RO): rozpoznaje tekst metodą OCR (Tesseract) ze skanowanego PDF bez warstwy tekstowej, strona po stronie, modelem językowym (domyślnie polskim) i konfigurowalnym DPI, z opcjonalnym zakresem stron (od_strony/do_strony). Wyjście: liczba_stron, lista stron {numer, tekst, dlugosc}, lacznie_znakow, backend_raster — bez oceny pewności rozpoznania. Tor awaryjny względem pdf-tekst, gdy pdf-analiza wskaże ocr_potrzebny=true; traktuj tekst jako niepewny do weryfikacji wzrokowej.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-ocr-pdf — specyfikacja API

---

## 1. Rola i cel

Narzędzie **OCR skanowanego PDF** — rozpoznaje tekst per strona w dokumentach bez warstwy
tekstowej (skany pism sądowych, odręcznie podpisanych umów, decyzji administracyjnych,
faksów). Domyślnie modelem polskim (`pol`), z konfigurowalnym DPI rasteryzacji i opcjonalnym
zakresem stron. To **tor awaryjny** względem `danaco-tool-pdf-tekst`: uruchamiany, gdy
`pdf-analiza` zwróci `ocr_potrzebny=true` lub gdy ekstrakcja natywna da pustkę.

### Metodyka prawnicza

Ogromna część akt to skany — sąd doręcza orzeczenia jako obrazy, klient przysyła zdjęcia
umów. Bez OCR materiał ten jest „ślepy" dla pipeline. Jednocześnie OCR **wprowadza
niepewność rozpoznania** — i to ma konsekwencje prawne: cytat z OCR NIE jest cytatem 1:1 w
rozumieniu bramki 3 (prowenancja), dopóki nie zostanie zweryfikowany wzrokowo lub
skonfrontowany ze źródłem. Narzędzie samo **nie zwraca miary pewności** rozpoznania —
dyscyplina „traktuj jako niepewne, dopóki nie zweryfikujesz" jest obowiązkiem agenta, nie
gwarancją kontraktu API. Metodycznie OCR służy *zrozumieniu* dokumentu i budowie osi faktów;
do *cytowania* dosłownego wymaga kontroli.

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `akta` | wydobycie treści ze skanów do osi faktów |
| `case` | wstępne zrozumienie skanowanego materiału |
| `redakcja` | cytat ze skanu — TYLKO po weryfikacji wierności |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Domyślnie | Opis |
|---|---|---|---|---|
| `sciezka` | string (path) | TAK | — | ścieżka do `.pdf` skanu |
| `jezyk` | string | NIE | `"pol"` | model językowy tesseract (`pol`, `eng`, `pol+eng`) |
| `dpi` | int | NIE | `300` | rozdzielczość rasteryzacji strony przed OCR |
| `od_strony` | int | NIE | `1` | pierwsza strona zakresu OCR (1-indexed) |
| `do_strony` | int \| null | NIE | `null` (ostatnia) | ostatnia strona zakresu OCR |

Format wejścia: **path + parametry + opcjonalny zakres stron**. Walidacja `(".pdf",)`.

```json
{ "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/postanowienie_skan.pdf", "jezyk": "pol", "dpi": 300 }
```

## 4. Wyjście (koperta)

Pole `dane` — słownik z listą stron (nie płaski string, nie ocena pewności):

```json
{
  "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/postanowienie_skan.pdf",
  "jezyk": "pol",
  "dpi": 300,
  "backend_raster": "pypdfium2",
  "liczba_stron": 4,
  "strony": [
    { "numer": 1, "tekst": "…rozpoznana treść strony 1…", "dlugosc": 2031 }
  ],
  "lacznie_znakow": 8120,
  "srednio_znakow_na_stronie": 2030
}
```

Narzędzie **nie zwraca miary pewności rozpoznania** ani flagi statusu cytatu — to
odpowiedzialność agenta: traktuj każdy tekst z OCR jako wymagający weryfikacji przed
dosłownym cytowaniem (bramka 3), niezależnie od tego, że kontrakt API tego nie wymusza.

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | ścieżka nie istnieje | przerwij, zgłoś braki |
| `ZLE_ROZSZERZENIE` | nie `.pdf` | użyj `ocr-obraz` dla JPG/PNG |
| `BLAD_WEWNETRZNY` | brak zależności systemowej (tesseract), PDF > limitu 2000 stron do OCR, lub inny wyjątek silnika — brak dedykowanych kodów, wszystko trafia do jednego kodu ogólnego | sprawdź `capabilities` (środowisko), zawęź zakres `od_strony`/`do_strony`, powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK** (przy stałych parametrach).
- Timeout: 180 000 ms (OCR jest kosztowny; duże skany).
- Retry: NIE automatycznie; ręcznie ze zmianą DPI, gdy rozpoznany tekst wygląda na słabej jakości.
- Efekty uboczne: brak (RO; rasteryzacja w pamięci).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| OP-1 | Wywołuj PO `pdf-analiza` z `ocr_potrzebny=true` (lub po pustej ekstrakcji natywnej). |
| OP-2 | Tekst z OCR NIE jest cytatem 1:1 bez kontroli (bramka 3) — kontrakt API nie niesie flagi statusu/pewności, weryfikacja jest obowiązkiem agenta, nie gwarancją narzędzia. |
| OP-3 | Tekst wygląda na słabej jakości (krzaki, luki, znaki bezsensowne) → podnieś DPI (300→400/600) i powtórz; rozważ `jezyk=pol+eng` dla dokumentów mieszanych. |
| OP-4 | Zależność systemowa: brak `tesseract-ocr-pol` = narzędzie niedostępne (zwraca `BLAD_WEWNETRZNY`) — sprawdź `capabilities` przed użyciem. |
| OP-5 | OCR może mylić podobne znaki (l/1, O/0, rn/m) — przy danych liczbowych weryfikuj szczególnie. |

---

## 8. Zależności

- **Repo:** plik PDF w katalogu sprawy.
- **Engine:** `narzedzia.ocr_pdf` (pytesseract + pdf2image/poppler + Pillow).
- **Środowisko:** tesseract-ocr + pakiet językowy `pol`; poppler. Stan w `capabilities`.
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „OCR rozumie, nie cytuje":** użyj OCR by *pojąć* skan i zbudować fakt, ale do
*dosłownego cytatu* w piśmie skonfrontuj rozpoznany tekst z obrazem strony. Cytat z
nieweryfikowanego OCR to ryzyko — przeciwnik wykaże rozbieżność z oryginałem i podważy
rzetelność.

**Pułapka „liczby z OCR":** rozpoznawanie myli `1`/`l`, `0`/`O`, `8`/`B`. W zestawieniach
kwotowych to katastrofa subsumpcji ilościowej. Każdą liczbę istotną dla petitum potwierdź
wzrokowo lub z `pdf-tabele`/źródła.

**Wzorzec „DPI jako dźwignia":** słaba jakość rozpoznania to najczęściej za niskie DPI lub
szum skanu. Pierwsza reakcja: podnieś DPI. Druga: model mieszany `pol+eng`. Dopiero potem
flaguj jako nieczytelny.

---

## 10. Powiązania

- `./danaco-tool-pdf-analiza.md` — wskazuje `ocr_potrzebny=true`.
- `./danaco-tool-pdf-tekst.md` — tor preferowany (natywny).
- `./danaco-tool-ocr-obraz.md` — OCR dla pojedynczych obrazów.
- `../lex/danaco-tool-lex-wiernosc.md` — weryfikacja wierności po OCR.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
