---
name: danaco-tools-capabilities-instrukcja
description: >-
  Instrukcja tools capabilities: jedyne źródło prawdy o dostępności zależności środowiska (pdfplumber/pytesseract/tesseract/pypdfium2/pdf2image/pdftoppm/python-docx/LibreOffice/docx2pdf/numpy/lex.db) i o pełnym katalogu zarejestrowanych narzędzi serwera. Opisuje brak parametrów wejściowych, pola wyjścia (zdolności surowe i efektywne: raster_pdf/ocr_pdf/docx_pdf), pole dostepne_w_biezacym_scope (E-13) oraz awarie_rejestracji (E-07).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — capabilities

## Przeznaczenie
Jedno wywołanie, które odpowiada na dwa pytania naraz: „czego może dziś użyć ten serwer" (zależności środowiska: OCR, PDF, DOCX, baza LEX) i „jakie narzędzia są w ogóle zarejestrowane" (pełny katalog kontraktów `tools_*`, `lex_*`, `hub_*` itd.). Jedyne źródło prawdy o liczbie narzędzi — dokumentacja produktowa odsyła tu zamiast cytować sztywną liczbę.

## Kiedy uruchomić
- Na starcie pracy z nowym środowiskiem — sprawdzenie, które silniki OCR/PDF/DOCX są dostępne, zanim napotka się błąd degradacji w środku pracy.
- Gdy dowolne narzędzie `tools_*` zgłasza brak składnika — `capabilities` wskazuje dokładnie, którego i czy istnieje droga alternatywna (łańcuch degradacji).
- Przy diagnozowaniu, dlaczego narzędzie zarejestrowane w kodzie nie pojawia się w praktyce (`awarie_rejestracji`).

## Wejście
Brak parametrów — wywołanie bezargumentowe `capabilities()`.

## Wyjście
### Zależności środowiska (zdolności surowe — obecność pojedynczego składnika)
| Pole | Znaczenie |
|---|---|
| `pdfplumber` | biblioteka do analizy/ekstrakcji PDF natywnego i tabel |
| `python_docx` | biblioteka do generowania/czytania DOCX |
| `numpy` | wymagana przez warstwę semantyczną LEX (TF-IDF+SVD) |
| `pytesseract` | moduł Python **oraz** obecność binarki Tesseract (oba warunki, inaczej fałszywie zielony status) |
| `tesseract_bin` | sama binarka Tesseract wykryta (env `TESSERACT_CMD` / PATH / znane lokalizacje) |
| `tesseract_pol` | czy model językowy `pol` jest zainstalowany w Tesseract; `null`, gdy nie udało się ustalić listy (nie degraduje wtedy `ocr_pdf`) |
| `pdf2image`, `pypdfium2`, `pdftoppm` | trzy niezależne backendy rasteryzacji PDF→obraz (łańcuch degradacji: `pypdfium2` preferowany) |
| `pillow` | biblioteka PIL wymagana przez ścieżkę OCR |
| `libreoffice` | binarka LibreOffice wykryta (env `SOFFICE_CMD`/`LIBREOFFICE_CMD` / PATH / znane lokalizacje) |
| `docx2pdf` | moduł Python `docx2pdf` (wymaga zainstalowanego MS Word) |
| `mcp_sdk` | SDK serwera MCP (FastMCP) |
| `lex_db` | plik bazy `lex.db` istnieje i ma niezerowy rozmiar |

### Zdolności efektywne (łańcuchy degradacji, nie pojedynczy składnik)
| Pole | Znaczenie |
|---|---|
| `raster_pdf` | prawda, gdy **choć jeden** backend rasteryzacji jest dostępny |
| `ocr_pdf` | prawda, gdy `pytesseract` **i** `raster_pdf` **i** model `pol` nie jest jawnie nieobecny |
| `docx_pdf` | `"libreoffice"` / `"docx2pdf"` / `null` — który silnik składu DOCX→PDF faktycznie zadziała |

### Katalog narzędzi
| Pole | Znaczenie |
|---|---|
| `narzedzia` | pełna lista kontraktów: `{nazwa, wersja, tryb (RO/RW), rodzina, opis, dostepne_w_biezacym_scope}` |
| `liczba_narzedzi` | łączna liczba zarejestrowanych narzędzi — jedyne miejsce, gdzie ta liczba jest liczona na żywo, nie cytowana na sztywno |
| `awarie_rejestracji` | rodziny narzędzi, których rejestracja nie powiodła się przy starcie serwera (jeśli puste — wszystko zarejestrowane poprawnie) |

`dostepne_w_biezacym_scope` (E-13): narzędzie w trybie `RW` jest niedostępne dla tokenu tylko-do-odczytu — widoczność w katalogu jest jawna, deny-on-call jest egzekwowany osobno przy próbie wywołania.

## Metoda — kroki
1. **Wywołaj** `capabilities()` bez parametrów.
2. **Sprawdź zdolności efektywne** (`raster_pdf`, `ocr_pdf`, `docx_pdf`) zamiast pojedynczych flag, gdy interesuje cię „czy narzędzie X zadziała", nie „czy dokładnie ta biblioteka jest zainstalowana" — łańcuchy degradacji celowo mają więcej niż jedną ścieżkę.
3. **Przy braku składnika** — zainstaluj wskazaną zależność (komunikat błędu narzędzia zawsze podaje którą) albo zaakceptuj zawężony zakres pracy.
4. **Sprawdź `awarie_rejestracji`** przy podejrzeniu, że narzędzie „zniknęło" — pusta lista oznacza, że wszystkie rodziny zarejestrowały się poprawnie przy starcie.

## Sekwencja narzędzi
`capabilities` nie ma poprzednika ani następnika w sensie potokowym — jest wywoływane punktowo, ilekroć potrzebna jest diagnoza środowiska lub katalogu narzędzi, z dowolnego miejsca pracy.

## Błędy i degradacja
- Narzędzie **samo nie zależy od żadnego opcjonalnego składnika** — działa zawsze, nawet gdy wszystkie sprawdzane biblioteki są nieobecne (zwraca wtedy same `false`/`null`).
- Wykrywanie każdego składnika jest opakowane w `try/except` — awaria pojedynczego sprawdzenia (np. import OCR się nie uda) nie przerywa całego wywołania, tylko obniża odpowiednie pola do wartości domyślnych.

## Zakazy
- Poleganie na pojedynczej fladze składnika (np. `pdf2image`) zamiast zdolności efektywnej (`raster_pdf`), gdy interesuje cię wynik końcowy, nie konkretna biblioteka.
- Zakładanie stałej liczby narzędzi w dokumentacji zamiast odesłania do `liczba_narzedzi` — rejestr jest jedynym źródłem prawdy, liczba rośnie wraz z rozwojem serwera.

## Wynik
Pełny obraz: co środowisko potrafi (zależności, zdolności efektywne) i co serwer oferuje (katalog narzędzi, ich tryb i rodzina) — podstawa do diagnozy przed pracą i przy każdym zgłoszeniu braku składnika.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
